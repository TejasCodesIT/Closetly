import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChatService } from '../../services/chat.service';
import { Message } from '../../models/chat.model';
import { AuthService } from '../../services/auth.service';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
  selector: 'app-chat',
  templateUrl: './chat.component.html',
  styleUrls: ['./chat.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule]
})
export class ChatComponent implements OnInit, OnDestroy {
  messages: Message[] = [];
  newMessage = '';
  chatRoomId = 1; 
  currentUserId = 0;
  loading = false;
  connected = false;
  private destroy$ = new Subject<void>();

  constructor(
    private chatService: ChatService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
 this.authService.getCurrentUser()
  .pipe(takeUntil(this.destroy$))
  .subscribe(user => {
    if (!user) return;

    this.currentUserId = user.id;

    console.log('🆔 currentUserId:', this.currentUserId);

    this.chatService.connectWebSocket(this.chatRoomId);

    this.chatService.connected$
      .pipe(takeUntil(this.destroy$))
      .subscribe(connected => {
        this.connected = connected;
        if (connected) {
          this.chatService.subscribeToChatRoom(this.chatRoomId);
          this.loadMessages();
        }
      });

    this.chatService.messages$
      .pipe(takeUntil(this.destroy$))
      .subscribe((message: Message) => {
        this.messages.push(message);
      });
  });
}

  loadMessages(): void {
    this.loading = true;
    this.chatService.getMessages(this.chatRoomId).subscribe({
      next: (messages) => {
        this.messages = messages;
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading messages:', error);
        this.loading = false;
      }
    });
  }

  sendMessage(): void {
    if (this.newMessage.trim()) {
      this.chatService.sendWebSocketMessage(
        this.chatRoomId,
        this.newMessage
      );
      this.newMessage = '';
    }
  }

  ngOnDestroy(): void {
    this.chatService.disconnect();
    this.destroy$.next();
    this.destroy$.complete();
  }
}
