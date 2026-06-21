import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, Subject } from 'rxjs';
import { isPlatformBrowser } from '@angular/common';
import { environment } from '../../environments/environment';
import { Notification, NotificationEvent } from '../models/notification.model';
import { Client, StompSubscription } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { ApiBaseService } from './api-base.service';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class NotificationService extends ApiBaseService {
  protected resource = 'notifications';
  private wsUrl = environment.wsUrl;

  private stompClient: Client | null = null;
  private notificationSubject = new Subject<NotificationEvent>();
  public notifications$ = this.notificationSubject.asObservable();
  private subscription: StompSubscription | null = null;
  private isBrowser: boolean;

  constructor(
    http: HttpClient,
    @Inject(PLATFORM_ID) platformId: Object,
    private authService: AuthService
  ) {
    super(http, platformId);
    this.isBrowser = isPlatformBrowser(platformId);
  }

  getNotifications(userId: number): Observable<Notification[]> {
    return this.get<Notification[]>(`${this.resource}/user/${userId}`);
  }

  getUserNotifications(): Observable<Notification[]> {
    return this.get<Notification[]>(`${this.resource}/user`);
  }

  clearAllNotifications(): Observable<void> {
    return this.delete<void>(`${this.resource}/clear`);
  }

  createNotification(notification: Notification): Observable<Notification> {
    return this.post<Notification>(`${this.resource}`, notification);
  }

  async connectWebSocket(): Promise<void> {
    // Skip WebSocket connection on SSR - only on browser
    if (!this.isBrowser) {
      return;
    }

    if (this.stompClient && this.stompClient.active) {
      return;
    }

    const token = this.isBrowser
      ? this.authService.getWebSocketToken()
      : null;

    const { default: SockJS } = await import('sockjs-client');

    this.stompClient = new Client({
      webSocketFactory: () => new SockJS(this.wsUrl),
      connectHeaders: token ? { Authorization: `Bearer ${token}` } : undefined,
      debug: (str) => {
},
      reconnectDelay: 5000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
    });

    this.stompClient.onConnect = (frame) => {
};

    this.stompClient.onStompError = (frame) => {
};

    this.stompClient.onWebSocketError = (error) => {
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
}
  }
}

