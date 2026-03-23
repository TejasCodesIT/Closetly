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

  // Product details for UI display
  productTitle: string;
  productBrand?: string;
  productImageUrl?: string;
  totalPrice?: number;

  // Optional fields when API populates relations/DTOs (deprecated, use above)
  productName?: string;
  productImage?: string;
  customerName?: string;

  deleted?: boolean;
  createdAt?: string;
  updatedAt?: string;
}
