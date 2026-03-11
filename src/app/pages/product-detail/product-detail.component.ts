import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ProductService } from '../../services/product.service';
import { ReviewService } from '../../services/review.service';
import { BookingService } from '../../services/booking.service';
import { Product } from '../../models/product.model';
import { Review } from '../../models/review.model';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-product-detail',
  templateUrl: './product-detail.component.html',
  styleUrls: ['./product-detail.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule]
})
export class ProductDetailComponent implements OnInit {
  product: Product | null = null;
  reviews: Review[] = [];
  loading = true;
  currentImageIndex = 0;
  bookingForm: FormGroup;
  reviewForm: FormGroup;
  showBookingForm = false;
  showReviewForm = false;
  isAuthenticated = false;

  // Accordion state
  activeSection: string | null = null;

  constructor(
    private route: ActivatedRoute,
    private productService: ProductService,
    private reviewService: ReviewService,
    private bookingService: BookingService,
    private authService: AuthService,
    private formBuilder: FormBuilder,
    private router: Router
  ) {
    this.bookingForm = this.formBuilder.group({
      message: ['']
    });

    this.reviewForm = this.formBuilder.group({
      rating: [5, [Validators.required, Validators.min(1), Validators.max(5)]],
      comment: ['', [Validators.required, Validators.minLength(10)]]
    });
  }

  ngOnInit(): void {
    this.isAuthenticated = this.authService.isAuthenticated();
    const productId = this.route.snapshot.paramMap.get('id');
    if (productId) {
      this.loadProduct(parseInt(productId, 10));
    }
  }

  loadProduct(id: number): void {
    this.productService.getProduct(id).subscribe({
      next: (product) => {
        this.product = {
          ...product,
          rentalDuration: this.calculateRentalDuration(product.rentalStart || '', product.rentalEnd || '')
        };
        this.loadReviews(id);
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading product:', error);
        this.loading = false;
      }
    });
  }

  loadReviews(productId: number): void {
    this.reviewService.getReviewsForProduct(productId).subscribe({
      next: (reviews) => {
        // Map reviews to new format (with rentalDays and reviewerAvatar if available)
        this.reviews = reviews.map(r => ({
          ...r,
          reviewerName: r.reviewerName || `Reviewer #${r.reviewerId}`,
          reviewerAvatar: r.reviewerAvatar || 'https://static.codia.ai/s/image_2657436f-0f02-4366-827f-504162d6fb44.png',
          rentalDays: r.rentalDays || null
        }));
      },
      error: (error) => {
        console.error('Error loading reviews:', error);
      }
    });
  }

  previousImage(): void {
    if (this.product?.images?.length) {
      this.currentImageIndex = (this.currentImageIndex - 1 + this.product.images.length) % this.product.images.length;
    }
  }

  nextImage(): void {
    if (this.product?.images?.length) {
      this.currentImageIndex = (this.currentImageIndex + 1) % this.product.images.length;
    }
  }

  submitBooking(): void {
    if (!this.isAuthenticated) {
      alert('Please login to rent this product');
      this.router.navigate(['/login']);
      return;
    }

    if (this.bookingForm.invalid || !this.product) return;

    this.bookingService.createBooking({
      productId: this.product.id,
      startDate: this.product.rentalStart || '',
      endDate: this.product.rentalEnd || '',
      message: this.bookingForm.get('message')?.value
    }).subscribe({
      next: () => {
        alert('Booking request sent successfully!');
        this.bookingForm.reset();
        this.showBookingForm = false;
      },
      error: (error) => {
        console.error('Error creating booking:', error);
      }
    });
  }

  handleBuyClick(): void {
    if (!this.isAuthenticated) {
      alert('Please login to purchase this product');
      this.router.navigate(['/login']);
      return;
    }
    // TODO: Implement purchase flow
    alert('Purchase flow to be implemented');
  }

  handleRentClick(): void {
    if (!this.isAuthenticated) {
      alert('Please login to rent this product');
      this.router.navigate(['/login']);
      return;
    }
    this.showBookingForm = !this.showBookingForm;
  }

  submitReview(): void {
    if (this.reviewForm.invalid || !this.product) return;

    const currentUser = this.authService.getCurrentUser();
    if (!currentUser) return;

    this.reviewService.createReview({
      productId: this.product.id,
      reviewerId: currentUser.id,
      rating: this.reviewForm.get('rating')?.value,
      comment: this.reviewForm.get('comment')?.value
    }).subscribe({
      next: () => {
        alert('Review submitted successfully!');
        this.reviewForm.reset({ rating: 5 });
        this.showReviewForm = false;
        if (this.product) {
          this.loadReviews(this.product.id);
        }
      },
      error: (error) => {
        console.error('Error creating review:', error);
      }
    });
  }

  getAverageRating(): number {
    if (this.reviews.length === 0) return 0;
    const sum = this.reviews.reduce((acc, review) => acc + review.rating, 0);
    return Math.round((sum / this.reviews.length) * 10) / 10;
  }

  // Accordion toggle
  toggleSection(section: string): void {
    this.activeSection = this.activeSection === section ? null : section;
  }

  // Rental duration calculation
  private calculateRentalDuration(start: string, end: string): number {
    if (!start || !end) return 0;
    const startDate = new Date(start);
    const endDate = new Date(end);
    const diff = endDate.getTime() - startDate.getTime();
    return diff > 0 ? Math.ceil(diff / (1000 * 60 * 60 * 24)) : 0;
  }

  // New methods for updated UI
  setCurrentImage(index: number): void {
    this.currentImageIndex = index;
  }

  handleAddToBag(): void {
    if (!this.isAuthenticated) {
      alert('Please login to add items to bag');
      this.router.navigate(['/login']);
      return;
    }
    alert('Added to bag!');
  }

  handleChatClick(): void {
    if (!this.isAuthenticated) {
      alert('Please login to chat with seller');
      this.router.navigate(['/login']);
      return;
    }
    alert('Chat functionality to be implemented');
  }

  toggleReviewForm(event: Event): void {
    event.preventDefault();
    if (!this.isAuthenticated) {
      alert('Please login to write a review');
      this.router.navigate(['/login']);
      return;
    }
    this.showReviewForm = !this.showReviewForm;
  }

  loadMoreReviews(): void {
    alert('Load more reviews functionality to be implemented');
  }
}
