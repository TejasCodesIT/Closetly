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

type DashboardSection = 'dashboard' | 'myBookings' | 'bookingRequests' | 'myProducts' | 'profile' | 'messages';

@Component({
  selector: 'app-user-dashboard',
  templateUrl: './user-dashboard.component.html',
  styleUrls: ['./user-dashboard.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, SidebarComponent]
})
export class UserDashboardComponent implements OnInit {
  private readonly activeSectionStorageKey = 'activeSection';

  private isBrowser(): boolean {
    return typeof window !== 'undefined';
  }
  activeSection: DashboardSection = 'dashboard';

  myRequests: Booking[] = [];
  myProductBookings: Booking[] = [];
  pendingRequestsCount = 0;
  bookingActionLoadingIds = new Set<number>();

  toastMessage: string | null = null;
  toastType: 'success' | 'error' | 'info' = 'info';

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
    if (this.isBrowser()) {
      const saved = localStorage.getItem(this.activeSectionStorageKey) as DashboardSection | null;
      if (saved) this.activeSection = saved;
    }

    this.loadCurrentUser();
    this.loadWishlist();
  }

  loadCurrentUser(): void {
    this.userService.getCurrentUser().subscribe({
      next: (user) => {
        this.currentUser = user;
        this.loadNotifications();
        this.loadStats();
        this.loadMyRequests();
        this.loadMyProductBookings();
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

  setSection(section: DashboardSection): void {
    this.activeSection = section;
    if (this.isBrowser()) {
      localStorage.setItem(this.activeSectionStorageKey, section);
    }

    if (section === 'myBookings') this.loadMyRequests();
    if (section === 'bookingRequests') this.loadMyProductBookings();
  }

  loadMyRequests(): void {
    this.bookingService.getMyRequests().subscribe({
      next: (bookings) => {
        this.myRequests = bookings;
      },
      error: (error) => {
        console.error('Error loading my requests:', error);
        this.myRequests = [];
      }
    });
  }

  loadMyProductBookings(): void {
    this.bookingService.getMyProductBookings().subscribe({
      next: (bookings) => {
        this.myProductBookings = bookings;
        this.pendingRequestsCount = bookings.filter(b => b.status === 'PENDING').length;
      },
      error: (error) => {
        console.error('Error loading my product bookings:', error);
        this.myProductBookings = [];
        this.pendingRequestsCount = 0;
      }
    });
  }

  approveBooking(bookingId: number): void {
    if (this.bookingActionLoadingIds.has(bookingId)) return;
    this.bookingActionLoadingIds.add(bookingId);
    this.bookingService.approveBooking(bookingId).subscribe({
      next: () => {
        this.showToast('Booking approved', 'success');
        this.loadMyProductBookings();
      },
      error: (error) => {
        console.error('Error approving booking:', error);
        this.showToast('Could not approve booking', 'error');
      },
      complete: () => {
        this.bookingActionLoadingIds.delete(bookingId);
      }
    });
  }

  rejectBooking(bookingId: number): void {
    if (this.bookingActionLoadingIds.has(bookingId)) return;
    this.bookingActionLoadingIds.add(bookingId);
    this.bookingService.rejectBooking(bookingId).subscribe({
      next: () => {
        this.showToast('Booking rejected', 'success');
        this.loadMyProductBookings();
      },
      error: (error) => {
        console.error('Error rejecting booking:', error);
        this.showToast('Could not reject booking', 'error');
      },
      complete: () => {
        this.bookingActionLoadingIds.delete(bookingId);
      }
    });
  }

  isBookingActionLoading(bookingId: number): boolean {
    return this.bookingActionLoadingIds.has(bookingId);
  }

  private showToast(message: string, type: 'success' | 'error' | 'info' = 'info'): void {
    this.toastMessage = message;
    this.toastType = type;
    setTimeout(() => {
      this.toastMessage = null;
    }, 2400);
  }

  getStatusBadgeClass(status: Booking['status']): string {
    switch (status) {
      case 'APPROVED':
        return 'badge badge-approved';
      case 'REJECTED':
        return 'badge badge-rejected';
      default:
        return 'badge badge-pending';
    }
  }

  bookingTitle(b: Booking): string {
    if (b.productTitle) {
      return b.productBrand ? `${b.productTitle} (${b.productBrand})` : b.productTitle;
    }
    return b.productName || `Product #${b.productId}`;
  }

  bookingProductImage(b: Booking): string {
    return b.productImageUrl || b.productImage || 'https://static.codia.ai/s/image_d508a211-08a2-4305-aa2f-6f752adf173b.png';
  }

  bookingCustomerName(b: Booking): string {
    return b.customerName || `Customer ID: ${b.customerId}`;
  }

  onImageError(event: any): void {
    event.target.src = 'https://via.placeholder.com/80x100?text=No+Image';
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
         ('Item removed from wishlist');
      },
      error: (error) => {
        console.error('Error removing from wishlist:', error);
      }
    });
  }

  viewProduct(productId: number): void {
    this.router.navigate(['/products', productId], {
      queryParamsHandling: 'preserve'
    });
  }
}
