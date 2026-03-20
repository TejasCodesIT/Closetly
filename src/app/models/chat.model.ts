export interface Message {
  id: number;
  chatRoomId: number;
  senderId: number;
    senderName?: string; 
  content: string;
  sentAt: string;
  isRead: boolean;
  deleted?: boolean;
}

export interface ChatRoom {
  id: number;
  participants: number[];
  name: string; // other party display name
  createdAt: string;
  updatedAt: string;
  deleted?: boolean;

  // Optional fields for UI
  lastMessage?: string;
  time?: string; // e.g., "2h ago"
  online?: boolean;
}

export interface ChatRoomPreview {
  id: number;
  name: string; // other party display name
  lastMessage: string;
  time: string; // e.g. "2h ago"
  online?: boolean;
}

export interface CreateChatRoomRequest {
  productId?: number;
  bookingId?: number;
  orderId?: number;
  buyerId?: number;
  sellerId?: number;
}

export interface WebSocketMessage {
  chatRoomId: number;
  content: string;
}
