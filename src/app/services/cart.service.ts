import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { CartItem, AddToCartRequest, CartSummary, CartItemType } from '../models/cart.model';
import { BookingService } from './booking.service';
import { BookingRequest } from '../models/booking.model';

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private apiUrl = `${environment.apiUrl}/api/cart`;
  private cartItemsSubject = new BehaviorSubject<CartItem[]>([]);
  public cartItems$ = this.cartItemsSubject.asObservable();

  constructor(
    private http: HttpClient,
    private bookingService: BookingService
  ) {
    this.loadCartFromStorage();
  }

  // Add item to cart
  addToCart(request: AddToCartRequest): Observable<CartItem> {
    // For rentals, validate dates
    if (request.type === CartItemType.RENT && (!request.startDate || !request.endDate)) {
      throw new Error('Start date and end date are required for rentals');
    }

    return this.http.post<CartItem>(`${this.apiUrl}/add`, request).pipe(
      map(item => {
        const currentItems = this.cartItemsSubject.value;
        const existingIndex = currentItems.findIndex(cartItem =>
          cartItem.productId === item.productId && cartItem.type === item.type
        );

        if (existingIndex >= 0) {
          // Update existing item
          currentItems[existingIndex] = item;
        } else {
          // Add new item
          currentItems.push(item);
        }

        this.cartItemsSubject.next([...currentItems]);
        this.saveCartToStorage(currentItems);
        return item;
      })
    );
  }

  // Remove item from cart
  removeFromCart(cartItemId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/remove/${cartItemId}`).pipe(
      map(() => {
        const currentItems = this.cartItemsSubject.value;
        const filteredItems = currentItems.filter(item => item.id !== cartItemId);
        this.cartItemsSubject.next(filteredItems);
        this.saveCartToStorage(filteredItems);
      })
    );
  }

  // Get cart items
  getCartItems(): Observable<CartItem[]> {
    return this.http.get<CartItem[]>(`${this.apiUrl}/items`);
  }

  // Get cart summary
  getCartSummary(): Observable<CartSummary> {
    return this.http.get<CartSummary>(`${this.apiUrl}/summary`);
  }

  // Clear cart
  clearCart(): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/clear`).pipe(
      map(() => {
        this.cartItemsSubject.next([]);
        this.saveCartToStorage([]);
      })
    );
  }

  // Checkout cart (create bookings for rentals, handle purchases)
  checkoutCart(): Observable<any> {
    const cartItems = this.cartItemsSubject.value;

    // Separate rentals and purchases
    const rentalItems = cartItems.filter(item => item.type === CartItemType.RENT);
    const purchaseItems = cartItems.filter(item => item.type === CartItemType.BUY);

    const checkoutPromises: Observable<any>[] = [];

    // Create bookings for rentals
    rentalItems.forEach(item => {
      if (item.startDate && item.endDate) {
        const bookingRequest: BookingRequest = {
          productId: item.productId,
          startDate: item.startDate,
          endDate: item.endDate
        };
        checkoutPromises.push(this.bookingService.createBooking(bookingRequest));
      }
    });

    // Handle purchases (assuming there's a purchase API)
    if (purchaseItems.length > 0) {
      // TODO: Implement purchase API calls
      console.log('Purchase items:', purchaseItems);
    }

    // Clear cart after successful checkout
    return new Observable(observer => {
      Promise.all(checkoutPromises.map(p => p.toPromise())).then(() => {
        this.clearCart().subscribe(() => {
          observer.next({ success: true });
          observer.complete();
        });
      }).catch(error => {
        observer.error(error);
      });
    });
  }

  // Local storage fallback methods
  private saveCartToStorage(items: CartItem[]): void {
    try {
      localStorage.setItem('closetly_cart', JSON.stringify(items));
    } catch (error) {
      console.error('Error saving cart to localStorage:', error);
    }
  }

  private loadCartFromStorage(): void {
    try {
      const stored = localStorage.getItem('closetly_cart');
      if (stored) {
        const items = JSON.parse(stored);
        this.cartItemsSubject.next(items);
      }
    } catch (error) {
      console.error('Error loading cart from localStorage:', error);
    }
  }

  // Get current cart items count
  getCartItemsCount(): Observable<number> {
    return this.cartItems$.pipe(
      map(items => items.reduce((total, item) => total + item.quantity, 0))
    );
  }

  // Get cart total value
  getCartTotalValue(): Observable<number> {
    return this.cartItems$.pipe(
      map(items => items.reduce((total, item) => {
        const price = item.type === CartItemType.RENT ? item.productRentPricePerDay || 0 : item.productSalePrice || 0;
        return total + (price * item.quantity);
      }, 0))
    );
  }
}