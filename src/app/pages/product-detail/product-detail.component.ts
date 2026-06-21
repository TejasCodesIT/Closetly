import {
  Component,
  OnInit,
  ViewChild,
  ElementRef
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import {
  FormsModule,
  ReactiveFormsModule,
  FormBuilder,
  FormGroup,
  Validators
} from '@angular/forms';

import { finalize } from 'rxjs';

import { ProductService } from '../../services/product.service';
import { BookingService } from '../../services/booking.service';
import { CartService } from '../../services/cart.service';
import { ToastService } from '../../services/toast.service';
import { Product } from '../../models/product.model';
import { getErrorMessage } from '../../utils/error.utils';
import { getProductAvailability } from '../../utils/product-availability';
import { AuthService } from '../../services/auth.service';
import { WishlistService } from '../../services/wishlist.service';
import { CartItemType } from '../../models/cart.model';
import { BookingRequest } from '../../models/booking.model';

@Component({
  selector: 'app-product-detail',
  templateUrl: './product-detail.component.html',
  styleUrls: ['./product-detail.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule]
})
export class ProductDetailComponent implements OnInit {

  // ── Template ref for zoom ──────────────────────────────────
  @ViewChild('mainWrap') mainWrapRef!: ElementRef<HTMLDivElement>;

  // ── Product state ──────────────────────────────────────────
  product: Product | null = null;
  loading = true;
  currentImageIndex = 0;

  // ── Loading flags ──────────────────────────────────────────
  isBookingLoading = false;
  isBuyLoading     = false;
  isWishlistLoading = false;

  // ── Forms ──────────────────────────────────────────────────
  bookingForm: FormGroup;

  // ── UI state ───────────────────────────────────────────────
  isWishlisted     = false;
  showBookingForm  = false;
  isAuthenticated  = false;
  currentUserId    = 0;

  // Thumbnail pagination
  maxThumbsVisible = 5;
  showAllThumbs    = false;

  // Collapsible sections
  expandedSections: { [key: string]: boolean } = {};

  // Date floor
  minDate: string;

  // ── Zoom state ────────────────────────────────────────────
  isZooming    = false;
  lensX        = 0;
  lensY        = 0;
  zoomImgWidth  = 0;
  zoomImgHeight = 0;
  zoomImgLeft   = 0;
  zoomImgTop    = 0;

  private readonly LENS_SIZE   = 110;   // px — must match .zoom-lens size in SCSS
  private readonly ZOOM_BOX_W  = 210;   // px — must match .zoom-box width in SCSS
  private readonly ZOOM_BOX_H  = 210;   // px
  private readonly ZOOM_FACTOR = 2.8;   // magnification

  // ── Constructor ────────────────────────────────────────────
  constructor(
    private route:          ActivatedRoute,
    private productService: ProductService,
    private bookingService: BookingService,
    private cartService:    CartService,
    private authService:    AuthService,
    private formBuilder:    FormBuilder,
    private router:         Router,
    private wishlistService: WishlistService,
    private toast:          ToastService
  ) {
    const today  = new Date();
    this.minDate = today.toISOString().split('T')[0];

    this.bookingForm = this.formBuilder.group({
      startDate: [this.minDate, Validators.required],
      endDate:   ['',           Validators.required],
      message:   ['']
    });
  }

  // ── Lifecycle ──────────────────────────────────────────────
  ngOnInit(): void {
    this.isAuthenticated = this.authService.isAuthenticated();
    this.currentUserId   = this.authService.getUserId();

    this.route.paramMap.subscribe(params => {
      const productId = params.get('id');
      if (productId) {
        this.loadProduct(+productId);
      }
    });

    this.expandedSections = {
      desc:    true,
      details: true,
      reviews: true
    };

    // Cross-field date validation
    this.bookingForm.valueChanges.subscribe(() => {
      const start = this.bookingForm.get('startDate')?.value;
      const end   = this.bookingForm.get('endDate')?.value;
      if (start && end && end < start) {
        this.bookingForm.get('endDate')?.setErrors({ invalid: true });
      }
    });

    // Scroll to top on navigation
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
  }

  // ── Zoom: mouse move ───────────────────────────────────────
  onMouseMove(event: MouseEvent): void {
    if (!this.mainWrapRef) return;

    const wrap   = this.mainWrapRef.nativeElement;
    const rect   = wrap.getBoundingClientRect();
    const mouseX = event.clientX - rect.left;
    const mouseY = event.clientY - rect.top;

    // Clamp lens centre so it doesn't spill outside the image
    const halfLens = this.LENS_SIZE / 2;
    const clampedX = Math.max(halfLens, Math.min(mouseX, rect.width  - halfLens));
    const clampedY = Math.max(halfLens, Math.min(mouseY, rect.height - halfLens));

    this.lensX = clampedX;
    this.lensY = clampedY;

    // How far (0-1) the lens centre is across the image
    const ratioX = clampedX / rect.width;
    const ratioY = clampedY / rect.height;

    // Enlarged image dimensions inside the zoom box
    this.zoomImgWidth  = rect.width  * this.ZOOM_FACTOR;
    this.zoomImgHeight = rect.height * this.ZOOM_FACTOR;

    // Shift the enlarged image so the hovered region appears centred in the box
    this.zoomImgLeft = -(ratioX * this.zoomImgWidth  - this.ZOOM_BOX_W / 2);
    this.zoomImgTop  = -(ratioY * this.zoomImgHeight - this.ZOOM_BOX_H / 2);

    this.isZooming = true;
  }

  onMouseLeave(): void {
    this.isZooming = false;
  }

  // ── Product helpers ───────────────────────────────────────
  getProductAvailability() {
    return getProductAvailability(this.product);
  }

  canRent(): boolean {
    return this.getProductAvailability().canRent;
  }

  canBuy(): boolean {
    return this.getProductAvailability().canBuy;
  }

  getBuyPrice(): number {
    return this.product?.buyPrice ?? this.product?.salePrice ?? 0;
  }

  getRentPricePerDay(): number {
    return this.product?.rentPrice ?? 0;
  }

  getImages(): string[] {
    return this.product?.images?.length
      ? this.product.images
      : ['https://via.placeholder.com/400x500'];
  }

  setCurrentImage(index: number): void {
    this.currentImageIndex = index;
    this.isZooming = false;
  }

  toggleSection(section: string): void {
    this.expandedSections[section] = !this.expandedSections[section];
  }

  // ── Data loading ──────────────────────────────────────────
  loadProduct(id: number): void {
    this.loading = true;

    this.productService.getProduct(id).subscribe({
      next: product => {
        this.product           = product;
        this.currentImageIndex = 0;
        this.isWishlisted = this.wishlistService.isInWishlist(product.id);
        this.loading = false;
      },
      error: error => {
        this.loading = false;
        this.toast.error(getErrorMessage(error, 'Unable to load product.'));
      }
    });
  }

  // ── Actions ───────────────────────────────────────────────
  handleRentClick(): void {
    if (!this.product || !this.canRent() || this.isBookingLoading) return;

    if (!this.isAuthenticated) {
      this.router.navigate(['/login']);
      return;
    }

    this.showBookingForm = !this.showBookingForm;
  }

  handleBuyClick(): void {
    if (!this.product || !this.canBuy() || this.isBuyLoading) return;

    if (!this.isAuthenticated) {
      this.router.navigate(['/login']);
      return;
    }

    this.isBuyLoading = true;

    this.cartService.addToCart(this.product, CartItemType.BUY)
      .pipe(finalize(() => (this.isBuyLoading = false)))
      .subscribe({
        
        next:  () => this.router.navigate(['/checkout']),
        error: error => this.toast.error(getErrorMessage(error, 'Error adding to cart.'))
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
      endDate:   this.bookingForm.value.endDate,
      message:   this.bookingForm.value.message
    };

    this.bookingService.createBooking(request)
      .pipe(finalize(() => (this.isBookingLoading = false)))
      .subscribe({
        next: () => {
          this.toast.success('Booking request sent!');
          this.showBookingForm = false;
          this.bookingForm.reset({ startDate: this.minDate, endDate: '', message: '' });
        },
        error: error => this.toast.error(getErrorMessage(error, 'Something went wrong, please try again later.'))
      });
  }

  handleAddToWishlist(): void {
    if (!this.product || this.isWishlistLoading) return;

    this.isWishlistLoading = true;

    if (this.isWishlisted) {
      this.wishlistService.removeFromWishlist(this.product.id)
        .pipe(finalize(() => (this.isWishlistLoading = false)))
        .subscribe({
          next: () => (this.isWishlisted = false),
          error: (_err: any) => {
            // Handle wishlist removal error
          }
        });
    } else {
      this.wishlistService.addToWishlist(this.product.id)
        .pipe(finalize(() => (this.isWishlistLoading = false)))
        .subscribe({
          next: () => (this.isWishlisted = true),
          error: (_err: any) => {
            // Handle add-to-wishlist error
          }
        });
    }
  }
}