import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, Subject } from 'rxjs';
import { environment } from '../../environments/environment';
import { Notification, NotificationEvent } from '../models/notification.model';
import * as Stomp from 'stompjs';
import SockJS from 'sockjs-client';

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private apiUrl = `${environment.apiUrl}/api/notifications`;
  private wsUrl = environment.wsUrl;

  private stompClient: any = null;
  private notificationSubject = new Subject<NotificationEvent>();
  public notifications$ = this.notificationSubject.asObservable();

  constructor(private http: HttpClient) {}

  getNotifications(userId: number): Observable<Notification[]> {
    return this.http.get<Notification[]>(`${this.apiUrl}/user/${userId}`);
  }

  createNotification(notification: Notification): Observable<Notification> {
    return this.http.post<Notification>(this.apiUrl, notification);
  }

  connectWebSocket(): void {
    if (this.stompClient && this.stompClient.connected) {
      return;
    }

    const socket = new SockJS(this.wsUrl);
    this.stompClient = Stomp.over(socket);

    this.stompClient.connect({}, (frame: any) => {
      console.log('Connected to Notification WebSocket:', frame);
    }, (error: any) => {
      console.error('Notification WebSocket connection error:', error);
    });
  }

  subscribeToNotifications(userId: number): void {
    if (this.stompClient && this.stompClient.connected) {
      this.stompClient.subscribe(`/topic/notifications/${userId}`, (message: any) => {
        const notification = JSON.parse(message.body);
        this.notificationSubject.next(notification);
      });
    }
  }

  disconnect(): void {
    if (this.stompClient && this.stompClient.connected) {
      this.stompClient.disconnect(() => {
        console.log('Disconnected from Notification WebSocket');
      });
    }
  }
}
