import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';

import { BookingService } from '../../services/booking.service';
import { ChatService } from '../../services/chat.service';
import { CustomToastService } from '../../components/toast-container.component';
import { Booking } from '../../models/booking.model';
import { Router } from '@angular/router';

type RequestTab = 'all'|'pending' | 'approved'  | 'cancelled';

@Component({
  selector: 'app-booking-requests',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './booking-requests.component.html',
  styleUrl: './booking-requests.component.scss'
})
export class BookingRequestsComponent implements OnInit {
  private readonly tabKey = 'bookingRequestsTab';

  loading = false;

  private isBrowser(): boolean {
    return typeof window !== 'undefined';
  }
  tab: RequestTab = 'all';
  bookings: Booking[] = [];
  actionLoadingIds = new Set<number>();

  constructor(
    private bookingService: BookingService,
    private toastService: CustomToastService,
    private chatService: ChatService,
    private router: Router
  ) {}

  ngOnInit(): void {
    if (this.isBrowser()) {
      const saved = localStorage.getItem(this.tabKey) as RequestTab | null;
      if (saved) this.tab = saved;
    }
    this.load();
  }

  setTab(tab: RequestTab): void {
    this.tab = tab;
    if (this.isBrowser()) {
      localStorage.setItem(this.tabKey, tab);
    }
  }

  cancelLoadingIds = new Set<number>();
  cancelReasonMap = new Map<number, string>();
  bookingCancelReasons = [
    'Customer requested cancellation',
    'Product unavailable',
    'Scheduling conflict',
    'Pricing error',
    'Other'
  ];

  load(): void {
    this.loading = true;
    this.bookingService.getMyProductBookings().subscribe({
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

  getCancelReason(bookingId: number): string {
    return this.cancelReasonMap.get(bookingId) ?? this.bookingCancelReasons[0];
  }

  updateCancelReason(bookingId: number, reason: string): void {
    this.cancelReasonMap.set(bookingId, reason);
  }

  isCancelLoading(id: number): boolean {
    return this.actionLoadingIds.has(id) || this.cancelLoadingIds.has(id);
  }

  cancelBooking(id: number): void {
    if (this.cancelLoadingIds.has(id)) return;

    const reason = this.getCancelReason(id);
    if (!reason) {
      this.toastService.warning('Please select a cancellation reason.');
      return;
    }

    this.cancelLoadingIds.add(id);
    this.bookingService.cancelBooking(id, reason).subscribe({
      next: () => this.load(),
      error: (err) => {
        console.error('Failed to cancel booking request', err);
        this.toastService.error(err?.error?.message || 'Failed to cancel booking');
      },
      complete: () => this.cancelLoadingIds.delete(id)
    });
  }

  filtered(): Booking[] {
    return this.bookings.filter(b => {
            if (this.tab === 'all') {
    return this.bookings;
  }
      if (this.tab === 'pending') return b.status === 'PENDING';
      if (this.tab === 'approved') return b.status === 'APPROVED';
      if (this.tab === 'cancelled') return b.status === 'CANCELLED_BY_CUSTOMER' ||
                                         b.status === 'CANCELLED_BY_SELLER' ||
                                         b.status === 'CANCELLED'|| b.status === 'REJECTED';
      return false;
    });
  }

  approve(id: number): void {
    if (this.actionLoadingIds.has(id)) return;
    this.actionLoadingIds.add(id);
    this.bookingService.approveBooking(id).subscribe({
      next: () => this.load(),
      error: () => {},
      complete: () => this.actionLoadingIds.delete(id)
    });
  }

  reject(id: number): void {
    if (this.actionLoadingIds.has(id)) return;
    this.actionLoadingIds.add(id);
    this.bookingService.rejectBooking(id).subscribe({
      next: () => this.load(),
      error: () => {},
      complete: () => this.actionLoadingIds.delete(id)
    });
  }

  isActionLoading(id: number): boolean {
    return this.actionLoadingIds.has(id);
  }

  titleFor(b: Booking): string {
    if (b.productTitle) {
      return b.productBrand ? `${b.productTitle} (${b.productBrand})` : b.productTitle;
    }
    return b.productName || `Product #${b.productId}`;
  }

  customerFor(b: Booking): string {
    return b.customerName || `Customer #${b.customerId}`;
  }

  isCancelled(b: Booking): boolean {
    return ['CANCELLED', 'CANCELLED_BY_CUSTOMER', 'CANCELLED_BY_SELLER'].includes(b.status);
  }

  getCancelledByText(b: Booking): string {
    if (b.cancelledBy === 'CUSTOMER') return 'Customer';
    if (b.cancelledBy === 'SELLER') return 'Seller';
    // Fallback based on status
    if (b.status === 'CANCELLED_BY_CUSTOMER') return 'Customer';
    if (b.status === 'CANCELLED_BY_SELLER') return 'Seller';
    return 'Unknown';
  }

  badgeClass(status: Booking['status']): string {
    if (status === 'APPROVED') return 'badge approved';
    if (status === 'REJECTED' || status === 'CANCELLED') return 'badge rejected';
    return 'badge pending';
  }

  openChatForBooking(b: Booking): void {
    if (b.status !== 'APPROVED') return;
    if (this.actionLoadingIds.has(b.id)) return;

    this.actionLoadingIds.add(b.id);

    const buyerId = b.customerId;

    this.chatService.getMyRooms().subscribe({
      next: (rooms) => {
        const existing = (rooms ?? []).find(
          r => r.productId === b.productId && r.buyerId === buyerId
        );

        if (existing?.id != null) {
          this.router.navigate(['/messages'], { queryParams: { roomId: existing.id } });
          this.actionLoadingIds.delete(b.id);
          return;
        }

        this.chatService
          .createOrGetChatRoom({ productId: b.productId, bookingId: b.id })
          .subscribe({
            next: (room) => {
              this.router.navigate(['/messages'], { queryParams: { roomId: room.id } });
            },
            error: (err) => {
              console.error('Failed to open chat:', err);
              this.actionLoadingIds.delete(b.id);
            },
            complete: () => {
              this.actionLoadingIds.delete(b.id);
            }
          });
      },
      error: (err) => {
        console.error('Failed to load existing chat rooms:', err);
        this.actionLoadingIds.delete(b.id);
      }
    });
  }
}

