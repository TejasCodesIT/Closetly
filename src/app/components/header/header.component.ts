import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, Router, NavigationEnd } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { User } from '../../models/auth.model';
import { filter } from 'rxjs/operators';
import { ActivatedRoute } from '@angular/router';


@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss'],
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive]
})
export class HeaderComponent {
  isAuthenticated = false;
  currentUser: User | null = null;
  isAdmin = false;
  showMenu = false;
  currentRoute = '';

  // Responsive UI state
  isSearchOpen = false;
  isMobileNavOpen = false;
  searchQuery = '';

  constructor(
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  )  {
    

    this.route.queryParams.subscribe(params => {
  if (params['q']) {
    this.searchQuery = params['q'];
    this.isSearchOpen = true; // keep search bar open
  } else {
    this.searchQuery = '';
  }
});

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

  toggleSearch(): void {
    this.isSearchOpen = !this.isSearchOpen;

    if (this.isSearchOpen) {
      // Close mobile nav when search opens to prevent overlap.
      this.isMobileNavOpen = false;
    } else {
      this.searchQuery = '';
    }
  }

  closeSearch(): void {
  this.isSearchOpen = false;
  this.searchQuery = '';

  if (this.router.url.includes('/products')) {
    this.router.navigate(['/products']);
  }
}

 submitSearch(): void {
  const query = this.searchQuery?.trim();

  if (!query) {
    return;
  }

  this.router.navigate(['/products'], { queryParams: { q: query } });

  // keep search open so text remains visible
  this.isSearchOpen = true;
}

  toggleMobileNav(): void {
    this.isMobileNavOpen = !this.isMobileNavOpen;

    if (this.isMobileNavOpen) {
      // Close search when the navigation drawer is open.
      this.isSearchOpen = false;
    }
  }

  closeMobileNav(): void {
    this.isMobileNavOpen = false;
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
    this.router.navigate(['/wishlist']);
  }

  handleBag(): void {
    if (!this.isAuthenticated) {
      this.router.navigate(['/login']);
      return;
    }
    this.router.navigate(['/cart']);
  }
}
