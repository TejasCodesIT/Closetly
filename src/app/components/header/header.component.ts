import { Component, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, Router, NavigationEnd } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { LayoutService } from '../../services/layout.service';
import { User } from '../../models/auth.model';
import { filter } from 'rxjs/operators';
import { ActivatedRoute } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged, Subscription } from 'rxjs';
import { SearchStateService } from '../../services/search-state.service';


@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss'],
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, ReactiveFormsModule]
})
export class HeaderComponent implements OnDestroy {
  isAuthenticated = false;
  currentUser: User | null = null;
  isAdmin = false;
  showMenu = false;
  currentRoute = '';
  isMobileNavOpen = false;   // for TOP NAV
isSidebarOpen = true;      // for SIDEBAR

  // Responsive UI state
  isSearchOpen = false;
  searchControl = new FormControl<string>('', { nonNullable: true });
  showSearchDropdown = false;
  recentSearches: string[] = [];

  private readonly subs = new Subscription();

  constructor(
    private authService: AuthService,
    private layout: LayoutService,
    private router: Router,
    private route: ActivatedRoute,
    private searchState: SearchStateService
  )  {
    

    // Initial query (persisted)
    this.searchControl.setValue(this.searchState.currentQuery, { emitEvent: false });

    // Keep in sync with URL query param if present (deep links)
    this.subs.add(
      this.route.queryParams.subscribe(params => {
        const q = (params['q'] ?? '').toString();
        if (q && q !== this.searchState.currentQuery) {
          this.searchState.setQuery(q);
          this.searchControl.setValue(q, { emitEvent: false });
          this.isSearchOpen = true;
        }
      })
    );

    // History list
    this.subs.add(
      this.searchState.history$.subscribe(h => {
        this.recentSearches = h;
      })
    );

    // Debounced input updates (300ms)
    this.subs.add(
      this.searchControl.valueChanges
        .pipe(debounceTime(300), distinctUntilChanged())
        .subscribe(value => {
          this.searchState.setQuery(value);

          // Only push URL changes when already on products (no unnecessary redirect)
          if (this.router.url.startsWith('/products')) {
            const query = value.trim();
            this.router.navigate([], {
              queryParams: { q: query || null },
              queryParamsHandling: 'merge',
              replaceUrl: true
            });
          }
        })
    );

    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      this.isAuthenticated = !!user;
      // Check for both 'ADMIN' and 'ROLE_ADMIN' formats
      this.isAdmin = user?.roles?.some(role =>
        role === 'ADMIN' || role === 'ROLE_ADMIN'
      ) || false;
    });

    this.subs.add(
      this.layout.sidebarOpen$.subscribe(open => {
        this.isMobileNavOpen = open;
      })
    );

    // Track current route for active link highlighting
   this.router.events.pipe(
  filter(event => event instanceof NavigationEnd)
).subscribe((event: NavigationEnd) => {
  this.currentRoute = event.url;
});

    // Set initial route
    this.currentRoute = this.router.url;
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  toggleMenu(): void {
    this.showMenu = !this.showMenu;
  }

  // toggleMobileNav(): void {
  //   this.layout.toggleSidebar();
  // }

  toggleSearch(): void {
    this.isSearchOpen = !this.isSearchOpen;

    if (this.isSearchOpen) {
      // Close mobile nav when search opens to prevent overlap.
      this.isMobileNavOpen = false;
      this.showSearchDropdown = true;
    } else {
      this.showSearchDropdown = false;
    }
  }

  closeSearch(): void {
  this.isSearchOpen = false;
  this.showSearchDropdown = false;
  this.searchState.clearAll();
}

 submitSearch(): void {
  const query = this.searchControl.value?.trim();

  if (!query) {
    return;
  }

  this.searchState.commitQueryToHistory(query);

  // If already on products, stay there and just update list via shared state
  if (this.router.url.startsWith('/products')) {
    this.isSearchOpen = true;
    return;
  }

  // Otherwise, navigate to products with query
  this.router.navigate(['/products'], { queryParams: { q: query } });

  // keep search open so text remains visible
  this.isSearchOpen = true;
}

  onSearchFocus(): void {
    this.showSearchDropdown = true;
  }

  onSearchBlur(): void {
    // Small delay so click on dropdown item registers
    window.setTimeout(() => {
      this.showSearchDropdown = false;
    }, 150);
  }

  selectRecent(query: string): void {
    this.searchControl.setValue(query);
    this.searchState.commitQueryToHistory(query);
    this.submitSearch();
  }

  clearSearch(): void {
    this.searchControl.setValue('');
    this.searchState.clearAll();
  }

  toggleMobileNav(): void {
    // On mobile, toggle sidebar open/close
    if (window.innerWidth < 1025) {
      this.layout.toggleSidebar();
      this.isMobileNavOpen = this.layout.sidebarOpen;
    } else {
      // On desktop, toggle collapsed state
      this.layout.toggleSidebarCollapse();
    }

    if (this.isMobileNavOpen) {
      this.isSearchOpen = false;
    }
  }

  closeMobileNav(): void {
    this.layout.closeSidebar();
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
