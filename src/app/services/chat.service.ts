import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, Subject, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { CreateChatRoomRequest, ChatRoomPreview, Message, WebSocketMessage } from '../models/chat.model';
import { Client, StompSubscription } from '@stomp/stompjs';
import { catchError, tap } from 'rxjs/operators';
import { ApiBaseService } from './api-base.service';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class ChatService extends ApiBaseService {
  protected resource = 'chat';
  private wsUrl = environment.wsUrl;

  private stompClient: Client | null = null;
  private manualDisconnect = false;
  private pendingRoomId: number | null = null;
  // Chat updates stream (real-time)
  private messageSubject = new Subject<Message>();
  public messages$ = this.messageSubject.asObservable();

  private connectedSubject = new BehaviorSubject<boolean>(false);
  public connected$ = this.connectedSubject.asObservable();

  private connectionStateSubject = new BehaviorSubject<'connecting' | 'connected' | 'disconnected'>('disconnected');
  public connectionState$ = this.connectionStateSubject.asObservable();

  private subscription: StompSubscription | null = null;

  private roomsSubject = new BehaviorSubject<ChatRoomPreview[]>([]);
  public rooms$ = this.roomsSubject.asObservable();

  private isBrowser: boolean;

  constructor(
    http: HttpClient,
    @Inject(PLATFORM_ID) platformId: Object,
    private authService: AuthService
  ) {
    super(http, platformId);
    this.isBrowser = isPlatformBrowser(platformId);
  }

  private normalizeWsUrl(url: string): string {
    // Prevent accidental double path like ".../ws-chat/ws-chat"
    return (url || '').replace(/\/ws-chat(\/ws-chat)+/g, '/ws-chat');
  }

  sendMessage(message: Message): Observable<Message> {
    return this.post<Message>(`${this.resource}/message`, message);
  }

  getMessages(chatRoomId: number): Observable<Message[]> {
    return this.get<Message[]>(`${this.resource}/room/${chatRoomId}`);
  }

  // Backend: GET /api/chat/rooms
  getChatRooms(): Observable<ChatRoomPreview[]> {
    return this.get<ChatRoomPreview[]>(`${this.resource}/rooms`).pipe(
      tap(rooms => this.roomsSubject.next(rooms)),
      catchError(err => {
        console.error('Error loading chat rooms:', err);
        this.roomsSubject.next([]);
        return throwError(() => err);
      })
    );
  }

  // Backend: POST /api/chat/room
  // Create (or get) a chat room for a buyer + product
  createChatRoom(productId: number) {
      return this.post<any>(`${this.resource}/room`, {
      productId
     
    });
  }

  // Backend: GET /api/chat/user
  getMyRooms(): Observable<any[]> {
    return this.get<any[]>(`${this.resource}/user`);
  }

  // Backend: POST /api/chat/room  (create or get)
  createOrGetChatRoom(body: CreateChatRoomRequest): Observable<{ id: number }> {
    return this.post<{ id: number }>(`${this.resource}/room`, body);
  }

  // Backend: POST /api/chat/create-or-get (by bookingId only)
  createOrGetChatRoomByBooking(bookingId: number): Observable<{ id: number }> {
    return this.post<{ id: number }>(`${this.resource}/create-or-get`, { bookingId });
  }

  async connectWebSocket(roomId?: number): Promise<void> {
    if (!this.isBrowser) {
      return;
    }

    const normalizedWsUrl = this.normalizeWsUrl(this.wsUrl);

    // Prevent duplicate connects (connecting/connected)
    if (this.stompClient && this.stompClient.active) {
      if (roomId != null) this.pendingRoomId = roomId;
      return;
    }

    // Already connected -> just subscribe to requested room
    if (this.stompClient?.connected) {
      this.connectedSubject.next(true);
      this.connectionStateSubject.next('connected');
      if (roomId != null) this.subscribeToChatRoom(roomId);
      return;
    }

    this.pendingRoomId = roomId ?? null;
    this.manualDisconnect = false;
    this.connectedSubject.next(false);
    this.connectionStateSubject.next('connecting');

    const token = this.isBrowser
      ? this.authService.getWebSocketToken()
      : null;

    const { default: SockJS } = await import('sockjs-client');

    this.stompClient = new Client({
      webSocketFactory: () => new SockJS(normalizedWsUrl),
      connectHeaders: token ? { Authorization: `Bearer ${token}` } : undefined,
      debug: (str) => console.log('[STOMP]', str),
      reconnectDelay: 5000,
    });

    this.stompClient.onConnect = () => {
      console.log('✅ WebSocket connected');
      this.connectedSubject.next(true);
      this.connectionStateSubject.next('connected');

      const roomToSubscribe = this.pendingRoomId;
      this.pendingRoomId = null;
      if (roomToSubscribe != null) {
        this.subscribeToChatRoom(roomToSubscribe);
      }
    };

  this.stompClient.onStompError = (frame) => {
    console.error('❌ STOMP broker error:', frame);
    this.connectedSubject.next(false);
    this.connectionStateSubject.next('disconnected');
  };

  this.stompClient.onWebSocketError = (error) => {
    console.error('❌ WebSocket error:', error);
    this.connectedSubject.next(false);
    this.connectionStateSubject.next('disconnected');
  };

    this.stompClient.onDisconnect = () => {
      console.log('🔌 WebSocket disconnected');
      this.connectedSubject.next(false);
      this.connectionStateSubject.next(this.manualDisconnect ? 'disconnected' : 'connecting');
    };

  this.stompClient.activate();
  }

  subscribeToChatRoom(chatRoomId: number): void {
    if (!this.stompClient || !this.stompClient.connected) return;

    // Avoid duplicate subscriptions when switching rooms
    if (this.subscription) {
      this.subscription.unsubscribe();
      this.subscription = null;
    }

    this.subscription = this.stompClient.subscribe(
      `/topic/chat/${chatRoomId}`,
      (message) => {
        try {
          const parsedMessage = JSON.parse(message.body) as Message;
          this.messageSubject.next(parsedMessage);
        } catch (e) {
          console.error('Error parsing message:', e);
        }
      }
    );
  }

  // Server derives senderId from the authenticated STOMP principal (JWT).
  // Keep the payload minimal to avoid DTO deserialization issues (e.g. LocalDateTime parsing).
  sendWebSocketMessage(roomId: number, content: string): void {
    if (!this.stompClient || !this.stompClient.connected) {
      console.error('❌ WebSocket not connected');
      return;
    }

    const message = {
      chatRoomId: roomId,
      content,
    };

    this.stompClient.publish({
      destination: '/app/chat/send',
      body: JSON.stringify(message)
    });
  }

  disconnect(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
      this.subscription = null;
    }
    if (this.stompClient) {
      this.manualDisconnect = true;
      this.stompClient.deactivate();
      console.log('Disconnected from WebSocket');
      this.connectedSubject.next(false);
      this.connectionStateSubject.next('disconnected');
    }
  }

  isConnected(): boolean {
    return this.stompClient !== null && this.stompClient.active;
  }
}
