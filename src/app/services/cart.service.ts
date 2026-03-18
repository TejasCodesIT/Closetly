import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { Product } from '../models/product.model';

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private readonly storageKey = 'closetly_buy_cart_v1';
  private readonly itemsSubject = new BehaviorSubject<Product[]>(this.loadFromStorage());
  readonly items$ = this.itemsSubject.asObservable();

  addToCart(product: Product): Observable<void> {
    const current = this.itemsSubject.value;
    const exists = current.some(p => p.id === product.id);
    const next = exists ? current : [...current, product];
    this.itemsSubject.next(next);
    this.saveToStorage(next);
    return of(void 0);
  }

  removeFromCart(productId: number): Observable<void> {
    const next = this.itemsSubject.value.filter(p => p.id !== productId);
    this.itemsSubject.next(next);
    this.saveToStorage(next);
    return of(void 0);
  }

  getCartItems(): Observable<Product[]> {
    return of(this.itemsSubject.value);
  }

  clearCart(): Observable<void> {
    this.itemsSubject.next([]);
    this.saveToStorage([]);
    return of(void 0);
  }

  private saveToStorage(items: Product[]): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(items));
    } catch (error) {
      console.error('Error saving cart:', error);
    }
  }

  private loadFromStorage(): Product[] {
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.error('Error loading cart:', error);
      return [];
    }
  }
}