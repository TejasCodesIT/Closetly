import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ProductService } from '../../services/product.service';
import { Product } from '../../models/product.model';
import { ProductCardComponent } from '../../components/product-card/product-card.component';

@Component({
  selector: 'app-products',
  templateUrl: './products.component.html',
  styleUrls: ['./products.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ProductCardComponent]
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

  constructor(private productService: ProductService) {}

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.loading = true;
    this.productService.listProducts(this.currentPage, this.pageSize).subscribe({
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
