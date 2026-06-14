import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Order, CreateOrderRequest, OrderPage } from '../models/order.model';
import { ApiBaseService } from './api-base.service';

@Injectable({
  providedIn: 'root'
})
export class OrderService {

  protected resource = 'orders';

  constructor(private api: ApiBaseService) {}

  // ================= CREATE =================

  createOrder(productId: number): Observable<Order> {
    return this.api.post<Order>(`${this.resource}/single`, { productId });
  }

  createOrderWithItems(request: CreateOrderRequest): Observable<Order> {
    return this.api.post<Order>(`${this.resource}`, request);
  }

  // ✅ NEW: Checkout method that groups by seller
  checkout(): Observable<Order[]> {
    return this.api.post<Order[]>(`${this.resource}/checkout`, {});
  }

  // ================= CUSTOMER =================

  // ✅ FIXED: return full page

  getMyOrders(page: number = 0, size: number = 20, status?: string): Observable<OrderPage> {
    let url = `${this.resource}/my-orders?page=${page}&size=${size}`;
    if (status) {
      url += `&status=${status}`;
    }
    return this.api.get<OrderPage>(`${url}`);
  }


  getOrderHistory(
    sellerSide: boolean = false,
    page: number = 0,
    size: number = 20
  ): Observable<OrderPage> {
    return this.api.get<OrderPage>(
      `${this.resource}/order-history?seller=${sellerSide}&page=${page}&size=${size}`
    );
  }

  // ================= SELLER (OLD - ORDER आधारित) =================

  getOrderRequests(page: number = 0, size: number = 20): Observable<OrderPage> {
    return this.api.get<OrderPage>(
      `${this.resource}/order-requests?page=${page}&size=${size}`
    );
  }

  getSellerOrdersPaged(page: number = 0, size: number = 20): Observable<OrderPage> {
    return this.api.get<OrderPage>(
      `${this.resource}/seller-orders?page=${page}&size=${size}`
    );
  }

  getSellerOrders(): Observable<Order[]> {
    return this.api.get<Order[]>(`${this.resource}/seller`);
  }

  // ================= SELLER (NEW - ITEM आधारित) =================

  // 🚀 THIS IS YOUR MAIN FIX
  getSellerOrderItems(page: number = 0, size: number = 20): Observable<any> {
  return this.api.get<any>(
    `${this.resource}/order-items/seller?page=${page}&size=${size}`
  );
}

  approveOrderItem(orderItemId: number): Observable<any> {
    return this.api.post(
      `${this.resource}/order-items/${orderItemId}/approve`,
      {}
    );
  }

  rejectOrderItem(orderItemId: number): Observable<any> {
    return this.api.post(
      `${this.resource}/order-items/${orderItemId}/reject`,
      {}
    );
  }

  // ================= COMMON =================

  getOrderById(orderId: number): Observable<Order> {
    return this.api.get<Order>(`${this.resource}/${orderId}`);
  }

  approveOrder(orderId: number): Observable<Order> {
    return this.api.post<Order>(`${this.resource}/${orderId}/approve`, {});
  }

  rejectOrder(orderId: number): Observable<Order> {
    return this.api.post<Order>(`${this.resource}/${orderId}/reject`, {});
  }

  cancelOrder(orderId: number, reason: string): Observable<Order> {
    return this.api.put<Order>(`${this.resource}/${orderId}/cancel?reason=${encodeURIComponent(reason)}`, {});
  }
}
