import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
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
export class ProductsComponent implements OnInit {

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
  filterBrand = '';
  filterSize = '';
  filterCondition = '';
  priceMin = '';
  priceMax = '';

  isFilterPanelOpen = false;

  tempFilters = {
  sortBy: 'newest',
  filterType: '',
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

  private readonly subs = new Subscription();

  constructor(
    private productService: ProductService,
    private locationService: LocationService,
    private route: ActivatedRoute,
    private router: Router,
    private searchState: SearchStateService
  ) {}

  ngOnInit(): void {

  // Initial load from URL and persisted search state
  this.subs.add(
    this.route.queryParams.subscribe(params => {
      const q = (params['q'] ?? '').toString();
      const type = (params['type'] ?? '').toString();

      if (q && q !== this.searchState.currentQuery) {
        this.searchState.setQuery(q);
      }

      this.searchQuery = this.searchState.currentQuery;
      this.filterType = type || this.filterType;

      this.currentPage = 0;
      this.loadProducts();
    })
  );

  // React to header search updates (no redirect needed)
  this.subs.add(
    this.searchState.query$.subscribe(q => {
      if (q === this.searchQuery) return;
      this.searchQuery = q;
      this.currentPage = 0;

      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { q: q || null },
        queryParamsHandling: 'merge',
        replaceUrl: true
      });

      this.loadProducts();
    })
  );

  // Clear signal resets filters + list
  this.subs.add(
    this.searchState.clear$.subscribe(() => {
      this.searchQuery = '';
      this.clearFilters();
    })
  );

  // Track location updates
  this.subs.add(
    this.locationService.location$.subscribe(location => {
      this.selectedLocation = location;
      this.locationError = '';
      this.currentPage = 0;
      this.loadProducts();
    })
  );

  if (!this.selectedLocation) {
    // no preset location, attempt to get browser location
    this.locationService.getCurrentLocationFromBrowser().catch((err) => {
      this.locationError = err.message || 'Could not detect location. Please set location manually.';
      this.loadProducts();
    });
  }
}

  loadProducts(): void {

    this.loading = true;

    const filters: any = {
      search: this.searchQuery || null,
      sort: this.sortBy || null,
      type: this.filterType || null,
      brand: this.filterBrand || null,
      size: this.filterSize || null,
      condition: this.filterCondition || null,
      priceMin: this.priceMin || null,
      priceMax: this.priceMax || null
    };

    const request$ = this.selectedLocation
      ? this.productService.getNearbyProducts(this.selectedLocation.lat, this.selectedLocation.lng, 20, this.currentPage, this.pageSize, this.sortBy || 'distance')
      : this.productService.searchProducts(this.currentPage, this.pageSize, filters);

    request$.subscribe({
      next: (response: ProductSearchResponse) => {
        this.products = response.products ?? [];
        this.totalElements = response.totalElements ?? 0;
        this.totalPages = response.totalPages ?? 0;
        // Don't override currentPage with response.currentPage to maintain navigation state
        this.pageSize = response.pageSize ?? 20;
        this.loading = false;
      },

        error: (error) => {
          console.error('Error loading products:', error);
          this.products = [];
          this.loading = false;
        }

      });
  }

  onSearchChange(): void {
    this.currentPage = 0;
    this.loadProducts();
  }

  onFilterChange(): void {
    this.currentPage = 0;
    this.loadProducts();
  }

  openFilterPanel(): void {
    this.isFilterPanelOpen = true;
  }

  closeFilterPanel(): void {
    this.isFilterPanelOpen = false;
  }

  applyFilters(filters: any): void {

  this.sortBy = filters.sortBy;
  this.filterType = filters.filterType;
  this.filterBrand = filters.filterBrand;
  this.filterSize = filters.filterSize;
  this.filterCondition = filters.filterCondition;
  this.priceMin = filters.priceMin;
  this.priceMax = filters.priceMax;

  this.currentPage = 0;

  this.closeFilterPanel();

  this.loadProducts();
}

  clearFilters(): void {

  this.sortBy = 'newest';
  this.filterType = '';
  this.filterBrand = '';
  this.filterSize = '';
  this.filterCondition = '';
  this.priceMin = '';
  this.priceMax = '';

  this.currentPage = 0;

  this.loadProducts();
}

  nextPage(): void {

    if (!this.isLastPage) {

      this.currentPage++;

      this.loadProducts();

      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      });
    }
  }

  previousPage(): void {

    if (!this.isFirstPage) {

      this.currentPage--;

      this.loadProducts();

      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      });
    }
  }

  get isFirstPage(): boolean {
    return this.currentPage === 0;
  }

  get isLastPage(): boolean {
    return this.currentPage >= this.totalPages - 1;
  }
  

}