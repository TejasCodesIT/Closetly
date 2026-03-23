import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';

import { BookingService } from '../../services/booking.service';
import { ChatService } from '../../services/chat.service';
import { Booking } from '../../models/booking.model';
import { Router } from '@angular/router';

type RequestTab = 'pending' | 'approved' | 'rejected';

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
  tab: RequestTab = 'pending';
  bookings: Booking[] = [];
  actionLoadingIds = new Set<number>();

  constructor(
    private bookingService: BookingService,
    private chatService: ChatService,
    private router: Router
  ) {}

  ngOnInit(): void {
    const saved = localStorage.getItem(this.tabKey) as RequestTab | null;
    if (saved) this.tab = saved;
    this.load();
  }

  setTab(tab: RequestTab): void {
    this.tab = tab;
    localStorage.setItem(this.tabKey, tab);
  }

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

  filtered(): Booking[] {
    return this.bookings.filter(b => {
      if (this.tab === 'pending') return b.status === 'PENDING';
      if (this.tab === 'approved') return b.status === 'APPROVED';
      return b.status === 'REJECTED' || b.status === 'CANCELLED';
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

