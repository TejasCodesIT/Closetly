import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, Subject } from 'rxjs';
import { environment } from '../../environments/environment';
import { Message, WebSocketMessage } from '../models/chat.model';
import { Client, StompSubscription } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

@Injectable({
  providedIn: 'root'
})
export class ChatService {
  private apiUrl = `${environment.apiUrl}/api/chat`;
  private wsUrl = environment.wsUrl;

  private stompClient: Client | null = null;
  private messageSubject = new Subject<Message>();
  public messages$ = this.messageSubject.asObservable();
  private connectedSubject = new Subject<boolean>();
  public connected$ = this.connectedSubject.asObservable();
  private subscription: StompSubscription | null = null;

  constructor(private http: HttpClient) {}

  sendMessage(message: Message): Observable<Message> {
    return this.http.post<Message>(`${this.apiUrl}/message`, message);
  }

  getMessages(chatRoomId: number): Observable<Message[]> {
    return this.http.get<Message[]>(`${this.apiUrl}/room/${chatRoomId}`);
  }

  connectWebSocket(): void {
    if (this.stompClient && this.stompClient.active) {
      return;
    }

    this.stompClient = new Client({
      brokerURL: this.wsUrl,
      connectHeaders: {},
      debug: (str) => {
        console.log('[STOMP]', str);
      },
      reconnectDelay: 5000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
    });

    this.stompClient.onConnect = (frame) => {
      console.log('Connected to WebSocket:', frame);
      this.connectedSubject.next(true);
    };

    this.stompClient.onDisconnect = (frame) => {
      console.log('Disconnected from WebSocket:', frame);
      this.connectedSubject.next(false);
    };

    this.stompClient.onStompError = (frame) => {
      console.error('WebSocket STOMP error:', frame);
      this.connectedSubject.next(false);
    };

    this.stompClient.activate();
  }

  subscribeToChatRoom(chatRoomId: number): void {
    if (this.stompClient && this.stompClient.active) {
      this.subscription = this.stompClient.subscribe(
        `/topic/chat/${chatRoomId}`,
        (message) => {
          try {
            const parsedMessage = JSON.parse(message.body);
            this.messageSubject.next(parsedMessage);
          } catch (e) {
            console.error('Error parsing message:', e);
          }
        }
      );
    }
  }

  sendWebSocketMessage(chatRoomId: number, senderId: number, content: string): void {
    if (this.stompClient && this.stompClient.active) {
      const message: WebSocketMessage = {
        chatRoomId,
        senderId,
        content,
        sentAt: new Date().toISOString()
      };
      this.stompClient.publish({
        destination: '/app/chat/send',
        body: JSON.stringify(message)
      });
    }
  }

  disconnect(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
      this.subscription = null;
    }
    if (this.stompClient) {
      this.stompClient.deactivate();
      console.log('Disconnected from WebSocket');
      this.connectedSubject.next(false);
    }
  }

  isConnected(): boolean {
    return this.stompClient !== null && this.stompClient.active;
  }
}
