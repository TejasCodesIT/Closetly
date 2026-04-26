import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { Product } from '../../models/product.model';
import { WishlistService } from '../../services/wishlist.service';
import { getProductAvailability } from '../../utils/product-availability';
import { mapTo } from 'rxjs/internal/operators/mapTo';

@Component({
  selector: 'app-product-card',
  templateUrl: './product-card.component.html',
  styleUrls: ['./product-card.component.scss'],
  standalone: true,
  imports: [CommonModule, RouterLink]
})
export class ProductCardComponent {
  @Input() product!: Product;
  @Input() showWishlistButton: boolean = true;
@Input() showViewButton: boolean = true;
@Input() isClickable: boolean = true; // for routerLink
@Input() wishlistMode: 'add' | 'remove' = 'add';

@Input() showAddToBagButton: boolean = false;
@Input() showEditButton: boolean = false;

@Output() addToBag = new EventEmitter<any>();

@Output() remove = new EventEmitter<number>();

@Output() edit = new EventEmitter<number>();
  currentIndex = 0;
  wishlistLoading = false;
  

  constructor(
    private wishlistService: WishlistService,
    private router: Router
  ) {}

  get currentImage(): string {
    return this.product?.images?.[this.currentIndex] 
      || 'https://via.placeholder.com/300x400';
  }

  changeImage(index: number) {
    this.currentIndex = index;
  }
  handleWishlistClick() {
  if (this.wishlistMode === 'add') {
    this.toggleWishlist();
  } else {
    this.remove.emit(this.product.id); // 👈 send ID to parent
  }
}
handleAddToBag(type: 'BUY' | 'RENT' | null = null) {
    const payload = {
      product: this.product,
      type: type ?? (this.canBuy ? 'BUY' : 'RENT')
    };
    this.addToBag.emit(payload);
}

  get canBuy(): boolean {
    return getProductAvailability(this.product).canBuy;
  }

  get canRent(): boolean {
    return getProductAvailability(this.product).canRent;
  }

  get hasAnyAction(): boolean {
    const availability = getProductAvailability(this.product);
    return availability.canBuy || availability.canRent;
  }

  get addToBagLabel(): string {
    const availability = getProductAvailability(this.product);
    if (availability.canBuy && availability.canRent) {
      return 'Add to Bag';
    }
    if (availability.canBuy) {
      return 'Buy';
    }
    if (availability.canRent) {
      return 'Rent';
    }
    return 'Unavailable';
  }

  goToDetails(): void {
    // ✅ FIX PAGINATION RESET: Preserve query params when navigating to product details
    this.router.navigate(['/products', this.product.id], {
      queryParamsHandling: 'preserve'
    });
  }

  onEdit(): void {
    this.edit.emit(this.product.id);
  }

  addToCart() {
    console.log('Add to cart', this.product.id);
  }

  isInWishlist(): boolean {
    return this.wishlistService.isInWishlist(this.product.id);
  }

  toggleWishlist(): void {
  if (this.wishlistLoading) return;

  this.wishlistLoading = true;

  const request$ = this.isInWishlist()
    ? this.wishlistService.removeFromWishlist(this.product.id)
    : this.wishlistService.addToWishlist(this.product.id).pipe(mapTo(void 0));

  request$.subscribe({
    next: () => {
      this.wishlistLoading = false;
    },
    error: (err) => {
      console.error(err);
      this.wishlistLoading = false;
    }
  });
}
}
