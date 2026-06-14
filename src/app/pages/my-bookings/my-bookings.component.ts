import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';

import { BookingService } from '../../services/booking.service';
import { CustomToastService } from '../../components/toast-container.component';
import { Booking } from '../../models/booking.model';

type BookingTab = 'all' | 'pending' | 'approved' | 'cancelled'| 'accepted';

@Component({
  selector: 'app-my-bookings',
  standalone: true,
  imports: [CommonModule,RouterLink],
  templateUrl: './my-bookings.component.html',
  styleUrl: './my-bookings.component.scss'
})
export class MyBookingsComponent implements OnInit {
  private isBrowser(): boolean {
    return typeof window !== 'undefined';
  }

viewProduct(productId: number): void {
  this.router.navigate(['/product', productId]);
}

  private readonly tabKey = 'myBookingsTab';

  loading = false;
  tab: BookingTab = 'all';
  bookings: Booking[] = [];
  cancelLoadingIds = new Set<number>();
  cancelReasonMap = new Map<number, string>();
  bookingCancelReasons = [
    'Change of plans',
    'Product unavailable',
    'Found a better option',
    'Need a different date',
    'Other'
  ];

  constructor(
    private bookingService: BookingService,
    private toastService: CustomToastService,
    private router: Router
  ) {}

  

  ngOnInit(): void {
    if (this.isBrowser()) {
      const saved = localStorage.getItem(this.tabKey) as BookingTab | null;
      if (saved) this.tab = saved;
    }
    this.load();
  }

  setTab(tab: BookingTab): void {
    this.tab = tab;
    if (this.isBrowser()) {
      localStorage.setItem(this.tabKey, tab);
    }
  }

  load(): void {
    this.loading = true;
    this.bookingService.getMyRequests().subscribe({
      next: (b) => {
        this.bookings = b;
        this.loading = false;
      },
      error: () => {
        this.bookings = [];
        this.loading = false;
      }
    });
  }

filtered(): Booking[] {

  if (this.tab === 'all') {
    return this.bookings;
  }

  if (this.tab === 'pending') {
    return this.bookings.filter(
      b => b.status === 'PENDING'
    );
  }

  if (this.tab === 'approved') {
  return this.bookings.filter(
    b =>
      b.status === 'APPROVED' ||
      b.status === 'DELIVERED'
  );
}

  if (this.tab === 'cancelled') {
    return this.bookings.filter(
      b =>
        b.status === 'CANCELLED' ||
        b.status === 'REJECTED' ||
        b.status === 'CANCELLED_BY_CUSTOMER' ||
        b.status === 'CANCELLED_BY_SELLER'
    );
  }

  return this.bookings;
}

  titleFor(b: Booking): string {
    if (b.productTitle) {
      return b.productBrand ? `${b.productTitle} (${b.productBrand})` : b.productTitle;
    }
    return b.productName || `Product #${b.productId}`;
  }

  badgeClass(status: Booking['status']): string {

  if (status === 'APPROVED') {
    return 'badge approved';
  }


  if (
    status === 'REJECTED' ||
    status === 'CANCELLED' ||
    status === 'CANCELLED_BY_CUSTOMER' ||
    status === 'CANCELLED_BY_SELLER'
  ) {
    return 'badge cancelled';
  }

  return 'badge pending';
}

  canCancel(booking: Booking): boolean {
    // Cannot cancel if already cancelled, rejected, delivered, or completed
    if (['CANCELLED', 'REJECTED', 'DELIVERED', 'COMPLETED', 'CANCELLED_BY_CUSTOMER', 'CANCELLED_BY_SELLER'].includes(booking.status)) {
      return false;
    }

    // Cannot cancel if booking start date has already passed
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Reset time to start of day
    const startDate = new Date(booking.startDate);
    startDate.setHours(0, 0, 0, 0);

    return startDate >= today;
  }

  updateCancelReason(bookingId: number, reason: string): void {
    this.cancelReasonMap.set(bookingId, reason);
  }

  getCancelReason(bookingId: number): string {
    return this.cancelReasonMap.get(bookingId) ?? this.bookingCancelReasons[0];
  }

  isCancelLoading(bookingId: number): boolean {
    return this.cancelLoadingIds.has(bookingId);
  }

  cancelBooking(booking: Booking): void {
    if (this.isCancelLoading(booking.id)) {
      return;
    }

    const reason = this.getCancelReason(booking.id);
    if (!reason) {
      this.toastService.warning('Please select a cancellation reason.');
      return;
    }

    this.cancelLoadingIds.add(booking.id);
    this.bookingService.cancelBooking(booking.id, reason).subscribe({
      next: () => {
        this.toastService.success('Booking cancelled successfully');
        this.load();
      },
      error: (err) => {
        this.toastService.error(err?.error?.message || 'Failed to cancel booking');
      },
      complete: () => {
        this.cancelLoadingIds.delete(booking.id);
      }
    });
  }

  isCancelled(booking: Booking): boolean {
    return ['CANCELLED', 'CANCELLED_BY_CUSTOMER', 'CANCELLED_BY_SELLER'].includes(booking.status);
  }

  getCancelledByText(booking: Booking): string {
    if (booking.cancelledBy === 'CUSTOMER') return booking.customerName || 'Customer';
    if (booking.cancelledBy === 'SELLER') return booking.sellerName || 'Seller';
    return 'Unknown';
  }

  onImageError(event: any): void {
    event.target.src = 'https://via.placeholder.com/80x100?text=No+Image';
  }

  openChatForBooking(b: Booking): void {
    if (b.status !== 'APPROVED') return;

    const params: Record<string, number> = { bookingId: b.id };
    if (b.sellerId != null) params['sellerId'] = b.sellerId;
    this.router.navigate(['/messages'], { queryParams: params });
  }
  
}


