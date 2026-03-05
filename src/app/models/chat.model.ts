export interface Message {
  id: number;
  chatRoomId: number;
  senderId: number;
  content: string;
  sentAt: string;
  isRead: boolean;
  deleted?: boolean;
}

export interface ChatRoom {
  id: number;
  participants: number[];
  createdAt: string;
  updatedAt: string;
  deleted?: boolean;
}

export interface WebSocketMessage {
  chatRoomId: number;
  senderId: number;
  content: string;
  sentAt?: string;
}
