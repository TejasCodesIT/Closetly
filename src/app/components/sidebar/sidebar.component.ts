import { Component, ElementRef, Input, Output, EventEmitter, OnInit, OnDestroy, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { LayoutService } from '../../services/layout.service';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss',
  host: {
    '[class.pinned]': 'isPinned',
    '[class.open]': 'isSidebarOpen',
    '[class.collapsed]': 'isCollapsed'
  }
})
export class SidebarComponent implements OnInit, OnDestroy {
  @Input() pendingBookingRequests: number = 0;
  @Output() close = new EventEmitter<void>();

  private isBrowser(): boolean {
    return typeof window !== 'undefined';
  }

  // Sidebar state
  isPinned = true;          // Sidebar stays open permanently
  isSidebarOpen = false;    // Sidebar visible only when toggled
  isCollapsed = false;      // Mini sidebar (icons only)
  isAdmin = false;
  currentUser: any = null;
  private destroy$ = new Subject<void>();

  // Constants
  private readonly STORAGE_KEY = 'closetly_sidebar_pinned';
  private readonly BREAKPOINT = 768; // Mobile breakpoint

  constructor(
    public authService: AuthService,
    private router: Router,
    private layout: LayoutService,
    private elementRef: ElementRef
  ) {
    // Initialize sidebar state from localStorage and screen size
    this.initializeSidebarState();
  }

  /**
   * Initialize sidebar state from localStorage and window size
   */
  private initializeSidebarState(): void {
    // Load pin state from localStorage
    if (this.isBrowser()) {
      const savedPinState = localStorage.getItem(this.STORAGE_KEY);
      this.isPinned = savedPinState !== 'false';
    }
    this.layout.setPinned(this.isPinned);

    // Do not auto-open sidebar on refresh.
    // Sidebar should open only when the user clicks the toggle.
    this.isSidebarOpen = false;
  }

  ngOnInit(): void {
    // Subscribe to layout service for sidebar state
    this.layout.sidebarCollapsed$.pipe(takeUntil(this.destroy$)).subscribe(collapsed => {
      this.isCollapsed = collapsed;
    });

    this.layout.isPinned$.pipe(takeUntil(this.destroy$)).subscribe(pinned => {
      this.isPinned = pinned;
    });

    this.layout.sidebarOpen$.pipe(takeUntil(this.destroy$)).subscribe(open => {
      this.isSidebarOpen = open;
    });

    // Subscribe to current user to check admin role
    this.authService.currentUser$.pipe(takeUntil(this.destroy$)).subscribe(user => {
      this.currentUser = user;
      // Check for both 'ADMIN' and 'ROLE_ADMIN' formats
      this.isAdmin = user?.roles?.some(role => role.name === 'ADMIN') || false;
    });
  }

  /**
   * Handle window resize for responsive behavior
   */
  @HostListener('window:resize', ['$event'])
  onWindowResize(event: any): void {
    if (!this.isBrowser()) {
      return;
    }
    const isMobile = window.innerWidth < this.BREAKPOINT;
    if (isMobile && this.isPinned) {
      // Don't auto-close on mobile if pinned
      return;
    }
  }

  @HostListener('document:click', ['$event'])
  handleOutsideClick(event: MouseEvent): void {
    if (this.isPinned) {
      return;
    }

    if (!this.elementRef.nativeElement.contains(event.target as Node)) {
      this.closeSidebar();
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Toggle pin/unpin state
   * Pinned: sidebar stays visible
   * Unpinned: sidebar hides when not interacting
   */
  togglePin(): void {
    this.isPinned = !this.isPinned;
    this.layout.setPinned(this.isPinned);
    if (this.isBrowser()) {
      localStorage.setItem(this.STORAGE_KEY, this.isPinned.toString());
    }
  }

  /**
   * Close/toggle sidebar visibility
   * On mobile: closes completely
   * On desktop when unpinned: minimizes
   */
  closeSidebar(): void {
    const isMobile = this.isBrowser() ? window.innerWidth < this.BREAKPOINT : false;

    if (isMobile) {
      // Mobile: close completely
      this.isSidebarOpen = false;
      this.layout.closeSidebar();
    } else if (!this.isPinned) {
      // Desktop unpinned: close
      this.isSidebarOpen = false;
      this.layout.closeSidebar();
    }
    // Desktop pinned: do nothing (sidebar stays open)
  }

  /**
   * Open sidebar (called from header menu button)
   */
  openSidebar(): void {
    this.isSidebarOpen = true;
    this.layout.openSidebar();
  }

  /**
   * Close overlay and sidebar (mobile)
   */
  onOverlayClick(): void {
    this.closeSidebar();
  }

  /**
   * Handle navigation link clicks
   * Only keep sidebar open when pinned on desktop
   * Close on mobile OR when unpinned
   */
  onLinkClick(): void {
    const isMobile = this.isBrowser() ? window.innerWidth < this.BREAKPOINT : false;
    // Close if mobile OR unpinned (only stay open if desktop + pinned)
    if (isMobile || !this.isPinned) {
      this.closeSidebar();
    }
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
    // Close sidebar based on state
    this.closeSidebar();
  }

  go(path: string): void {
    this.router.navigate([path]);
    // Close sidebar on mobile/unpinned only
    this.closeSidebar();
  }
}