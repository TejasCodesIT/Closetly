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
  sellerId?: number;
  startDate: string;
  endDate: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  message?: string;

  // Optional fields when API populates relations/DTOs
  productName?: string;
  productImage?: string;
  customerName?: string;

  deleted?: boolean;
  createdAt?: string;
  updatedAt?: string;
}
