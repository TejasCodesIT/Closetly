import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

import { BookingService } from '../../services/booking.service';
import { Booking } from '../../models/booking.model';

type BookingTab = 'active' | 'completed' | 'cancelled';

@Component({
  selector: 'app-my-bookings',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './my-bookings.component.html',
  styleUrl: './my-bookings.component.scss'
})
export class MyBookingsComponent implements OnInit {
  private readonly tabKey = 'myBookingsTab';

  loading = false;
  tab: BookingTab = 'active';
  bookings: Booking[] = [];

  constructor(
    private bookingService: BookingService,
    private router: Router
  ) {}

  ngOnInit(): void {
    const saved = localStorage.getItem(this.tabKey) as BookingTab | null;
    if (saved) this.tab = saved;
    this.load();
  }

  setTab(tab: BookingTab): void {
    this.tab = tab;
    localStorage.setItem(this.tabKey, tab);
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
    const today = new Date();
    return this.bookings.filter(b => {
      const end = new Date(b.endDate);
      const isCompleted = b.status === 'APPROVED' && end < today;
      const isCancelled = b.status === 'CANCELLED' || b.status === 'REJECTED';
      const isActive = !isCompleted && !isCancelled;

      if (this.tab === 'active') return isActive;
      if (this.tab === 'completed') return isCompleted;
      return isCancelled;
    });
  }

  titleFor(b: Booking): string {
    if (b.productTitle) {
      return b.productBrand ? `${b.productTitle} (${b.productBrand})` : b.productTitle;
    }
    return b.productName || `Product #${b.productId}`;
  }

  badgeClass(status: Booking['status']): string {
    if (status === 'APPROVED') return 'badge approved';
    if (status === 'REJECTED' || status === 'CANCELLED') return 'badge rejected';
    return 'badge pending';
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

