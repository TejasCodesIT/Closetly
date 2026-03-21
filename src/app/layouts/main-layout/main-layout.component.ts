import { Component, OnInit, AfterViewInit, ElementRef, ViewChild, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from '../../components/header/header.component';
import { SidebarComponent } from '../../components/sidebar/sidebar.component';
import { FooterComponent } from '../../components/footer/footer.component';
import { LayoutService } from '../../services/layout.service';
import { BookingService } from '../../services/booking.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, HeaderComponent, SidebarComponent, FooterComponent],
  templateUrl: './main-layout.component.html',
  styleUrl: './main-layout.component.scss'
})
export class MainLayoutComponent implements OnInit, AfterViewInit, OnDestroy {
  pendingRequestsCount = 0;
  sidebarCollapsed = false;
  @ViewChild('appFooter', { read: ElementRef }) footerRef?: ElementRef<HTMLElement>;
  private resizeObserver?: ResizeObserver;

  constructor(
    public layout: LayoutService,
    private bookingService: BookingService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    if (this.authService.isAuthenticated()) {
      this.bookingService.getMyProductBookings().subscribe({
        next: (bookings) => {
          this.pendingRequestsCount = bookings.filter(b => b.status === 'PENDING').length;
        },
        error: () => {}
      });
    }

    // Subscribe to collapsed state
    this.layout.sidebarCollapsed$.subscribe(collapsed => {
      this.sidebarCollapsed = collapsed;
    });
  }

  private updateFooterHeight = (): void => {
    const h = this.footerRef?.nativeElement.getBoundingClientRect().height || 0;
    document.documentElement.style.setProperty('--footer-height', `${h}px`);
  };

  ngAfterViewInit(): void {
    if (!this.footerRef) return;
    this.updateFooterHeight();
    this.resizeObserver = new ResizeObserver(this.updateFooterHeight);
    this.resizeObserver.observe(this.footerRef.nativeElement);
    window.addEventListener('resize', this.updateFooterHeight);
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
    if (this.footerRef) {
      window.removeEventListener('resize', this.updateFooterHeight);
    }
  }
}
