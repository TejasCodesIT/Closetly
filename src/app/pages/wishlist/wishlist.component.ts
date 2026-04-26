import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { WishlistService } from '../../services/wishlist.service';
import { WishlistItem } from '../../models/wishlist.model';
import { AddToCartDialogComponent } from '../../components/add-to-cart-dialog/add-to-cart-dialog.component';
import { ProductCardComponent } from '../../components/product-card/product-card.component';
import { ProductService } from '../../services/product.service';
import { CartService } from '../../services/cart.service';
import { BookingService } from '../../services/booking.service';
import { mapWishlistToProduct } from '../../utils/product-mapper';
import { getProductAvailability } from '../../utils/product-availability';
import { CartItemType } from '../../models/cart.model';


@Component({
  selector: 'app-wishlist',
  imports: [CommonModule, RouterLink,ProductCardComponent],
  templateUrl: './wishlist.component.html',
  styleUrl: './wishlist.component.scss'
})
export class WishlistComponent implements OnInit {
  wishlistItems: WishlistItem[] = [];
  loading = false;
  itemBadges: Map<number, { text: string; class: string }> = new Map();
@Input() wishlistMode: 'add' | 'remove' = 'add';

  // Utility function for template
  mapWishlistToProductFn = mapWishlistToProduct;

  constructor(
    private wishlistService: WishlistService,
    private router: Router,
    private dialog: MatDialog,
    private productService: ProductService,
private cartService: CartService,
private bookingService: BookingService
  ) {}

  ngOnInit(): void {
    this.loadWishlist();
  }

  loadWishlist(): void {
    this.loading = true;
    this.wishlistService.getWishlistItems().subscribe({
      next: (items: WishlistItem[]) => {
        this.wishlistItems = items;
        // Generate and cache badges for each item
        this.itemBadges.clear();
        items.forEach(item => {
          this.itemBadges.set(item.productId, this.generateProductBadge());
        });
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading wishlist:', error);
        this.wishlistItems = [];
        this.loading = false;
      }
    });
  }

  removeFromWishlist(productId: number): void {
    this.wishlistService.removeFromWishlist(productId).subscribe({
      next: () => {
        // Remove the badge from cache when item is removed
        this.itemBadges.delete(productId);
        console.log('Item removed from wishlist');
      },
      error: (error) => {
        console.error('Error removing from wishlist:', error);
      }
    });
  }
  viewProductDetails(productId: number): void {
    this.router.navigate(['/products', productId], {
      queryParamsHandling: 'preserve'
    });
  }
addToBag(item: WishlistItem, action: { product: any; type: 'BUY' | 'RENT' } | null = null): void {
  this.productService.getProduct(item.productId).subscribe({
    next: (product) => {

      const dialogRef = this.dialog.open(AddToCartDialogComponent, {
        width: '420px',
        maxWidth: '95vw',
        panelClass: 'custom-dialog-container',
        data: {
          product,
          defaultType: action?.type
        }
      });

      dialogRef.afterClosed().subscribe(result => {
        if (result) {
          this.handleCartAction(result, product);
        }
      });

    },
    error: (err) => {
      console.error('Error loading product:', err);
    }
  });
}
handleCartAction(result: any, product: any) {
  const resolvedProduct = result?.product || product;

  if (result.type === 'BUY') {
    if (!resolvedProduct || !resolvedProduct.id) {
      console.error('Missing product data for BUY action', result);
      return;
    }

    const availability = getProductAvailability(resolvedProduct);
    if (!availability.canBuy) {
      console.error('Product is not for sale, cannot BUY', resolvedProduct);
      return;
    }

    this.cartService.addToCart(resolvedProduct, CartItemType.BUY).subscribe({
      next: () => {
        console.log('Added to cart');
        this.cartService.refreshCart(); // Refresh cart items
      },
      error: (err: any) => console.error('Error adding to cart:', err)
    });

    return;
  }

  if (result.type === 'RENT') {
    const availability = getProductAvailability(resolvedProduct);
    if (!availability.canRent) {
      console.error('Product is not for rent, cannot RENT', resolvedProduct);
      return;
    }

    const productId = result.productId || resolvedProduct?.id;
    if (!productId) {
      console.error('Missing productId for RENT action', result);
      return;
    }

    if (!result.startDate || !result.endDate) {
      console.error('Missing rent dates in RENT action', result);
      return;
    }

    const startDate = new Date(result.startDate);
    const endDate = new Date(result.endDate);

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime()) || endDate <= startDate) {
      console.error('Invalid rent dates in RENT action', result);
      return;
    }

    const request = {
      productId,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString()
    };

    this.bookingService.createBooking(request).subscribe({
      next: () => {
        console.log('Booking created');
      },
      error: (err: any) => console.error('Error creating booking:', err)
    });

    return;
  }

  console.warn('Unknown action type from AddToCartDialog:', result);
}
  

  shareWishlist(): void {
    // TODO: Implement share functionality
    console.log('Share wishlist');
  }

  generateProductBadge(): { text: string; class: string } {
    // Mock badge logic - in real app, this would come from product status
    const badges = [
      { text: 'AVAILABLE', class: 'available' },
      { text: 'LOW STOCK', class: 'low-stock' },
      { text: 'BACK IN STOCK', class: 'back-in-stock' },
      { text: 'RENT READY', class: 'rent-ready' }
    ];
    return badges[Math.floor(Math.random() * badges.length)];
  }

  getProductBadge(item: WishlistItem): { text: string; class: string } {
    return this.itemBadges.get(item.productId) || { text: 'AVAILABLE', class: 'available' };
  }
}
