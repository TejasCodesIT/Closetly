import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { take } from 'rxjs/operators';

import { ProductService } from '../../services/product.service';
import { ReviewService } from '../../services/review.service';
import { BookingService } from '../../services/booking.service';
import { CartService } from '../../services/cart.service';
import { Product } from '../../models/product.model';
import { Review, ReviewRequest } from '../../models/review.model';
import { CartItemType } from '../../models/cart.model';
import { AuthService } from '../../services/auth.service';
import { AddToCartDialogComponent } from '../../components/add-to-cart-dialog/add-to-cart-dialog.component';
import { WishlistService } from '../../services/wishlist.service';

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
  isWishlisted=false;
  isWishlistLoading = false;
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
    private dialog: MatDialog,
    private wishlistService: WishlistService
  ) {
    const today = new Date();
    this.minDate = today.toISOString().split('T')[0];

    this.bookingForm = this.formBuilder.group({
      startDate: [this.minDate, Validators.required],
      endDate: ['', Validators.required],
      message: ['']
    });

    this.reviewForm = this.formBuilder.group({
      rating: [, [Validators.required, Validators.min(1), Validators.max(5)]],
      comment: ['', [Validators.required, Validators.minLength(10)]]
    });
  }

  ngOnInit(): void {
    this.isAuthenticated = this.authService.isAuthenticated();

    // ✅ FIX: Handle route change (important)
    this.route.paramMap.subscribe(params => {
      const productId = params.get('id');
      if (productId) {
        this.loadProduct(+productId);
      }
    });

    // ✅ Default open sections
    this.expandedSections = {
      desc: true,
      details: true,
      reviews: true
    };
    // ✅ Check wishlist status
    
  }

  loadProduct(id: number): void {
  this.loading = true;

  this.productService.getProduct(id).subscribe({
    next: (product) => {
      this.product = product;
      this.currentImageIndex = 0;

      // ✅ CHECK WISHLIST STATUS
      this.isWishlisted = this.wishlistService.isInWishlist(product.id);

      this.loadReviews(id);
      this.loading = false;
    },
    error: (error) => {
      console.error('Error loading product:', error);
      this.loading = false;
    }
  });
}
  goHome(): void {
  this.router.navigate(['/']);
}

goToCategory(category: string): void {
  // Adjust route based on your app
  this.router.navigate(['/products'], {
    queryParams: { category }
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

  // ✅ Image fallback handler
  getImages(): string[] {
    return this.product?.images?.length
      ? this.product.images
      : ['https://via.placeholder.com/400x500'];
  }

  setCurrentImage(index: number): void {
    this.currentImageIndex = index;
  }

  toggleSection(section: string): void {
    this.expandedSections[section] = !this.expandedSections[section];
  }

  handleRentClick(): void {
    if (!this.product) return;
    this.router.navigate(['/booking', this.product.id]);
  }

  handleBuyClick(): void {
    if (!this.product) return;
    this.addToCart(CartItemType.BUY);
  }

  handleAddToBag(): void {
    if (!this.product) return;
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

  toggleReviewForm(): void {
    if (!this.isAuthenticated) {
      this.router.navigate(['/login']);
      return;
    }
    this.showReviewForm = !this.showReviewForm;
  }

  submitReview(): void {
    if (!this.reviewForm.valid || !this.product) return;

    // ✅ FIX: prevent memory leak
    this.authService.currentUser$
      .pipe(take(1))
      .subscribe(user => {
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
  handleAddToWishlist(): void {
  if (!this.product || this.isWishlistLoading) return;

  this.isWishlistLoading = true;

  if (this.isWishlisted) {
    this.wishlistService.removeFromWishlist(this.product.id).subscribe({
      next: () => {
        this.isWishlisted = false;
        this.isWishlistLoading = false;
      },
      error: (err) => {
        console.error(err);
        this.isWishlistLoading = false;
      }
    });
  } else {
    this.wishlistService.addToWishlist(this.product.id).subscribe({
      next: () => {
        this.isWishlisted = true;
        this.isWishlistLoading = false;
      },
      error: (err) => {
        console.error(err);
        this.isWishlistLoading = false;
      }
    });
  }
}

  getAverageRating(): number {
    if (this.reviews.length === 0) return 0;
    const sum = this.reviews.reduce((acc, review) => acc + review.rating, 0);
    return Math.round((sum / this.reviews.length) * 10) / 10;
  }

  getStars(rating: number): string[] {
    const stars: string[] = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        i <= rating
          ? 'https://static.codia.ai/s/image_5f5bf197-1cd5-4eb0-a030-0ab9d77dff0b.png'
          : 'https://static.codia.ai/s/image_0557151d-6473-414a-a3a3-c62c0cd4cb87.png'
      );
    }
    return stars;
  }

  trackByReviewId(index: number, review: Review): number {
    return review.id;
  }
}