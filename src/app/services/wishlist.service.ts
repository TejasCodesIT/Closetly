import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { isPlatformBrowser } from '@angular/common';
import { BehaviorSubject, Observable, forkJoin, of } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { WishlistItem, AddToWishlistRequest, WishlistCheckResponse } from '../models/wishlist.model';
import { AuthService } from './auth.service';
import { ApiBaseService } from './api-base.service';

const GUEST_WISHLIST_KEY = 'closetly_guest_wishlist';

@Injectable({
  providedIn: 'root'
})
export class WishlistService extends ApiBaseService {
  protected resource = 'wishlist';
  private wishlistSubject = new BehaviorSubject<WishlistItem[]>([]);
  public wishlist$ = this.wishlistSubject.asObservable();
  private lastAuthState = false;
  private isBrowser: boolean;

  constructor(
    http: HttpClient,
    @Inject(PLATFORM_ID) platformId: Object,
    private authService: AuthService
  ) {
    super(http, platformId);
    this.isBrowser = isPlatformBrowser(platformId);
    
    // Watch for login state changes to sync guest wishlist
    this.lastAuthState = this.authService.isAuthenticated();

    // If already authenticated and we have guest wishlist data, sync it to the server.
    if (this.lastAuthState && this.loadGuestWishlistIds().length) {
      this.syncGuestWishlistToServer();
    }

    this.authService.currentUser$.subscribe((user) => {
      const isAuthenticated = !!user;
      if (!this.lastAuthState && isAuthenticated) {
        this.syncGuestWishlistToServer();
      }
      this.lastAuthState = isAuthenticated;

      // Reload wishlist on auth changes so UI reflects the correct source
      this.loadWishlist();
    });

    this.loadWishlist();
  }

  private loadWishlist(): void {
    if (this.authService.isAuthenticated()) {
      // Logged-in state: load from backend
      this.loadServerWishlist();
    } else {
      // Guest state: load from localStorage
      this.wishlistSubject.next(this.loadGuestWishlistItems());
    }
  }

  private loadServerWishlist(): void {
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
    if (!this.authService.isAuthenticated()) {
      return of(this.loadGuestWishlistItems());
    }
    return this.get<WishlistItem[]>(`${this.resource}`);
  }

  private loadGuestWishlistIds(): number[] {
    if (!this.isBrowser) {
      return [];
    }
    try {
      const stored = localStorage.getItem(GUEST_WISHLIST_KEY);
      if (!stored) {
        return [];
      }
      const parsed = JSON.parse(stored);
      return Array.isArray(parsed) ? parsed.filter((id: any) => typeof id === 'number') : [];
    } catch (error) {
      console.error('Error reading guest wishlist from localStorage:', error);
      return [];
    }
  }

  private saveGuestWishlistIds(ids: number[]): void {
    if (!this.isBrowser) {
      return;
    }
    try {
      localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(ids));
    } catch (error) {
      console.error('Error saving guest wishlist to localStorage:', error);
    }
  }

  private clearGuestWishlist(): void {
    if (!this.isBrowser) {
      return;
    }
    try {
      localStorage.removeItem(GUEST_WISHLIST_KEY);
    } catch (error) {
      console.error('Error clearing guest wishlist from localStorage:', error);
    }
  }

  private buildGuestWishlistItem(productId: number): WishlistItem {
    return {
      id: 0,
      userId: 0,
      productId,
      productTitle: '',
      productDescription: '',
      productBrand: '',
      productSalePrice: 0,
      productRentPrice: 0,
      productImages: [],
      isForSale: false,
      isForRent: false,
      addedAt: new Date().toISOString()
    };
  }

  private loadGuestWishlistItems(): WishlistItem[] {
    return this.loadGuestWishlistIds().map(id => this.buildGuestWishlistItem(id));
  }

  private syncGuestWishlistToServer(): void {
    const guestIds = this.loadGuestWishlistIds();
    if (!guestIds.length) {
      return;
    }

    this.getWishlist().subscribe({
      next: (serverItems) => {
        const serverIds = new Set(serverItems.map(i => i.productId));
        const missingIds = guestIds.filter(id => !serverIds.has(id));

        if (!missingIds.length) {
          this.clearGuestWishlist();
          return;
        }

        const syncRequests = missingIds.map(id =>
          this.addToWishlist(id).pipe(
            catchError((error) => {
              console.error('Error syncing wishlist item to server:', error);
              return of(null);
            })
          )
        );

        forkJoin(syncRequests).subscribe({
          next: () => {
            this.clearGuestWishlist();
            this.loadWishlist();
          },
          error: (error) => {
            console.error('Error syncing guest wishlist to server:', error);
          }
        });
      },
      error: (error) => {
        console.error('Error loading server wishlist for sync:', error);
      }
    });
  }

  addToWishlist(productId: number): Observable<WishlistItem> {
    if (!this.authService.isAuthenticated()) {
      const currentIds = this.loadGuestWishlistIds();
      if (currentIds.includes(productId)) {
        const existingItem = this.wishlistSubject.value.find(item => item.productId === productId);
        return of(existingItem ?? this.buildGuestWishlistItem(productId));
      }
      
      const newIds = [...currentIds, productId];
      this.saveGuestWishlistIds(newIds);

      const newItem = this.buildGuestWishlistItem(productId);
      this.wishlistSubject.next([...this.wishlistSubject.value, newItem]);
      return of(newItem);
    }

    const request: AddToWishlistRequest = { productId };
    return this.post<WishlistItem>(`${this.resource}/add`, request).pipe(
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
    if (!this.authService.isAuthenticated()) {
      const currentIds = this.loadGuestWishlistIds();
      const updatedIds = currentIds.filter(id => id !== productId);
      this.saveGuestWishlistIds(updatedIds);

      const currentItems = this.wishlistSubject.value;
      const updatedItems = currentItems.filter(item => item.productId !== productId);
      this.wishlistSubject.next(updatedItems);
      return of(void 0);
    }

    return this.delete<void>(`${this.resource}/remove/${productId}`).pipe(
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
    if (!this.authService.isAuthenticated()) {
      return of({ inWishlist: this.isInWishlist(productId) });
    }
    return this.get<WishlistCheckResponse>(`${this.resource}/check/${productId}`);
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