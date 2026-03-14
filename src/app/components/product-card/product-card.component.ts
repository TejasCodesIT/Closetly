import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Product } from '../../models/product.model';
import { WishlistService } from '../../services/wishlist.service';

@Component({
  selector: 'app-product-card',
  templateUrl: './product-card.component.html',
  styleUrls: ['./product-card.component.scss'],
  standalone: true,
  imports: [CommonModule, RouterLink]
})
export class ProductCardComponent {
  @Input() product!: Product;

  constructor(private wishlistService: WishlistService) {}

  get displayPrice(): string {
    if (this.product.isForSale && this.product.salePrice) {
      return `$${this.product.salePrice}`;
    } else if (this.product.isForRent && this.product.rentPricePerDay) {
      return `$${this.product.rentPricePerDay}/day`;
    }
    return 'N/A';
  }

  isInWishlist(): boolean {
    return this.wishlistService.isInWishlist(this.product.id);
  }

  toggleWishlist(): void {
    if (this.isInWishlist()) {
      this.wishlistService.removeFromWishlist(this.product.id).subscribe({
        next: () => {
          console.log('Removed from wishlist');
        },
        error: (error) => {
          console.error('Error removing from wishlist:', error);
        }
      });
    } else {
      this.wishlistService.addToWishlist(this.product.id).subscribe({
        next: () => {
          console.log('Added to wishlist');
        },
        error: (error) => {
          console.error('Error adding to wishlist:', error);
        }
      });
    }
  }
}
