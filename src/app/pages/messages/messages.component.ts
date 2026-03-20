import { Component, OnInit, OnDestroy, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChatService } from '../../services/chat.service';
import { AuthService } from '../../services/auth.service';
import { ChatRoom, Message } from '../../models/chat.model';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { ActivatedRoute, Router } from '@angular/router';

@Component({
  selector: 'app-messages',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './messages.component.html',
  styleUrl: './messages.component.scss'
})
export class MessagesComponent implements OnInit, OnDestroy {
  // chats: any[] = [];
  chats: ChatRoom[] = [];
  selectedChat: any = null;

  messages: Message[] = [];
  newMessage = '';

  currentUserId = 0;
  connectionState: 'connecting' | 'connected' | 'disconnected' = 'disconnected';

  sending = false;

  private destroy$ = new Subject<void>();
  private loadedRoomId: number | null = null;
  private messageFingerprints = new Set<string>();

  @ViewChild('scrollAnchor') scrollAnchor!: ElementRef<HTMLDivElement>;

  constructor(
    private chatService: ChatService,
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  

  ngOnInit(): void {
  // 🔹 Connection state
  this.chatService.connectionState$
    .pipe(takeUntil(this.destroy$))
    .subscribe(state => {
      this.connectionState = state;
      if (state === 'connected' && this.selectedChat?.id != null) {
        this.loadMessages(this.selectedChat.id);
      }
    });

  // 🔹 Real-time messages
  this.chatService.messages$
    .pipe(takeUntil(this.destroy$))
    .subscribe(message => {
      if (!this.selectedChat || message.chatRoomId !== this.selectedChat.id) return;

      const fingerprint = `${message.senderId}|${message.content}|${message.sentAt}`;
      if (this.messageFingerprints.has(fingerprint)) return;

      this.messageFingerprints.add(fingerprint);
      this.messages.push(message);
      this.scrollToBottom();
    });

  // 🔹 Load current user + rooms
  this.authService.getCurrentUser()
    .pipe(takeUntil(this.destroy$))
    .subscribe(user => {
      if (!user) return;

      this.currentUserId = user.id;

      this.chatService.getMyRooms()
        .pipe(takeUntil(this.destroy$))
        .subscribe(rooms => {console.log("🔥 ROOMS:", rooms); 

          // ✅ 🔥 IMPORTANT FIX: map chat name correctly
          this.chats = (rooms ?? []).map((room: any) => {

            const isBuyer = room.buyerId === this.currentUserId;
            

            return {
              ...room,
              name: room.name|| 'USER',
              lastMessage: room.lastMessage || '',
              time: room.time || ''
            };
          });

          // 🔹 Select chat
          const roomIdRaw = this.route.snapshot.queryParams['roomId'];
          const roomId = roomIdRaw ? Number(roomIdRaw) : null;

          if (roomId != null) {
            this.selectedChat =
              this.chats.find(r => r.id === roomId) ?? { id: roomId };
          } else {
            this.selectedChat = this.chats.length ? this.chats[0] : null;
          }

          // 🔹 Connect WebSocket
          if (this.selectedChat?.id != null) {
            this.chatService.connectWebSocket(this.selectedChat.id);
          } else {
            this.messages = [];
            this.messageFingerprints.clear();
            this.loadedRoomId = null;
          }
        });
    });
}

  selectChat(chat: any): void {
    if (!chat?.id) return;
    this.selectedChat = chat;
    this.messages = [];
    this.messageFingerprints.clear();
    this.loadedRoomId = null;

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { roomId: chat.id },
      queryParamsHandling: 'merge',
      replaceUrl: true
    });

    // Ensure WS subscription is updated for the new room.
    this.chatService.connectWebSocket(chat.id);

    if (this.connectionState === 'connected') this.loadMessages(chat.id);
  }

  loadMessages(roomId: number): void {
    if (this.loadedRoomId === roomId && this.messages.length > 0) return;

    this.loadedRoomId = roomId;
    this.messages = [];
    this.messageFingerprints.clear();

    this.chatService.subscribeToChatRoom(roomId);

    this.chatService.getMessages(roomId).subscribe({
      next: msgs => {
        if (this.loadedRoomId !== roomId) return; // stale response

        const fetched = msgs ?? [];
        const existing = this.messages ?? [];

        const merged: Message[] = [];
        const seen = new Set<string>();

        const add = (m: Message) => {
          const fingerprint = `${m.senderId}|${m.content}|${m.sentAt}`;
          if (seen.has(fingerprint)) return;
          seen.add(fingerprint);
          merged.push(m);
        };

        // Prefer fetched messages but also keep any websocket messages received during load.
        for (const m of fetched) add(m);
        for (const m of existing) add(m);

        merged.sort((a, b) => {
          const ta = a.sentAt ? new Date(a.sentAt).getTime() : 0;
          const tb = b.sentAt ? new Date(b.sentAt).getTime() : 0;
          return ta - tb;
        });

        this.messages = merged;

        this.messageFingerprints.clear();
        for (const m of this.messages) {
          const fingerprint = `${m.senderId}|${m.content}|${m.sentAt}`;
          this.messageFingerprints.add(fingerprint);
        }
        this.scrollToBottom();
      },
      error: () => {
        this.messages = [];
      }
    });
  }

  sendMessage(): void {
    if (!this.newMessage.trim()) return;
    if (!this.selectedChat?.id) return;
    if (this.connectionState !== 'connected') return;
    if (this.sending) return;

    this.sending = true;

    this.chatService.sendWebSocketMessage(this.selectedChat.id, this.newMessage);
    this.newMessage = '';

    setTimeout(() => (this.sending = false), 400);
  }

  private scrollToBottom(): void {
    if (!this.scrollAnchor) return;
    requestAnimationFrame(() => {
      this.scrollAnchor.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'end' });
    });
  }

  ngOnDestroy(): void {
    this.chatService.disconnect();
    this.destroy$.next();
    this.destroy$.complete();
  }
}