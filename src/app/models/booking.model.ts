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
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | 'CANCELLED_BY_CUSTOMER' | 'CANCELLED_BY_SELLER' | 'DELIVERED' | 'COMPLETED';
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
  sellerName?: string;

  // Cancellation fields
  cancelledBy?: 'CUSTOMER' | 'SELLER';
  cancelReason?: string;
  cancelledAt?: string;

  deleted?: boolean;
  createdAt?: string;
  updatedAt?: string;
}
