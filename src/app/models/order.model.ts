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
  orderItems: OrderItem[];
  totalAmount: number;
  totalItems: number;
  status: string;
  createdAt: string;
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

