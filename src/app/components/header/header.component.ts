import { Component, ElementRef, HostListener, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, Router, NavigationEnd } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { LayoutService } from '../../services/layout.service';
import { LocationService } from '../../services/location.service';
import { LocationModel } from '../../models/location.model';
import { User } from '../../models/auth.model';
import { filter } from 'rxjs/operators';
import { ActivatedRoute } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged, Subscription } from 'rxjs';
import { SearchStateService } from '../../services/search-state.service';
import { UserService } from '../../services/user.service';


@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss'],
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, RouterLinkActive]
})
export class HeaderComponent implements OnDestroy {
  isAuthenticated = false;
  currentUser: User | null = null;
  isAdmin = false;
  showMenu = false;
  currentRoute = '';
  isMobileNavOpen = false;   // for TOP NAV
isSidebarOpen = true;      // for SIDEBAR
isScrolled = false;

  // Profile image with cache-busting timestamp
  profileImageUrl: string = 'https://static.codia.ai/s/image_488a2251-0411-48dc-be39-48f8df575557.png';


  // Responsive UI state
  isSearchOpen = false;
  searchControl = new FormControl<string>('', { nonNullable: true });
  showSearchDropdown = false;
  recentSearches: string[] = [];

  // Location state
  selectedLocation: LocationModel | null = null;
  locationModalOpen = false;
  locationSearchControl = new FormControl<string>('', { nonNullable: true });
  locationError = '';
  locationHistory: LocationModel[] = [];

  private readonly subs = new Subscription();

  constructor(
    private authService: AuthService,
    private layout: LayoutService,
    private locationService: LocationService,
    private router: Router,
    private route: ActivatedRoute,
    private searchState: SearchStateService,
    private eRef: ElementRef,
    private userService: UserService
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

    // Location updates
    this.subs.add(
      this.locationService.location$.subscribe(location => {
        this.selectedLocation = location;
        this.locationError = '';
        if (location) {
          this.saveLocationHistory(location);
        }
      })
    );

    // History list
    this.subs.add(
      this.searchState.history$.subscribe(h => {
        this.recentSearches = h;
      })
    );

    this.loadLocationHistory();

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
      console.log('USER DATA:', user);
      this.isAdmin = user?.roles?.some(role =>
  role.name?.toUpperCase().includes('ADMIN')
) || false;
      // Update profile image URL with cache-busting timestamp
      this.updateProfileImageUrl();
    });

    // Subscribe to user service for reactive updates
    this.subs.add(
      this.userService.user$.subscribe(user => {
        this.currentUser = user;
        // Update profile image URL with cache-busting timestamp
        this.updateProfileImageUrl();
      })
    );

    // this.subs.add(
    //   this.layout.sidebarOpen$.subscribe(open => {
    //     this.isMobileNavOpen = open;
    //   })
    // );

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

  private updateProfileImageUrl(): void {
    if (this.currentUser?.profileImageUrl) {
      this.profileImageUrl = this.currentUser.profileImageUrl + '?t=' + Date.now();
    } else {
      this.profileImageUrl = 'https://static.codia.ai/s/image_488a2251-0411-48dc-be39-48f8df575557.png';
    }
  }

  toggleMenu(): void {
    this.showMenu = !this.showMenu;
  }

  toggleMobileNav(): void {
  this.isMobileNavOpen = !this.isMobileNavOpen;
}
toggleSidebar(): void {
  this.layout.toggleSidebar();
}

  isAuthPage(): boolean {
    return [
      '/login',
      '/register',
      '/register-success',
      '/email-verification',
      '/forgot-password',
      '/reset-password'
    ].some(path => this.currentRoute.startsWith(path));
  }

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

  toggleLocationModal(): void {
    this.locationModalOpen = !this.locationModalOpen;
    this.locationError = '';
  }

  useCurrentLocation(): void {
    this.locationService.getCurrentLocationFromBrowser()
      .then(location => {
        this.locationService.setLocation(location);
        this.locationError = '';
        this.locationModalOpen = false;
      })
      .catch(error => {
        this.locationError = error?.message || 'Unable to use current location';
      });
  }

  searchLocation(): void {
    const query = this.locationSearchControl.value?.trim();
    if (!query) {
      this.locationError = 'Please enter a city name';
      return;
    }
    this.locationService.searchCity(query).subscribe({
      next: location => {
        this.locationService.setLocation(location);
        this.locationError = '';
        this.locationModalOpen = false;
        this.locationSearchControl.setValue('');
        this.saveLocationHistory(location);
      },
      error: err => {
        this.locationError = err?.message || 'City search failed';
      }
    });
  }

  selectRecentLocation(location: LocationModel): void {
    this.locationService.setLocation(location);
    this.locationModalOpen = false;
  }

  clearLocation(): void {
    this.locationService.clearLocation();
    this.selectedLocation = null;
    this.locationModalOpen = false;
  }

  private loadLocationHistory(): void {
    try {
      const raw = localStorage.getItem('closetly_location_history_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          this.locationHistory = parsed;
        }
      }
    } catch {
      this.locationHistory = [];
    }
  }

  private saveLocationHistory(location: LocationModel): void {
    const existing = this.locationHistory.filter(l => l.city.toLowerCase() !== location.city.toLowerCase());
    this.locationHistory = [location, ...existing].slice(0, 5);
    try {
      localStorage.setItem('closetly_location_history_v1', JSON.stringify(this.locationHistory));
    } catch {
      // ignore
    }
  }

  closeMobileNav(): void {
    this.layout.closeSidebar();
    this.isMobileNavOpen = false;
  }

  logout(): void {
    this.showMenu = false;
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

  // ✅ CLICK OUTSIDE HANDLER
  @HostListener('document:click', ['$event'])
  clickOutside(event: Event) {
    if (!this.eRef.nativeElement.contains(event.target)) {
      this.showMenu = false;
       this.isSearchOpen = false;
    }
    
  
}

@HostListener('window:scroll', [])
onWindowScroll(): void {
  this.isScrolled = window.scrollY > 10;
}

}
