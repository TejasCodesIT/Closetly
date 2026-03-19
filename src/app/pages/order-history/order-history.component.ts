import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

import { BookingService } from '../../services/booking.service';
import { Booking } from '../../models/booking.model';

@Component({
  selector: 'app-order-history',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './order-history.component.html',
  styleUrl: './order-history.component.scss'
})
export class OrderHistoryComponent implements OnInit {
  loading = false;
  bookings: Booking[] = [];

  constructor(private bookingService: BookingService, private router: Router) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.bookingService.getMyRequests().subscribe({
      next: (b) => {
        const today = new Date();
        this.bookings = b
          .filter(x => x.status === 'APPROVED' && new Date(x.endDate) < today)
          .sort((a, b2) => (b2.id - a.id));
        this.loading = false;
      },
      error: () => {
        this.bookings = [];
        this.loading = false;
      }
    });
  }

  titleFor(b: Booking): string {
    return b.productName || `Product #${b.productId}`;
  }

  durationDays(b: Booking): number {
    const start = new Date(b.startDate).getTime();
    const end = new Date(b.endDate).getTime();
    const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
    return Math.max(1, days);
  }

  rebook(b: Booking): void {
    this.router.navigate(['/products', b.productId]);
  }
}

