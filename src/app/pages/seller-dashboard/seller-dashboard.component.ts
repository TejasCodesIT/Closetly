import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ProductService } from '../../services/product.service';
import { BookingService } from '../../services/booking.service';
import { Product } from '../../models/product.model';
import { Booking } from '../../models/booking.model';

@Component({
  selector: 'app-seller-dashboard',
  templateUrl: './seller-dashboard.component.html',
  styleUrls: ['./seller-dashboard.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule]
})
export class SellerDashboardComponent implements OnInit {
  products: Product[] = [];
  bookings: Booking[] = [];
  productForm: FormGroup;
  showProductForm = false;
  loading = false;
  activeTab: 'products' | 'bookings' = 'products';

  constructor(
    private productService: ProductService,
    private bookingService: BookingService,
    private formBuilder: FormBuilder
  ) {
    this.productForm = this.formBuilder.group({
      title: ['', Validators.required],
      description: ['', Validators.required],
      brand: [''],
      size: [''],
      condition: [''],
      salePrice: [null],
      rentPricePerDay: [null],
      isForSale: [false],
      isForRent: [false],
      quantity: [1, Validators.required],
      images: [[]]
    });
  }

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.loading = true;
    this.productService.listProducts(0, 100).subscribe({
      next: (page) => {
        this.products = page.content;
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading products:', error);
        this.loading = false;
      }
    });
  }

  createProduct(): void {
    if (this.productForm.invalid) return;

    this.productService.createProduct(this.productForm.value).subscribe({
      next: () => {
        alert('Product created successfully!');
        this.productForm.reset();
        this.showProductForm = false;
        this.loadProducts();
      },
      error: (error) => {
        console.error('Error creating product:', error);
      }
    });
  }

  deleteProduct(id: number): void {
    if (confirm('Are you sure you want to delete this product?')) {
      this.productService.deleteProduct(id).subscribe({
        next: () => {
          alert('Product deleted successfully!');
          this.loadProducts();
        },
        error: (error) => {
          console.error('Error deleting product:', error);
        }
      });
    }
  }

  loadBookings(): void {
    // Load bookings for seller's products
    // This would require a service method to fetch seller's bookings
  }

  approveBooking(bookingId: number): void {
    // Implement booking approval
  }

  rejectBooking(bookingId: number): void {
    // Implement booking rejection
  }
}
