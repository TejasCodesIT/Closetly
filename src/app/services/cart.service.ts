import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { isPlatformBrowser } from '@angular/common';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { environment } from '../../environments/environment';
import { Product } from '../models/product.model';
import { CartItem, CartItemType } from '../models/cart.model';
import { ApiBaseService } from './api-base.service';

@Injectable({
  providedIn: 'root'
})
export class CartService extends ApiBaseService {
  private readonly resource = 'cart';
  private readonly itemsSubject = new BehaviorSubject<CartItem[]>([]);
  readonly items$ = this.itemsSubject.asObservable();

  constructor(
    http: HttpClient,
    @Inject(PLATFORM_ID) platformId: Object
  ) {
    super(http, platformId);
    this.loadCartItems(); // Load from backend on service initialization
  }

  addToCart(product: Product, type: CartItemType = CartItemType.BUY, quantity: number = 1, startDate?: string, endDate?: string): Observable<CartItem> {
    const request = {
      productId: product.id,
      type,
      quantity,
      startDate,
      endDate
    };

    return this.post<CartItem>(`${this.resource}`, request);
  }

  removeFromCart(cartItemId: string): Observable<void> {
    return this.delete<void>(`${this.resource}/${cartItemId}`);
  }

  getCartItems(): Observable<CartItem[]> {
    return this.get<CartItem[]>(`${this.resource}`);
  }

  updateQuantity(cartItemId: string, quantity: number): Observable<CartItem> {
    return this.put<CartItem>(`${this.resource}/${cartItemId}/quantity`, { quantity });
  }

  clearCart(): Observable<void> {
    return this.delete<void>(`${this.resource}`);
  }

  // Local methods for reactive updates
  private loadCartItems(): void {
    this.getCartItems().subscribe({
      next: (items) => this.itemsSubject.next(items),
      error: (error) => {
        console.error('Error loading cart items:', error);
        this.itemsSubject.next([]);
      }
    });
  }

  // Refresh cart items after operations
  refreshCart(): void {
    this.loadCartItems();
  }
}