import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { BookingService } from '../../services/booking.service';
import { NotificationService } from '../../services/notification.service';
import { UserService } from '../../services/user.service';
import { WishlistService } from '../../services/wishlist.service';
import { ProductService } from '../../services/product.service';
import { Booking } from '../../models/booking.model';
import { Notification } from '../../models/notification.model';
import { Product } from '../../models/product.model';
import { WishlistItem } from '../../models/wishlist.model';
import { SidebarComponent } from '../../components/sidebar/sidebar.component';

@Component({
  selector: 'app-user-dashboard',
  templateUrl: './user-dashboard.component.html',
  styleUrls: ['./user-dashboard.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, SidebarComponent]
})
export class UserDashboardComponent implements OnInit {
  bookings: Booking[] = [];
  notifications: Notification[] = [];
  wishlistItems: WishlistItem[] = [];
  activeRentals: number = 0;
  totalEarnings: number = 0;
  closetValue: number = 0;
  loading = false;
  activeTab: 'active' | 'history' = 'active';
  currentUser: any;

  constructor(
    private bookingService: BookingService,
    private notificationService: NotificationService,
    private userService: UserService,
    private wishlistService: WishlistService,
    private productService: ProductService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadCurrentUser();
    this.loadWishlist();
  }

  loadCurrentUser(): void {
    this.userService.getCurrentUser().subscribe({
      next: (user) => {
        this.currentUser = user;
        this.loadBookings();
        this.loadNotifications();
        this.loadStats();
      },
      error: (error) => {
        console.error('Error loading current user:', error);
      }
    });
  }

  loadWishlist(): void {
    this.wishlistService.getWishlistItems().subscribe({
      next: (wishlistItems: WishlistItem[]) => {
        this.wishlistItems = wishlistItems;
      },
      error: (error) => {
        console.error('Error loading wishlist:', error);
        this.wishlistItems = [];
      }
    });
  }

  loadBookings(): void {
    this.loading = true;
    this.bookingService.getUserBookings().subscribe({
      next: (bookings) => {
        this.bookings = bookings;
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading bookings:', error);
        this.loading = false;
      }
    });
  }

  loadNotifications(): void {
    this.notificationService.getUserNotifications().subscribe({
      next: (notifications) => {
        this.notifications = notifications;
      },
      error: (error) => {
        console.error('Error loading notifications:', error);
      }
    });
  }

  loadStats(): void {
    this.userService.getUserStats().subscribe({
      next: (stats) => {
        this.activeRentals = stats.activeRentals;
        this.totalEarnings = stats.totalEarnings;
        this.closetValue = stats.closetValue;
      },
      error: (error) => {
        console.error('Error loading stats:', error);
      }
    });
  }

  switchTab(tab: 'active' | 'history'): void {
    this.activeTab = tab;
    // Filter bookings based on tab
  }

  viewDetails(bookingId: number): void {
    // Navigate to booking details
  }

  trackShipping(bookingId: number): void {
    // Track shipping
  }

  messageOwner(bookingId: number): void {
    // Message owner
  }

  clearNotifications(): void {
    this.notificationService.clearAllNotifications().subscribe({
      next: () => {
        this.notifications = [];
      },
      error: (error) => {
        console.error('Error clearing notifications:', error);
      }
    });
  }

  referFriend(): void {
    // Implement referral
  }

  listNewItem(): void {
    this.router.navigate(['/list-new-item']);
  }

  getNotificationIcon(type: string): string {
    switch (type) {
      case 'BOOKING_APPROVED':
        return 'https://static.codia.ai/s/image_89b88a80-d70d-4fe3-8871-8baa04659168.png';
      case 'NEW_MESSAGE':
        return 'https://static.codia.ai/s/image_25c8f398-f1a7-4903-b68d-d5a39cf67433.png';
      case 'BOOKING_DELIVERED':
        return 'https://static.codia.ai/s/image_a6c367d1-8bc6-49bf-8900-d0d74036dd89.png';
      default:
        return 'https://static.codia.ai/s/image_89b88a80-d70d-4fe3-8871-8baa04659168.png';
    }
  }

  getNotificationTitle(type: string): string {
    switch (type) {
      case 'BOOKING_APPROVED':
        return 'Booking Approved';
      case 'NEW_MESSAGE':
        return 'New Message';
      case 'BOOKING_DELIVERED':
        return 'Package Delivered';
      default:
        return 'Notification';
    }
  }

  removeFromWishlist(productId: number): void {
    this.wishlistService.removeFromWishlist(productId).subscribe({
      next: () => {
        // The service already updates the subject, so the UI will update automatically
        console.log('Item removed from wishlist');
      },
      error: (error) => {
        console.error('Error removing from wishlist:', error);
      }
    });
  }

  viewProduct(productId: number): void {
    this.router.navigate(['/products', productId]);
  }
}
