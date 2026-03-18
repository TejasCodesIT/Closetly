import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { WishlistService } from '../../services/wishlist.service';
import { WishlistItem } from '../../models/wishlist.model';
import { AddToCartDialogComponent } from '../../components/add-to-cart-dialog/add-to-cart-dialog.component';
import { ProductCardComponent } from '../../components/product-card/product-card.component';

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

  constructor(
    private wishlistService: WishlistService,
    private router: Router,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.loadWishlist();
  }

  mapToProduct(item: WishlistItem): any {
  return {
    id: item.productId,
    title: item.productTitle,
    images: item.productImages || [],
    brand: item.productBrand,
    isForSale: !!item.productSalePrice,
    isForRent: !!item.productRentPricePerDay,
    salePrice: item.productSalePrice,
    rentPricePerDay: item.productRentPricePerDay
  };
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
    this.router.navigate(['/products', productId]);
  }

  addToBag(item: WishlistItem): void {
    const dialogRef = this.dialog.open(AddToCartDialogComponent, {
      width: '500px',
      data: { product: item }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        // Item was successfully added to cart
        console.log('Item added to cart:', result);
        // Could show a success message or navigate to cart
        // this.router.navigate(['/cart']);
      }
    });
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

  getRentPrice(item: WishlistItem): string {
    return item.productRentPricePerDay ? `$${item.productRentPricePerDay}` : 'N/A';
  }

  getBuyPrice(item: WishlistItem): string {
    return item.productSalePrice ? `$${item.productSalePrice}` : 'N/A';
  }
}
