import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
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

  currentIndex = 0;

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

  goToDetails(): void {
    this.router.navigate(['/products', this.product.id]);
  }

  addToCart() {
    console.log('Add to cart', this.product.id);
  }

  isInWishlist(): boolean {
    return this.wishlistService.isInWishlist(this.product.id);
  }

  toggleWishlist(): void {
    if (this.isInWishlist()) {
      this.wishlistService.removeFromWishlist(this.product.id).subscribe();
    } else {
      this.wishlistService.addToWishlist(this.product.id).subscribe();
    }
  }
}
