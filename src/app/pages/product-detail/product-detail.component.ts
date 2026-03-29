import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { take, finalize } from 'rxjs/operators';

import { ProductService } from '../../services/product.service';
import { BreadcrumbComponent, BreadcrumbItem } from '../../components/breadcrumb/breadcrumb.component';
import { ReviewService } from '../../services/review.service';
import { BookingService } from '../../services/booking.service';
import { CartService } from '../../services/cart.service';
import { ChatService } from '../../services/chat.service';
import { ToastService } from '../../services/toast.service';
import { Product } from '../../models/product.model';
import { getErrorMessage } from '../../utils/error.utils';
import { Review, ReviewRequest } from '../../models/review.model';
import { AuthService } from '../../services/auth.service';
import { AddToCartDialogComponent } from '../../components/add-to-cart-dialog/add-to-cart-dialog.component';
import { WishlistService } from '../../services/wishlist.service';
import { CartItemType } from '../../models/cart.model';
import { BookingRequest } from '../../models/booking.model';

@Component({
  selector: 'app-product-detail',
  templateUrl: './product-detail.component.html',
  styleUrls: ['./product-detail.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, BreadcrumbComponent]
})
export class ProductDetailComponent implements OnInit {

  product: Product | null = null;
  reviews: Review[] = [];
  loading = true;
  currentImageIndex = 0;

  // ✅ Loading states
  isBookingLoading = false;
  isBuyLoading = false;
  isWishlistLoading = false;
  chatLoading = false;

  bookingForm: FormGroup;
  reviewForm: FormGroup;

  isWishlisted = false;
  showBookingForm = false;
  showReviewForm = false;
  isAuthenticated = false;
  currentUserId = 0;

  // Chat access (based on your rules)
  approvedRentBookingId: number | null = null; // shows "Chat with Owner"
  purchasedOrderId: number | null = null; // shows "Chat with Seller"

  minDate: string;

  expandedSections: { [key: string]: boolean } = {};
  breadcrumbItems: BreadcrumbItem[] = [];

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
    private wishlistService: WishlistService,
    private chatService: ChatService,
    private toast: ToastService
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
    this.currentUserId = this.authService.getUserId();

    this.route.paramMap.subscribe(params => {
      const productId = params.get('id');
      if (productId) {
        this.loadProduct(+productId);
      }
    });

    this.expandedSections = {
      desc: true,
      details: true,
      reviews: true
    };

    // ✅ Date validation
    this.bookingForm.valueChanges.subscribe(() => {
      const start = this.bookingForm.get('startDate')?.value;
      const end = this.bookingForm.get('endDate')?.value;

      if (start && end && end < start) {
        this.bookingForm.get('endDate')?.setErrors({ invalid: true });
      }
    });
  }

  private getEffectiveProductType(): 'RENT' | 'SALE' | 'BOTH' {
    if (!this.product) return 'SALE';
    if (this.product.productType) return this.product.productType as 'RENT' | 'SALE' | 'BOTH';
    if (this.product.isForRent && this.product.isForSale) return 'BOTH';
    if (this.product.isForRent) return 'RENT';
    return 'SALE';
  }

  canRent(): boolean {
    const t = this.getEffectiveProductType();
    return t === 'RENT' || t === 'BOTH';
  }

  canBuy(): boolean {
    const t = this.getEffectiveProductType();
    return t === 'SALE' || t === 'BOTH';
  }

  getBuyPrice(): number {
    return this.product?.buyPrice ?? this.product?.salePrice ?? 0;
  }

  getRentPricePerDay(): number {
    return this.product?.rentPricePerDay ?? 0;
  }

  loadProduct(id: number): void {
    this.loading = true;

    this.productService.getProduct(id).subscribe({
      next: (product) => {
        this.product = product;
        this.currentImageIndex = 0;
        this.breadcrumbItems = [
          { label: 'Home', routerLink: '/home' },
          { label: 'Products', routerLink: '/products' },
          { label: product.title }
        ];
        this.isWishlisted = this.wishlistService.isInWishlist(product.id);
        this.loadReviews(id);
        this.loadChatAccess(id);
        this.loading = false;
      },
      error: (error) => {
        this.loading = false;
        this.toast.error(getErrorMessage(error, 'Unable to load product.'));
      }
    });
  }

  private loadChatAccess(productId: number): void {
    this.approvedRentBookingId = null;
    this.purchasedOrderId = null;

    if (!this.isAuthenticated || !this.currentUserId) return;

    // Rent approved => Chat with Owner
    this.bookingService.getBookingsForProduct(productId).subscribe({
      next: (bookings) => {
        const approved = bookings.find(
          b => b.status === 'APPROVED' && b.customerId === this.currentUserId
        );
        this.approvedRentBookingId = approved?.id ?? null;
      },
      error: () => {
        this.approvedRentBookingId = null;
      }
    });

    // Purchased (order created) => Chat with Seller
    try {
      const raw = localStorage.getItem('closetly_purchased_orders_v1');
      const parsed = raw ? JSON.parse(raw) : [];
      const found = Array.isArray(parsed)
        ? parsed.find((o: { productId: number }) => o?.productId === productId)
        : null;
      this.purchasedOrderId = found?.orderId ?? null;
    } catch {
      this.purchasedOrderId = null;
    }
  }

  openChatWithOwner(): void {
    if (!this.product || this.approvedRentBookingId == null || this.chatLoading) return;
    this.chatLoading = true;

    this.chatService
      .createOrGetChatRoom({ productId: this.product.id, bookingId: this.approvedRentBookingId })
      .subscribe({
        next: (room) => {
          this.router.navigate(['/messages'], { queryParams: { chatId: room.id } });
        },
        error: (err) => {
          this.chatLoading = false;
          this.toast.error(getErrorMessage(err, 'Unable to start chat, please try again later.'));
        },
        complete: () => (this.chatLoading = false)
      });
  }

  openChatWithSeller(): void {
    if (!this.product || this.purchasedOrderId == null || this.chatLoading) return;
    this.chatLoading = true;

    this.chatService
      .createOrGetChatRoom({ productId: this.product.id, orderId: this.purchasedOrderId })
      .subscribe({
        next: (room) => {
          this.router.navigate(['/messages'], { queryParams: { chatId: room.id } });
        },
        error: (err) => {
          this.chatLoading = false;
          this.toast.error(getErrorMessage(err, 'Unable to start chat, please try again later.'));
        },
        complete: () => (this.chatLoading = false)
      });
  }

  goHome(): void {
    this.router.navigate(['/']);
  }

  loadReviews(productId: number): void {
    this.reviewService.getReviewsForProduct(productId).subscribe({
      next: (reviews) => this.reviews = reviews,
      error: (error) => console.error('Error loading reviews:', error)
    });
  }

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
    if (!this.product || !this.canRent() || this.isBookingLoading) return;
    this.showBookingForm = !this.showBookingForm;
    this.showReviewForm = false;
  }

  handleBuyClick(): void {
    if (!this.product || !this.canBuy() || this.isBuyLoading) return;

    this.isBuyLoading = true;

    this.cartService.addToCart(this.product, CartItemType.BUY)
      .pipe(finalize(() => this.isBuyLoading = false))
      .subscribe({
        next: () => this.router.navigate(['/checkout']),
        error: (error) => {
          this.toast.error(getErrorMessage(error, 'Error adding to cart.'));
        }
      });
  }

  submitBooking(): void {
    if (!this.product || !this.canRent() || !this.bookingForm.valid || this.isBookingLoading) return;

    if (!this.isAuthenticated) {
      this.router.navigate(['/login']);
      return;
    }

    this.isBookingLoading = true;

    const request: BookingRequest = {
      productId: this.product.id,
      startDate: this.bookingForm.value.startDate,
      endDate: this.bookingForm.value.endDate,
      message: this.bookingForm.value.message
    };

    this.bookingService.createBooking(request)
      .pipe(finalize(() => this.isBookingLoading = false))
      .subscribe({
        next: () => {
          this.toast.success('Booking request sent!');
          this.showBookingForm = false;

          this.bookingForm.reset({
            startDate: this.minDate,
            endDate: '',
            message: ''
          });
        },
        error: (error) => {
          this.toast.error(getErrorMessage(error, 'Something went wrong, please try again later.'));
        }
      });
  }


  handleAddToWishlist(): void {
  if (!this.product || this.isWishlistLoading) return;

  this.isWishlistLoading = true;

  if (this.isWishlisted) {
    this.wishlistService.removeFromWishlist(this.product.id)
      .pipe(finalize(() => this.isWishlistLoading = false))
      .subscribe({
        next: () => this.isWishlisted = false,
        error: (err) => console.error(err)
      });
  } else {
    this.wishlistService.addToWishlist(this.product.id)
      .pipe(finalize(() => this.isWishlistLoading = false))
      .subscribe({
        next: () => this.isWishlisted = true,
        error: (err) => console.error(err)
      });
  }
}
}