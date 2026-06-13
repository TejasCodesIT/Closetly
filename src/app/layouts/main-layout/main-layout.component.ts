import { Component, OnInit, AfterViewInit, ElementRef, ViewChild, OnDestroy, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { Subscription } from 'rxjs';
import { HeaderComponent } from '../../components/header/header.component';
import { SidebarComponent } from '../../components/sidebar/sidebar.component';
import { LayoutService } from '../../services/layout.service';
import { BookingService } from '../../services/booking.service';
import { AuthService } from '../../services/auth.service';
import { FooterComponent } from "../../components/footer/footer.component";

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
  private subscriptions = new Subscription();

  private isBrowser: boolean;
  @ViewChild('appFooter', { read: ElementRef }) footerRef?: ElementRef<HTMLElement>;
  private resizeObserver?: ResizeObserver;

  constructor(
    public layout: LayoutService,
    private bookingService: BookingService,
    private authService: AuthService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(this.platformId);
  }

  ngOnInit(): void {
    // Only fetch booking data in browser to avoid blocking SSR
    if (this.isBrowser && this.authService.isAuthenticated()) {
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

    // Keep body from scrolling while sidebar is open
    this.subscriptions.add(
      this.layout.sidebarOpen$.subscribe(open => {
        if (typeof document !== 'undefined') {
          document.body.classList.toggle('no-scroll', open);
        }
      })
    );
  }

  private updateFooterHeight = (): void => {
    const h = this.footerRef?.nativeElement.getBoundingClientRect().height || 0;
    if (typeof document !== 'undefined') {
      document.documentElement.style.setProperty('--footer-height', `${h}px`);
    }
  };

  ngAfterViewInit(): void {
    if (!this.footerRef) return;
    this.updateFooterHeight();

    // Only observe resize changes in browser
    if (this.isBrowser) {
      this.resizeObserver = new ResizeObserver(this.updateFooterHeight);
      this.resizeObserver.observe(this.footerRef.nativeElement);
      window.addEventListener('resize', this.updateFooterHeight);
    }
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
    this.resizeObserver?.disconnect();
    if (this.footerRef && this.isBrowser) {
      window.removeEventListener('resize', this.updateFooterHeight);
    }
  }
}
