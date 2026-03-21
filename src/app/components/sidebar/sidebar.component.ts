import { Component, Input, Output, EventEmitter, OnInit, OnDestroy } from '@angular/core';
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
    '[class.collapsed]': 'isCollapsed'
  }
})
export class SidebarComponent implements OnInit, OnDestroy {
  @Input() pendingBookingRequests: number = 0;
  @Output() close = new EventEmitter<void>();

  isCollapsed = false;
  isAdmin = false;
  currentUser: any = null;
  private destroy$ = new Subject<void>();

  constructor(
    public authService: AuthService,
    private router: Router,
    private layout: LayoutService
  ) {}

  ngOnInit(): void {
    this.layout.sidebarCollapsed$.pipe(takeUntil(this.destroy$)).subscribe(collapsed => {
      this.isCollapsed = collapsed;
    });

    // Subscribe to current user to check admin role
    this.authService.currentUser$.pipe(takeUntil(this.destroy$)).subscribe(user => {
      this.currentUser = user;
      // Check for both 'ADMIN' and 'ROLE_ADMIN' formats
      this.isAdmin = user?.roles?.some(role =>
        role === 'ADMIN' || role === 'ROLE_ADMIN'
      ) || false;
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
    this.close.emit();
  }

  go(path: string): void {
    this.router.navigate([path]);
    this.close.emit();
  }

  onLinkClick(): void {
    this.close.emit();
  }
}