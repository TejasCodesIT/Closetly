import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';

import { BookingService } from '../../services/booking.service';
import { CustomToastService } from '../../components/toast-container.component';
import { Booking } from '../../models/booking.model';

type DashboardTab = 'requests' | 'productBookings';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit {
  activeTab: DashboardTab = 'requests';

  myRequests: Booking[] = [];
  myProductBookings: Booking[] = [];

  loadingRequests = false;
  loadingProductBookings = false;

  constructor(
    private bookingService: BookingService,
    private toastService: CustomToastService
  ) {}

  ngOnInit(): void {
    this.loadMyRequests();
  }

  setTab(tab: DashboardTab): void {
    this.activeTab = tab;
    if (tab === 'requests') this.loadMyRequests();
    if (tab === 'productBookings') this.loadMyProductBookings();
  }

  loadMyRequests(): void {
    this.loadingRequests = true;
    this.bookingService.getMyRequests().subscribe({
      next: (data) => {
        this.myRequests = data;
        this.loadingRequests = false;
      },
      error: (err) => {
        console.error('Error loading my requests:', err);
        this.myRequests = [];
        this.loadingRequests = false;
      }
    });
  }

  loadMyProductBookings(): void {
    this.loadingProductBookings = true;
    this.bookingService.getMyProductBookings().subscribe({
      next: (data) => {
        this.myProductBookings = data;
        this.loadingProductBookings = false;
      },
      error: (err) => {
        console.error('Error loading my product bookings:', err);
        this.myProductBookings = [];
        this.loadingProductBookings = false;
      }
    });
  }

  badgeClass(status: Booking['status']): string {
    switch (status) {
      case 'APPROVED':
        return 'badge approved';
      case 'REJECTED':
        return 'badge rejected';
      default:
        return 'badge pending';
    }
  }

  approve(bookingId: number): void {
    this.bookingService.approveBooking(bookingId).subscribe({
      next: (updated) => {
        this.myProductBookings = this.myProductBookings.map(b => (b.id === updated.id ? updated : b));
      },
      error: (err) => {
        console.error('Error approving booking:', err);
        this.toastService.error('Could not approve booking. Please try again.');
      }
    });
  }

  reject(bookingId: number): void {
    this.bookingService.rejectBooking(bookingId).subscribe({
      next: (updated) => {
        this.myProductBookings = this.myProductBookings.map(b => (b.id === updated.id ? updated : b));
      },
      error: (err) => {
        console.error('Error rejecting booking:', err);
        this.toastService.error('Could not reject booking. Please try again.');
      }
    });
  }

  productTitle(b: Booking): string {
    return b.productName || `Product #${b.productId}`;
  }

  productImg(b: Booking): string {
    return b.productImage || 'https://via.placeholder.com/80x100';
  }

  customerLabel(b: Booking): string {
    return b.customerName || `Customer #${b.customerId}`;
  }
}

