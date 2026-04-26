import { Product } from './product.model';

export interface OrderItem {
  id: number;
  productId: number;
  productTitle: string;
  productBrand: string;
  productImage?: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  type: 'BUY' | 'RENT';
  startDate?: string;
  endDate?: string;
  rentalDays?: number;
}

export interface Order {
  id: number;
  customerId: number;
  customerName: string;
  customerEmail: string;
  sellerId: number;
  sellerName: string;
  sellerEmail: string;
  orderItems: OrderItem[];
  totalAmount: number;
  totalItems: number;
  status: string;
  createdAt: string;
  cancelledBy?: 'CUSTOMER' | 'SELLER';
  cancelReason?: string;
  cancelledAt?: string;
}

export interface CreateOrderRequest {
  items: OrderItemRequest[];
}

export interface OrderItemRequest {
  productId: number;
  type: 'BUY' | 'RENT';
  quantity: number;
  startDate?: string;
  endDate?: string;
}

export interface OrderPage {
  content: Order[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

