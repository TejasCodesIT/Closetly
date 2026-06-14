
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ActivatedRoute } from '@angular/router';
import { Router } from '@angular/router';
import { ProductService } from '../../services/product.service';
import { LocationService } from '../../services/location.service';
import { LocationModel } from '../../models/location.model';
import { Product } from '../../models/product.model';
import { ProductCardComponent } from '../../components/product-card/product-card.component';
import { MobileFilterPanelComponent } from '../../components/mobile-filter-panel/mobile-filter-panel.component';
import { SearchStateService } from '../../services/search-state.service';
import { Subscription } from 'rxjs';

import {
  Component,
  OnInit,
  OnDestroy,
  Inject,
  PLATFORM_ID
} from '@angular/core';

import {
  CommonModule,
  isPlatformBrowser
} from '@angular/common';

interface ProductSearchResponse {
  products: Product[];
  totalElements: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
}

@Component({
  selector: 'app-products',
  templateUrl: './products.component.html',
  styleUrls: ['./products.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    ProductCardComponent,
    MobileFilterPanelComponent
  ]
})
export class ProductsComponent implements OnInit, OnDestroy {

  products: Product[] = [];

  pageSize = 20;
  currentPage = 0;
  totalElements = 0;
  totalPages = 0;

  loading = false;
  locationError = '';
  selectedLocation: LocationModel | null = null;

  searchQuery = '';
  sortBy = 'newest';

  filterType = '';
  filterCategory = '';
  filterBrand = '';
  filterSize = '';
  filterCondition = '';
  priceMin = '';
  priceMax = '';

  isFilterPanelOpen = false;

  tempFilters = {
  sortBy: 'newest',
  filterType: '',
  filterCategory: '',
  filterBrand: '',
  filterSize: '',
  filterCondition: '',
  priceMin: '',
  priceMax: ''
};



  sortOptions = [
    { value: 'newest', label: 'Newest' },
    { value: 'distance', label: 'Nearest First' },
    { value: 'price-low', label: 'Price: Low to High' },
    { value: 'price-high', label: 'Price: High to Low' },
    { value: 'popular', label: 'Most Popular' }
  ];

  filterTypes = [
    { value: '', label: 'All Types' },
    { value: 'rent', label: 'For Rent' },
    { value: 'buy', label: 'For Sale' }
  ];

  brandOptions = [
    { value: '', label: 'All Brands' },
    { value: 'gucci', label: 'Gucci' },
    { value: 'prada', label: 'Prada' },
    { value: 'louis-vuitton', label: 'Louis Vuitton' },
    { value: 'chanel', label: 'Chanel' },
    { value: 'dior', label: 'Dior' }
  ];

  sizeOptions = [
    { value: '', label: 'All Sizes' },
    { value: 'xs', label: 'XS' },
    { value: 's', label: 'S' },
    { value: 'm', label: 'M' },
    { value: 'l', label: 'L' },
    { value: 'xl', label: 'XL' }
  ];

  conditionOptions = [
    { value: '', label: 'All Conditions' },
    { value: 'new', label: 'New' },
    { value: 'like-new', label: 'Like New' },
    { value: 'good', label: 'Good' },
    { value: 'fair', label: 'Fair' }
  ];

  categoryOptions = [
    { value: '', label: 'All Categories' },
    { value: 'bags', label: 'Bags' },
    { value: 'shoes', label: 'Shoes' },
    { value: 'accessories', label: 'Accessories' },
    { value: 'clothing', label: 'Clothing' }
  ];

  private readonly subs = new Subscription();

  constructor(
   private productService: ProductService,
  private locationService: LocationService,
  private route: ActivatedRoute,
  private router: Router,
  private searchState: SearchStateService,
  @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  ngOnInit(): void {

  // ✅ MAIN: Subscribe to URL query params as source of truth
  this.subs.add(
    this.route.queryParams.subscribe(params => {
      console.log('[ProductsComponent] URL query params changed:', params);

      // Read ALL params from URL
      this.searchQuery = (params['q'] ?? '').toString();
      this.sortBy = (params['sort'] ?? 'newest').toString();
      this.filterType = (params['type'] ?? '').toString();
      this.filterBrand = (params['brand'] ?? '').toString();
      this.filterSize = (params['itemSize'] ?? '').toString();
      this.filterCondition = (params['condition'] ?? '').toString();
      this.filterCategory = (params['category'] ?? '').toString();
      this.priceMin = (params['minPrice'] ?? '').toString();
      this.priceMax = (params['maxPrice'] ?? '').toString();
      this.currentPage = parseInt(params['page'] ?? '0', 10);
      console.log(this.filterSize, 'filter size from URL');

      // Update search state from URL
      if (this.searchQuery && this.searchQuery !== this.searchState.currentQuery) {
        this.searchState.setQuery(this.searchQuery);
      }

      this.loadProducts();
    })
  );

  // React to header search updates - update URL
  this.subs.add(
    this.searchState.query$.subscribe(q => {
      if (q === this.searchQuery) return;
      this.searchQuery = q;
      this.currentPage = 0;

      console.log('[ProductsComponent] Search query changed, updating URL:', q);
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { q: q || null, page: null },
        queryParamsHandling: 'merge',
        replaceUrl: true
      });
    })
  );

  // Clear signal resets filters + list
  this.subs.add(
    this.searchState.clear$.subscribe(() => {
      console.log('[ProductsComponent] Clearing all filters');
      this.clearFilters();
    })
  );

  // Track location updates - update URL and reload
  this.subs.add(
    this.locationService.location$.subscribe(location => {
      this.selectedLocation = location;
      this.locationError = '';
      this.currentPage = 0;

      console.log('[ProductsComponent] Location changed:', location);
      // Don't update URL here, let loadProducts handle it
      this.loadProducts();
    })
  );

  if (
  isPlatformBrowser(this.platformId) &&
  !this.selectedLocation
) {
  this.locationService
    .getCurrentLocationFromBrowser()
    .catch((err) => {
      this.locationError =
        err.message || 'Could not detect location.';
      this.loadProducts();
    });
}
}

  loadProducts(): void {
    const isBrowser = isPlatformBrowser(this.platformId);
    this.loading = true;

    // ✅ Build filters object including location
    const filters: any = {
      search: this.searchQuery || null,
      sort: this.sortBy || null,
      type: this.filterType || null,
      brand: this.filterBrand || null,
      category: this.filterCategory || null,
      size: this.filterSize || null,
      condition: this.filterCondition || null,
      priceMin: this.priceMin || null,
      priceMax: this.priceMax || null,
      // ✅ NEW: Add location params if available
      latitude: isBrowser ? this.selectedLocation?.lat ?? null : null,
longitude: isBrowser ? this.selectedLocation?.lng ?? null : null,
radius: isBrowser && this.selectedLocation ? 30 : null
    };

    console.log('[ProductsComponent] loadProducts - Filters:', filters);
    console.log('[ProductsComponent] loadProducts - Page:', this.currentPage, 'Size:', this.pageSize);

    // ✅ UNIFIED: Use searchProducts for everything (handles location + filters together)
    const request$ = this.productService.searchProducts(this.currentPage, this.pageSize, filters);

    request$.subscribe({
      next: (response: ProductSearchResponse) => {
        console.log('[ProductsComponent] API RESPONSE:', response);
        console.log('[ProductsComponent] Response has products field:', response.hasOwnProperty('products'));
        console.log('[ProductsComponent] Response products count:', response.products?.length ?? 'undefined');
        console.log('[ProductsComponent] Response totalElements:', response.totalElements);

        this.products = response.products || [];
        this.totalElements = response.totalElements || 0;
        this.totalPages = response.totalPages || 0;
        this.pageSize = response.pageSize || 20;
        this.loading = false;

        console.log('[ProductsComponent] UI products count:', this.products.length);
        console.log('[ProductsComponent] UI showing "No products found":', this.products.length === 0);
      },

        error: (error) => {
          console.error('[ProductsComponent] Error loading products:', error);
          this.products = [];
          this.loading = false;
        }

      });
  }

  onSearchChange(): void {
    console.log('[ProductsComponent] onSearchChange, search query:', this.searchQuery);
    this.currentPage = 0;
    this.updateUrlAndLoad();
  }

  onFilterChange(): void {
    console.log('[ProductsComponent] onFilterChange');
    this.currentPage = 0;
    this.updateUrlAndLoad();
  }

  openFilterPanel(): void {
    this.isFilterPanelOpen = true;
  }

  closeFilterPanel(): void {
    this.isFilterPanelOpen = false;
  }

  applyFilters(filters: any): void {
    console.log('[ProductsComponent] applyFilters:', filters);
    this.sortBy = filters.sortBy;
    this.filterType = filters.filterType;
    this.filterCategory = filters.filterCategory;
    this.filterBrand = filters.filterBrand;
    this.filterSize = filters.filterSize;
    this.filterCondition = filters.filterCondition;
    this.priceMin = filters.priceMin;
    this.priceMax = filters.priceMax;

    this.currentPage = 0;

    this.closeFilterPanel();

    this.updateUrlAndLoad();
  }

  clearFilters(): void {
    console.log('[ProductsComponent] clearFilters');
    this.sortBy = 'newest';
    this.filterType = '';
    this.filterCategory = '';
    this.filterBrand = '';
    this.filterSize = '';
    this.filterCondition = '';
    this.priceMin = '';
    this.priceMax = '';
    this.searchQuery = '';

    this.currentPage = 0;

    this.updateUrlAndLoad();
  }

  // ✅ NEW: Update URL with all current state, then load
  private updateUrlAndLoad(): void {
    const queryParams: any = {
      page: this.currentPage || null,
      q: this.searchQuery || null,
      sort: this.sortBy || null,
      type: this.filterType || null,
      category: this.filterCategory || null,
      brand: this.filterBrand || null,
      size: this.filterSize || null,
      condition: this.filterCondition || null,
      minPrice: this.priceMin || null,
      maxPrice: this.priceMax || null
    };

    console.log('[ProductsComponent] updateUrlAndLoad - new params:', queryParams);

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge',
      replaceUrl: false
    });
  }

  nextPage(): void {

    if (!this.isLastPage) {

      this.currentPage++;

      console.log('[ProductsComponent] nextPage -> page:', this.currentPage);

      this.updateUrlAndLoad();

      if (typeof window !== 'undefined') {
        window.scrollTo({
          top: 0,
          behavior: 'smooth'
        });
      }
    }
  }

  previousPage(): void {

    if (!this.isFirstPage) {

      this.currentPage--;

      console.log('[ProductsComponent] previousPage -> page:', this.currentPage);

      this.updateUrlAndLoad();

      if (typeof window !== 'undefined') {
        window.scrollTo({
          top: 0,
          behavior: 'smooth'
        });
      }
    }
  }

  get isFirstPage(): boolean {
    return this.currentPage === 0;
  }

  get isLastPage(): boolean {
    return this.currentPage >= this.totalPages - 1;
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }
}