import { Component, OnInit, OnDestroy, ElementRef, ViewChild, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BreadcrumbComponent, BreadcrumbItem } from '../../components/breadcrumb/breadcrumb.component';
import { ChatService } from '../../services/chat.service';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';
import { ChatRoom, Message } from '../../models/chat.model';
import { getErrorMessage } from '../../utils/error.utils';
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

  private isBrowser(): boolean {
    return typeof window !== 'undefined';
  }

  chats: ChatRoom[] = [];
  selectedChat: ChatRoom | null = null;

  messages: Message[] = [];
  newMessage = '';
  isMobileView = false;

  currentUserId = 0;
  connectionState: 'connecting' | 'connected' | 'disconnected' = 'disconnected';

  breadcrumbItems: BreadcrumbItem[] = [
    { label: 'Home', routerLink: '/home' },
    { label: 'Messages' }
  ];

  sending = false;

  loading = true;
  messagesLoading = false;

  private destroy$ = new Subject<void>();
  private loadedRoomId: number | null = null;
  private messageFingerprints = new Set<string>();

  @ViewChild('scrollAnchor') scrollAnchor!: ElementRef<HTMLDivElement>;

  constructor(
    private chatService: ChatService,
    private authService: AuthService,
    private toast: ToastService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  // ✅ Handle browser back properly
  @HostListener('window:popstate')
  onBackButton() {
    if (this.isMobileView && this.selectedChat) {
      this.selectedChat = null;
    }
  }

  ngOnInit(): void {

    this.checkScreen();
    if (this.isBrowser()) {
      window.addEventListener('resize', () => this.checkScreen());
    }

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

    // 🔹 Load user + rooms
    this.authService.getCurrentUser()
      .pipe(takeUntil(this.destroy$))
      .subscribe(user => {
        if (!user) return;

        this.currentUserId = user.id;

        const bookingIdRaw = this.route.snapshot.queryParams['bookingId'];
        const bookingId = bookingIdRaw ? Number(bookingIdRaw) : null;

        const loadRoomsAndSelect = (roomIdToSelect: number | null, fromBooking = false) => {

          this.chatService.getMyRooms()
            .pipe(takeUntil(this.destroy$))
            .subscribe({
              next: (rooms) => {

              this.chats = (rooms ?? []).map((room: any) => ({
                ...room,
                name: room.name || 'USER',
                lastMessage: room.lastMessage || '',
                time: room.time || ''
              }));

              const roomIdParam = this.route.snapshot.queryParams['roomId'];
              const roomId = roomIdToSelect ?? (roomIdParam ? Number(roomIdParam) : null);

              if (roomId != null) {
                this.selectedChat = this.chats.find(r => r.id === roomId) ?? { id: roomId } as ChatRoom;
              } else {
                // ❌ DO NOT auto select first chat
                this.selectedChat = null;
              }

              if (this.selectedChat?.id != null) {
                this.chatService.connectWebSocket(this.selectedChat.id);
              } else {
                this.messages = [];
                this.messageFingerprints.clear();
                this.loadedRoomId = null;
              }

              this.loading = false;

            },
            error: () => {
              this.loading = false;
            }
          });
        };

        if (bookingId != null) {
          this.chatService.createOrGetChatRoomByBooking(bookingId)
            .pipe(takeUntil(this.destroy$))
            .subscribe({
              next: (room) => loadRoomsAndSelect(room.id, true),
              error: (err) => {
                this.toast.error(getErrorMessage(err, 'Unable to start chat.'));
                loadRoomsAndSelect(null);
              }
            });
        } else {
          loadRoomsAndSelect(null);
        }
      });
  }

  // ✅ Select chat (mobile safe)
  selectChat(chat: ChatRoom): void {
    if (!chat?.id) return;

    this.selectedChat = chat;
    this.messages = [];
    this.messageFingerprints.clear();
    this.loadedRoomId = null;

    // ✅ push state ONLY on mobile
    if (this.isMobileView && typeof history !== 'undefined') {
      history.pushState({ chatOpen: true }, '');
    }

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { roomId: chat.id },
      queryParamsHandling: 'merge'
    });

    this.chatService.connectWebSocket(chat.id);

    if (this.connectionState === 'connected') {
      this.loadMessages(chat.id);
    }
  }

  loadMessages(roomId: number): void {

    if (this.loadedRoomId === roomId && this.messages.length > 0) return;

    this.messagesLoading = true;

    this.loadedRoomId = roomId;
    this.messages = [];
    this.messageFingerprints.clear();

    this.chatService.subscribeToChatRoom(roomId);

    this.chatService.getMessages(roomId).subscribe({
      next: msgs => {

        const merged: Message[] = [];
        const seen = new Set<string>();

        const add = (m: Message) => {
          const f = `${m.senderId}|${m.content}|${m.sentAt}`;
          if (seen.has(f)) return;
          seen.add(f);
          merged.push(m);
        };

        (msgs ?? []).forEach(add);

        merged.sort((a, b) =>
          new Date(a.sentAt || 0).getTime() -
          new Date(b.sentAt || 0).getTime()
        );

        this.messages = merged;
        this.messageFingerprints = seen;

        this.messagesLoading = false;

        this.scrollToBottom();
      },

      error: (err) => {

        this.messagesLoading = false;

        this.messages = [];

        this.toast.error(
          getErrorMessage(err, 'Unable to load messages.')
        );
      }
    });
  }

  sendMessage(): void {
    if (!this.newMessage.trim() || !this.selectedChat?.id) return;
    if (this.connectionState !== 'connected' || this.sending) return;

    this.sending = true;

    this.chatService.sendWebSocketMessage(this.selectedChat.id, this.newMessage);
    this.newMessage = '';

    setTimeout(() => (this.sending = false), 400);
  }

  closeChat() {
    this.selectedChat = null;

    if (this.isMobileView && typeof history !== 'undefined') {
      history.back();
    }
  }

  private scrollToBottom(): void {
    if (!this.scrollAnchor) return;

    requestAnimationFrame(() => {
      this.scrollAnchor.nativeElement.scrollIntoView({
        behavior: 'smooth',
        block: 'end'
        
      });
    });
  }

  checkScreen() {
    this.isMobileView = this.isBrowser() ? window.innerWidth < 768 : false;
  }

  ngOnDestroy(): void {
    this.chatService.disconnect();
    this.destroy$.next();
    this.destroy$.complete();
  }
}