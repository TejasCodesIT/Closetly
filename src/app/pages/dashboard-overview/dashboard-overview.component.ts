import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

import { BookingService } from '../../services/booking.service';
import { Booking } from '../../models/booking.model';

@Component({
  selector: 'app-dashboard-overview',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard-overview.component.html',
  styleUrl: './dashboard-overview.component.scss'
})
export class DashboardOverviewComponent implements OnInit {
  loading = true;

  totalMade = 0;
  totalReceived = 0;
  pendingReceived = 0;

  recent: Array<{ label: string; booking: Booking }> = [];

  constructor(private bookingService: BookingService) {}

  ngOnInit(): void {
    this.loading = true;

    this.bookingService.getMyRequests().subscribe({
      next: (made) => {
        this.totalMade = made.length;
        this.refreshRecent('You requested', made);
        this.loading = false;
      },
      error: () => {
        this.totalMade = 0;
        this.loading = false;
      }
    });

    this.bookingService.getMyProductBookings().subscribe({
      next: (received) => {
        this.totalReceived = received.length;
        this.pendingReceived = received.filter(b => b.status === 'PENDING').length;
        this.refreshRecent('Requested your item', received);
      },
      error: () => {
        this.totalReceived = 0;
        this.pendingReceived = 0;
      }
    });
  }

  private refreshRecent(label: string, bookings: Booking[]): void {
    const items = bookings
      .slice()
      .sort((a, b) => {
        const at = new Date(a.updatedAt || a.createdAt || 0).getTime() || a.id;
        const bt = new Date(b.updatedAt || b.createdAt || 0).getTime() || b.id;
        return bt - at;
      })
      .slice(0, 5)
      .map(b => ({ label, booking: b }));

    const merged = [...this.recent, ...items]
      .sort((a, b) => {
        const at = new Date(a.booking.updatedAt || a.booking.createdAt || 0).getTime() || a.booking.id;
        const bt = new Date(b.booking.updatedAt || b.booking.createdAt || 0).getTime() || b.booking.id;
        return bt - at;
      })
      .slice(0, 5);

    this.recent = merged;
  }

  titleFor(b: Booking): string {
    if (b.productTitle) {
      return b.productBrand ? `${b.productTitle} (${b.productBrand})` : b.productTitle;
    }
    return b.productName || `Product #${b.productId}`;
  }

  badgeClass(status: Booking['status']): string {
    if (status === 'APPROVED') return 'badge approved';
    if (status === 'REJECTED') return 'badge rejected';
    if (status === 'CANCELLED') return 'badge rejected';
    return 'badge pending';
  }

  onImageError(event: any): void {
    event.target.src = 'https://via.placeholder.com/80x100?text=No+Image';
  }

  getStatusClass(status: string): string {
  if (status.includes('CANCELLED_BY_SELLER')|| status.includes('CANCELLED_BY_CUSTOMER')) return 'rejected';
  return status.toLowerCase();
}
}

