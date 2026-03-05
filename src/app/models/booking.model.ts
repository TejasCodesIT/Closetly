export interface BookingRequest {
  productId: number;
  startDate: string;
  endDate: string;
  message?: string;
}

export interface Booking {
  id: number;
  productId: number;
  customerId: number;
  startDate: string;
  endDate: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  message?: string;
  deleted?: boolean;
  createdAt?: string;
  updatedAt?: string;
}
