import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';

import { SidebarComponent } from '../../components/sidebar/sidebar.component';
import { BookingService } from '../../services/booking.service';

@Component({
  selector: 'app-dashboard-shell',
  standalone: true,
  imports: [CommonModule, RouterOutlet, SidebarComponent],
  templateUrl: './dashboard-shell.component.html',
  styleUrl: './dashboard-shell.component.scss'
})
export class DashboardShellComponent implements OnInit {
  pendingRequestsCount = 0;

  constructor(private bookingService: BookingService) {}

  ngOnInit(): void {
    // light-weight badge count for sidebar
    this.bookingService.getMyProductBookings().subscribe({
      next: (bookings) => {
        this.pendingRequestsCount = bookings.filter(b => b.status === 'PENDING').length;
      },
      error: () => {
        this.pendingRequestsCount = 0;
      }
    });
  }
}

