import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Order, CreateOrderRequest } from '../models/order.model';

@Injectable({
  providedIn: 'root'
})
export class OrderService {
  private apiUrl = `${environment.apiUrl}/api/orders`;

  constructor(private http: HttpClient) {}

  // Legacy method for backward compatibility
  createOrder(productId: number): Observable<Order> {
    return this.http.post<Order>(`${this.apiUrl}/single`, { productId });
  }

  // New method for creating orders with multiple items
  createOrderWithItems(request: CreateOrderRequest): Observable<Order> {
    return this.http.post<Order>(this.apiUrl, request);
  }

  // Get customer's orders
  getCustomerOrders(): Observable<Order[]> {
    return this.http.get<Order[]>(this.apiUrl);
  }

  // Get specific order
  getOrderById(orderId: number): Observable<Order> {
    return this.http.get<Order>(`${this.apiUrl}/${orderId}`);
  }

  // ========== NEW METHODS FOR BUY FLOW ==========

  // Get orders received by seller (for approval/rejection)
  getSellerOrders(): Observable<Order[]> {
    return this.http.get<Order[]>(`${this.apiUrl}/seller`);
  }

  // Approve order (seller only)
  approveOrder(orderId: number): Observable<Order> {
    return this.http.post<Order>(`${this.apiUrl}/${orderId}/approve`, {});
  }

  // Reject order (seller only)
  rejectOrder(orderId: number): Observable<Order> {
    return this.http.post<Order>(`${this.apiUrl}/${orderId}/reject`, {});
  }
}

