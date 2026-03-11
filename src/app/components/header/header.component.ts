import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router, NavigationEnd } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { User } from '../../models/auth.model';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss'],
  standalone: true,
  imports: [CommonModule, RouterLink]
})
export class HeaderComponent {
  isAuthenticated = false;
  currentUser: User | null = null;
  isAdmin = false;
  showMenu = false;
  currentRoute = '';

  constructor(
    private authService: AuthService,
    private router: Router
  ) {
    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      this.isAuthenticated = !!user;
      this.isAdmin = user ? user.roles?.includes('ADMIN') || false : false;
    });

    // Track current route for active link highlighting
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: NavigationEnd) => {
      this.currentRoute = event.url;
    });

    // Set initial route
    this.currentRoute = this.router.url;
  }

  toggleMenu(): void {
    this.showMenu = !this.showMenu;
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
    this.showMenu = false;
  }

  isActiveRoute(route: string): boolean {
    return this.currentRoute === route;
  }

  handleWishlist(): void {
    if (!this.isAuthenticated) {
      this.router.navigate(['/login']);
      return;
    }
    // TODO: Navigate to wishlist page
    alert('Wishlist functionality to be implemented');
  }

  handleBag(): void {
    if (!this.isAuthenticated) {
      this.router.navigate(['/login']);
      return;
    }
    // TODO: Navigate to bag/cart page
    alert('Bag functionality to be implemented');
  }
}
