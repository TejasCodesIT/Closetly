import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { environment } from '../../environments/environment';
import { Product } from '../models/product.model';
import { CartItem, CartItemType } from '../models/cart.model';

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private readonly apiUrl = `${environment.apiUrl}/api/cart`;
  private readonly itemsSubject = new BehaviorSubject<CartItem[]>([]);
  readonly items$ = this.itemsSubject.asObservable();

  constructor(private http: HttpClient) {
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

    return this.http.post<CartItem>(this.apiUrl, request);
  }

  removeFromCart(cartItemId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${cartItemId}`);
  }

  getCartItems(): Observable<CartItem[]> {
    return this.http.get<CartItem[]>(this.apiUrl);
  }

  updateQuantity(cartItemId: string, quantity: number): Observable<CartItem> {
    return this.http.put<CartItem>(`${this.apiUrl}/${cartItemId}/quantity`, { quantity });
  }

  clearCart(): Observable<void> {
    return this.http.delete<void>(this.apiUrl);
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