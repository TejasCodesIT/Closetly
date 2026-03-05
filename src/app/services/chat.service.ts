import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, Subject } from 'rxjs';
import { environment } from '../../environments/environment';
import { Message, WebSocketMessage } from '../models/chat.model';
import * as Stomp from 'stompjs';
import SockJS from 'sockjs-client';

@Injectable({
  providedIn: 'root'
})
export class ChatService {
  private apiUrl = `${environment.apiUrl}/api/chat`;
  private wsUrl = environment.wsUrl;

  private stompClient: any = null;
  private messageSubject = new Subject<Message>();
  public messages$ = this.messageSubject.asObservable();
  private connectedSubject = new Subject<boolean>();
  public connected$ = this.connectedSubject.asObservable();

  constructor(private http: HttpClient) {}

  sendMessage(message: Message): Observable<Message> {
    return this.http.post<Message>(`${this.apiUrl}/message`, message);
  }

  getMessages(chatRoomId: number): Observable<Message[]> {
    return this.http.get<Message[]>(`${this.apiUrl}/room/${chatRoomId}`);
  }

  connectWebSocket(): void {
    if (this.stompClient && this.stompClient.connected) {
      return;
    }

    const socket = new SockJS(this.wsUrl);
    this.stompClient = Stomp.over(socket);

    this.stompClient.connect({}, (frame: any) => {
      console.log('Connected to WebSocket:', frame);
      this.connectedSubject.next(true);
    }, (error: any) => {
      console.error('WebSocket connection error:', error);
      this.connectedSubject.next(false);
    });
  }

  subscribeToChatRoom(chatRoomId: number): void {
    if (this.stompClient && this.stompClient.connected) {
      this.stompClient.subscribe(`/topic/chat/${chatRoomId}`, (message: any) => {
        const parsedMessage = JSON.parse(message.body);
        this.messageSubject.next(parsedMessage);
      });
    }
  }

  sendWebSocketMessage(chatRoomId: number, senderId: number, content: string): void {
    if (this.stompClient && this.stompClient.connected) {
      const message: WebSocketMessage = {
        chatRoomId,
        senderId,
        content,
        sentAt: new Date().toISOString()
      };
      this.stompClient.send('/app/chat/send', {}, JSON.stringify(message));
    }
  }

  disconnect(): void {
    if (this.stompClient && this.stompClient.connected) {
      this.stompClient.disconnect(() => {
        console.log('Disconnected from WebSocket');
        this.connectedSubject.next(false);
      });
    }
  }

  isConnected(): boolean {
    return this.stompClient && this.stompClient.connected;
  }
}
