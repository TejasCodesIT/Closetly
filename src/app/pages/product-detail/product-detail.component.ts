import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { ProductService } from '../../services/product.service';
import { ReviewService } from '../../services/review.service';
import { BookingService } from '../../services/booking.service';
import { CartService } from '../../services/cart.service';
import { Product } from '../../models/product.model';
import { Review, ReviewRequest } from '../../models/review.model';
import { CartItemType } from '../../models/cart.model';
import { AuthService } from '../../services/auth.service';
import { AddToCartDialogComponent } from '../../components/add-to-cart-dialog/add-to-cart-dialog.component';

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
  minDate: string;

  // Accordion state
  expandedSections: { [key: string]: boolean } = {};

  constructor(
    private route: ActivatedRoute,
    private productService: ProductService,
    private reviewService: ReviewService,
    private bookingService: BookingService,
    private cartService: CartService,
    private authService: AuthService,
    private formBuilder: FormBuilder,
    private router: Router,
    private dialog: MatDialog
  ) {
    // Set minimum date to today
    const today = new Date();
    this.minDate = today.toISOString().split('T')[0];

    this.bookingForm = this.formBuilder.group({
      startDate: [this.minDate, Validators.required],
      endDate: ['', Validators.required],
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
        this.product = product;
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
        this.reviews = reviews;
      },
      error: (error) => {
        console.error('Error loading reviews:', error);
      }
    });
  }

  setCurrentImage(index: number): void {
    this.currentImageIndex = index;
  }

  toggleBookingForm(): void {
    if (!this.isAuthenticated) {
      this.router.navigate(['/login']);
      return;
    }
    this.showBookingForm = !this.showBookingForm;
  }

  createBooking(): void {
    if (!this.bookingForm.valid || !this.product) return;

    const bookingRequest = {
      productId: this.product.id,
      startDate: this.bookingForm.get('startDate')?.value,
      endDate: this.bookingForm.get('endDate')?.value,
      message: this.bookingForm.get('message')?.value || ''
    };

    this.bookingService.createBooking(bookingRequest).subscribe({
      next: () => {
        alert('Booking request sent successfully!');
        this.showBookingForm = false;
        this.bookingForm.reset({ startDate: this.minDate });
      },
      error: (error) => {
        console.error('Error creating booking:', error);
        alert('Error creating booking. Please try again.');
      }
    });
  }

  startChat(): void {
    if (!this.isAuthenticated) {
      this.router.navigate(['/login']);
      return;
    }
    // TODO: Implement chat functionality
    alert('Chat functionality to be implemented');
  }

  toggleAccordion(section: string): void {
    this.expandedSections[section] = !this.expandedSections[section];
  }

  toggleReviewForm(): void {
    if (!this.isAuthenticated) {
      this.router.navigate(['/login']);
      return;
    }
    this.showReviewForm = !this.showReviewForm;
  }

  submitReview(): void {
    if (!this.reviewForm.valid || !this.product) return;

    this.authService.currentUser$.subscribe(user => {
      if (!user) {
        alert('Please login to submit a review.');
        return;
      }

      const reviewData: ReviewRequest = {
        productId: this.product!.id,
        reviewerId: user.id,
        rating: this.reviewForm.get('rating')?.value,
        comment: this.reviewForm.get('comment')?.value
      };

      this.reviewService.createReview(reviewData).subscribe({
        next: () => {
          alert('Review submitted successfully!');
          this.showReviewForm = false;
          this.reviewForm.reset({ rating: 5 });
          if (this.product) {
            this.loadReviews(this.product.id);
          }
        },
        error: (error) => {
          console.error('Error submitting review:', error);
          alert('Error submitting review. Please try again.');
        }
      });
    });
  }

  handleRentClick(): void {
    if (!this.product) return;
    // Open rental dialog or navigate to booking
    this.router.navigate(['/booking', this.product.id]);
  }

  handleBuyClick(): void {
    if (!this.product) return;
    // Add to cart for purchase
    this.addToCart(CartItemType.BUY);
  }

  handleAddToBag(): void {
    if (!this.product) return;
    // Open add to cart dialog
    this.openAddToCartDialog();
  }

  private addToCart(type: CartItemType, startDate?: string, endDate?: string): void {
    if (!this.product) return;

    const request = {
      productId: this.product.id,
      type,
      quantity: 1,
      startDate,
      endDate
    };

    this.cartService.addToCart(request).subscribe({
      next: () => {
        alert(`${type === CartItemType.BUY ? 'Purchase' : 'Rental'} added to cart successfully!`);
      },
      error: (error) => {
        console.error('Error adding to cart:', error);
        alert('Error adding to cart. Please try again.');
      }
    });
  }

  private openAddToCartDialog(): void {
    if (!this.product) return;

    const dialogRef = this.dialog.open(AddToCartDialogComponent, {
      data: { product: this.product },
      width: '500px'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.addToCart(result.type, result.startDate, result.endDate);
      }
    });
  }

  submitBooking(): void {
    if (!this.bookingForm.valid || !this.product) return;

    const bookingData = {
      productId: this.product.id,
      startDate: this.bookingForm.get('startDate')?.value,
      endDate: this.bookingForm.get('endDate')?.value,
      type: 'RENTAL'
    };

    this.bookingService.createBooking(bookingData).subscribe({
      next: (response) => {
        alert('Booking submitted successfully!');
        this.bookingForm.reset();
      },
      error: (error) => {
        console.error('Error submitting booking:', error);
        alert('Error submitting booking. Please try again.');
      }
    });
  }

  handleChatClick(): void {
    if (!this.product?.seller) return;
    // Navigate to chat with seller
    this.router.navigate(['/chat', this.product.seller.id]);
  }

  toggleSection(section: string): void {
    this.expandedSections[section] = !this.expandedSections[section];
  }

  loadMoreReviews(): void {
    // TODO: Implement pagination
    alert('Load more reviews functionality to be implemented');
  }

  getAverageRating(): number {
    if (this.reviews.length === 0) return 0;
    const sum = this.reviews.reduce((acc, review) => acc + review.rating, 0);
    return Math.round((sum / this.reviews.length) * 10) / 10;
  }

  getRentalDuration(): number {
    const startDate = this.bookingForm.get('startDate')?.value;
    const endDate = this.bookingForm.get('endDate')?.value;

    if (!startDate || !endDate) return 0;

    const start = new Date(startDate);
    const end = new Date(endDate);
    const diff = end.getTime() - start.getTime();
    return diff > 0 ? Math.ceil(diff / (1000 * 60 * 60 * 24)) : 0;
  }

  getStars(rating: number): string[] {
    const stars: string[] = [];
    for (let i = 1; i <= 5; i++) {
      if (i <= rating) {
        stars.push('https://static.codia.ai/s/image_5f5bf197-1cd5-4eb0-a030-0ab9d77dff0b.png'); // filled star
      } else {
        stars.push('https://static.codia.ai/s/image_0557151d-6473-414a-a3a3-c62c0cd4cb87.png'); // empty star
      }
    }
    return stars;
  }

  trackByIndex(index: number): number {
    return index;
  }

  trackByReviewId(index: number, review: Review): number {
    return review.id;
  }
}
