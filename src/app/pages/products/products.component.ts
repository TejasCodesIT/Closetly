import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ActivatedRoute } from '@angular/router';
import { ProductService } from '../../services/product.service';
import { Product } from '../../models/product.model';
import { ProductCardComponent } from '../../components/product-card/product-card.component';
import { MobileFilterPanelComponent } from '../../components/mobile-filter-panel/mobile-filter-panel.component';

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

  constructor(private productService: ProductService, private route: ActivatedRoute) {}

  ngOnInit(): void {

  this.route.queryParams.subscribe(params => {

    if (params['q']) {
      this.searchQuery = params['q'];
    }

    if (params['type']) {
      this.filterType = params['type'];
    }

    this.currentPage = 0;
    this.loadProducts();
  });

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

    this.productService
      .searchProducts(this.currentPage, this.pageSize, filters)
      .subscribe({

        next: (response: ProductSearchResponse) => {

         this.products = response.products ?? [];
this.totalElements = response.totalElements ?? 0;
this.totalPages = response.totalPages ?? 0;
this.currentPage = response.currentPage ?? 0;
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