import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Order, CreateOrderRequest, OrderPage } from '../models/order.model';

@Injectable({
  providedIn: 'root'
})
export class OrderService {

  private apiUrl = `${environment.apiUrl}/api/orders`;

  constructor(private http: HttpClient) {}

  // ================= CREATE =================

  createOrder(productId: number): Observable<Order> {
    return this.http.post<Order>(`${this.apiUrl}/single`, { productId });
  }

  createOrderWithItems(request: CreateOrderRequest): Observable<Order> {
    return this.http.post<Order>(this.apiUrl, request);
  }

  // ✅ NEW: Checkout method that groups by seller
  checkout(): Observable<Order[]> {
    return this.http.post<Order[]>(`${this.apiUrl}/checkout`, {});
  }

  // ================= CUSTOMER =================

  // ✅ FIXED: return full page

  getMyOrders(page: number = 0, size: number = 20, status?: string): Observable<OrderPage> {
    let url = `${this.apiUrl}/my-orders?page=${page}&size=${size}`;
    if (status) {
      url += `&status=${status}`;
    }
    return this.http.get<OrderPage>(url);
  }


  getOrderHistory(
    sellerSide: boolean = false,
    page: number = 0,
    size: number = 20
  ): Observable<OrderPage> {
    return this.http.get<OrderPage>(
      `${this.apiUrl}/order-history?seller=${sellerSide}&page=${page}&size=${size}`
    );
  }

  // ================= SELLER (OLD - ORDER आधारित) =================

  getOrderRequests(page: number = 0, size: number = 20): Observable<OrderPage> {
    return this.http.get<OrderPage>(
      `${this.apiUrl}/order-requests?page=${page}&size=${size}`
    );
  }

  getSellerOrdersPaged(page: number = 0, size: number = 20): Observable<OrderPage> {
    return this.http.get<OrderPage>(
      `${this.apiUrl}/seller-orders?page=${page}&size=${size}`
    );
  }

  getSellerOrders(): Observable<Order[]> {
    return this.http.get<Order[]>(`${this.apiUrl}/seller`);
  }

  // ================= SELLER (NEW - ITEM आधारित) =================

  // 🚀 THIS IS YOUR MAIN FIX
  getSellerOrderItems(page: number = 0, size: number = 20): Observable<any> {
  return this.http.get<any>(
    `${this.apiUrl}/order-items/seller?page=${page}&size=${size}`
  );
}

  approveOrderItem(orderItemId: number): Observable<any> {
    return this.http.post(
      `${this.apiUrl}/order-items/${orderItemId}/approve`,
      {}
    );
  }

  rejectOrderItem(orderItemId: number): Observable<any> {
    return this.http.post(
      `${this.apiUrl}/order-items/${orderItemId}/reject`,
      {}
    );
  }

  // ================= COMMON =================

  getOrderById(orderId: number): Observable<Order> {
    return this.http.get<Order>(`${this.apiUrl}/${orderId}`);
  }

  approveOrder(orderId: number): Observable<Order> {
    return this.http.post<Order>(`${this.apiUrl}/${orderId}/approve`, {});
  }

  rejectOrder(orderId: number): Observable<Order> {
    return this.http.post<Order>(`${this.apiUrl}/${orderId}/reject`, {});
  }

  cancelOrder(orderId: number, reason: string): Observable<Order> {
    return this.http.put<Order>(`${this.apiUrl}/${orderId}/cancel?reason=${encodeURIComponent(reason)}`, {});
  }
}
