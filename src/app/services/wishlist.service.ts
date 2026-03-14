import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap, catchError, of } from 'rxjs';
import { WishlistItem, AddToWishlistRequest, WishlistCheckResponse } from '../models/wishlist.model';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class WishlistService {
  private apiUrl = `${environment.apiUrl}/api/wishlist`;
  private wishlistSubject = new BehaviorSubject<WishlistItem[]>([]);
  public wishlist$ = this.wishlistSubject.asObservable();

  constructor(private http: HttpClient) {
    this.loadWishlist();
  }

  private loadWishlist(): void {
    this.getWishlist().subscribe({
      next: (items) => {
        this.wishlistSubject.next(items);
      },
      error: (error) => {
        console.error('Error loading wishlist:', error);
        this.wishlistSubject.next([]);
      }
    });
  }

  getWishlist(): Observable<WishlistItem[]> {
    return this.http.get<WishlistItem[]>(this.apiUrl);
  }

  addToWishlist(productId: number): Observable<WishlistItem> {
    const request: AddToWishlistRequest = { productId };
    return this.http.post<WishlistItem>(`${this.apiUrl}/add`, request).pipe(
      tap((newItem) => {
        const currentItems = this.wishlistSubject.value;
        this.wishlistSubject.next([...currentItems, newItem]);
      }),
      catchError((error) => {
        console.error('Error adding to wishlist:', error);
        throw error;
      })
    );
  }

  removeFromWishlist(productId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/remove/${productId}`).pipe(
      tap(() => {
        const currentItems = this.wishlistSubject.value;
        const updatedItems = currentItems.filter(item => item.productId !== productId);
        this.wishlistSubject.next(updatedItems);
      }),
      catchError((error) => {
        console.error('Error removing from wishlist:', error);
        throw error;
      })
    );
  }

  checkInWishlist(productId: number): Observable<WishlistCheckResponse> {
    return this.http.get<WishlistCheckResponse>(`${this.apiUrl}/check/${productId}`);
  }

  isInWishlist(productId: number): boolean {
    const currentItems = this.wishlistSubject.value;
    return currentItems.some(item => item.productId === productId);
  }

  getWishlistItems(): Observable<WishlistItem[]> {
    return this.wishlist$;
  }

  getWishlistProductIds(): number[] {
    return this.wishlistSubject.value.map(item => item.productId);
  }
}