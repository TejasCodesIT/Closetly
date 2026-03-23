import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

import { BookingService } from '../../services/booking.service';
import { ChatService } from '../../services/chat.service';
import { AuthService } from '../../services/auth.service';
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
  private actionLoadingIds = new Set<number>();

  constructor(
    private bookingService: BookingService,
    private chatService: ChatService,
    private authService: AuthService,
    private router: Router
  ) {}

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
    if (b.productTitle) {
      return b.productBrand ? `${b.productTitle} (${b.productBrand})` : b.productTitle;
    }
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

  openChatForBooking(b: Booking): void {
  if (this.actionLoadingIds.has(b.id)) return;
  this.actionLoadingIds.add(b.id);

  this.authService.getCurrentUser().subscribe(user => {
    if (!user) {
      this.actionLoadingIds.delete(b.id);
      return;
    }

    const buyerId = b.customerId; // always the customer
    const productId = b.productId;

    // Step 1: Fetch existing chat rooms
    this.chatService.getMyRooms().subscribe({
      next: (rooms) => {
        const existing = (rooms ?? []).find(
          r => r.productId === productId && r.buyerId === buyerId
        );

        if (existing?.id != null) {
          // Room already exists → navigate
          this.router.navigate(['/messages'], { queryParams: { roomId: existing.id } });
          this.actionLoadingIds.delete(b.id);
          return;
        }

        // Step 2: Create chat room if none exists
        this.chatService.createOrGetChatRoom({
          productId,
          bookingId: b.id,
          orderId: null as any, // rental flow
          buyerId,
          // sellerId is derived server-side from productId
        }).subscribe({
          next: (room) => {
            this.router.navigate(['/messages'], { queryParams: { roomId: room.id } });
          },
          error: (err) => {
            console.error('Chat creation failed:', err);
            const msg = err?.error?.message || err?.message || 'Failed to create chat room';
            window.alert(msg);
          },
          complete: () => this.actionLoadingIds.delete(b.id)
        });
      },
      error: (err) => {
        console.error('Failed to load existing chat rooms:', err);
        const msg = err?.error?.message || err?.message || 'Failed to load existing chat rooms';
        window.alert(msg);
        this.actionLoadingIds.delete(b.id);
      }
    });
  });
}

  isActionLoading(id: number): boolean {
    return this.actionLoadingIds.has(id);
  }

  onImageError(event: any): void {
    event.target.src = 'https://via.placeholder.com/80x100?text=No+Image';
  }
}

