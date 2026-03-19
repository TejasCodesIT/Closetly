import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SidebarComponent } from '../../components/sidebar/sidebar.component';

interface ChatListItem {
  name: string;
  lastMessage: string;
  time: string;
}

@Component({
  selector: 'app-messages',
  standalone: true,
  imports: [CommonModule, SidebarComponent],
  templateUrl: './messages.component.html',
  styleUrl: './messages.component.scss'
})
export class MessagesComponent {
  chats: ChatListItem[] = [
    { name: 'John Doe', lastMessage: 'Is this available?', time: '2h ago' },
    { name: 'Sarah', lastMessage: 'I want to rent this', time: '1d ago' }
  ];

  selectedChat: ChatListItem | null = this.chats[0] ?? null;

  selectChat(chat: ChatListItem): void {
    this.selectedChat = chat;
  }
}

