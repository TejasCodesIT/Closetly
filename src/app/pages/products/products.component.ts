import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ProductService } from '../../services/product.service';
import { Product } from '../../models/product.model';
import { ProductCardComponent } from '../../components/product-card/product-card.component';
import { MobileFilterPanelComponent } from '../../components/mobile-filter-panel/mobile-filter-panel.component';

@Component({
  selector: 'app-products',
  templateUrl: './products.component.html',
  styleUrls: ['./products.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ProductCardComponent, MobileFilterPanelComponent]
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

  constructor(private productService: ProductService) {}

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.loading = true;
    const filters: any = {};

    if (this.searchQuery) filters.search = this.searchQuery;
    if (this.sortBy) filters.sort = this.sortBy;
    if (this.filterType) filters.type = this.filterType;
    if (this.filterBrand) filters.brand = this.filterBrand;
    if (this.filterSize) filters.size = this.filterSize;
    if (this.filterCondition) filters.condition = this.filterCondition;
    if (this.priceMin) filters.priceMin = this.priceMin;
    if (this.priceMax) filters.priceMax = this.priceMax;

    this.productService.searchProducts(this.currentPage, this.pageSize, filters).subscribe({
      next: (page) => {
        this.products = page.content;
        this.totalElements = page.totalElements;
        this.totalPages = page.totalPages;
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading products:', error);
        this.loading = false;
      }
    });
  }

  onSearchChange(): void {
    if (this.searchQuery.trim() || this.sortBy || this.filterType) {
      this.currentPage = 0;
      this.loadProducts();
    } else {
      this.currentPage = 0;
      this.loadProducts();
    }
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

  applyFilters(): void {
    this.closeFilterPanel();
    this.onFilterChange();
  }

  clearFilters(): void {
    this.sortBy = 'newest';
    this.filterType = '';
    this.filterBrand = '';
    this.filterSize = '';
    this.filterCondition = '';
    this.priceMin = '';
    this.priceMax = '';
    this.closeFilterPanel();
    this.onFilterChange();
  }

  nextPage(): void {
    if (!this.isLastPage) {
      this.currentPage++;
      this.loadProducts();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  previousPage(): void {
    if (!this.isFirstPage) {
      this.currentPage--;
      this.loadProducts();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  get isFirstPage(): boolean {
    return this.currentPage === 0;
  }

  get isLastPage(): boolean {
    return this.currentPage >= this.totalPages - 1;
  }
}
