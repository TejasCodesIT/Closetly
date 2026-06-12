import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, Subject } from 'rxjs';
import { isPlatformBrowser } from '@angular/common';
import { environment } from '../../environments/environment';
import { Notification, NotificationEvent } from '../models/notification.model';
import { Client, StompSubscription } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private apiUrl = `${environment.apiUrl}/notifications`;
  private wsUrl = environment.wsUrl;

  private stompClient: Client | null = null;
  private notificationSubject = new Subject<NotificationEvent>();
  public notifications$ = this.notificationSubject.asObservable();
  private subscription: StompSubscription | null = null;

  constructor(
    private http: HttpClient,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  getNotifications(userId: number): Observable<Notification[]> {
    return this.http.get<Notification[]>(`${this.apiUrl}/user/${userId}`);
  }

  getUserNotifications(): Observable<Notification[]> {
    return this.http.get<Notification[]>(`${this.apiUrl}/user`);
  }

  clearAllNotifications(): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/clear`);
  }

  createNotification(notification: Notification): Observable<Notification> {
    return this.http.post<Notification>(this.apiUrl, notification);
  }

  connectWebSocket(): void {
    // Skip WebSocket connection on SSR - only on browser
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    if (this.stompClient) {
      return;
    }

    this.stompClient = new Client({
      brokerURL: this.wsUrl,
      connectHeaders: {},
      debug: (str) => {
        console.log('[STOMP Notifications]', str);
      },
      reconnectDelay: 5000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
    });

    this.stompClient.onConnect = (frame) => {
      console.log('Connected to Notification WebSocket:', frame);
    };

    this.stompClient.onStompError = (frame) => {
      console.error('Notification WebSocket STOMP error:', frame);
    };

    this.stompClient.activate();
  }

  subscribeToNotifications(userId: number): void {
    if (this.stompClient) {
      this.subscription = this.stompClient.subscribe(
        `/topic/notifications/${userId}`,
        (message) => {
          try {
            const notification = JSON.parse(message.body);
            this.notificationSubject.next(notification);
          } catch (e) {
            console.error('Error parsing notification:', e);
          }
        }
      );
    }
  }

  disconnect(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
      this.subscription = null;
    }
    if (this.stompClient) {
      this.stompClient.deactivate();
       ('Disconnected from Notification WebSocket');
    }
  }
}

