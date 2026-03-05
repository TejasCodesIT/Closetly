export interface Notification {
  id: number;
  userId: number;
  content: string;
  seen: boolean;
  createdAt: string;
  deleted?: boolean;
  type?: string;
}

export interface NotificationEvent {
  type: 'BOOKING_APPROVED' | 'BOOKING_REJECTED' | 'NEW_REVIEW' | 'NEW_MESSAGE' | 'BOOKING_CONFLICT';
  content: string;
  timestamp: string;
}
