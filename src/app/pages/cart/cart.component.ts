import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CartService } from '../../services/cart.service';
import { CartItem, CartItemType } from '../../models/cart.model';

@Component({
  selector: 'app-cart',
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './cart.component.html',
  styleUrl: './cart.component.scss'
})
export class CartComponent implements OnInit {
  cartItems: CartItem[] = [];
  loading = false;
  totalValue = 0;
  totalItems = 0;

  constructor(
    private cartService: CartService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadCart();
  }

  loadCart(): void {
    this.loading = true;
    this.cartService.getCartItems().subscribe({
      next: (items: CartItem[]) => {
        this.cartItems = items;
        this.calculateTotals();
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading cart:', error);
        this.cartItems = [];
        this.loading = false;
      }
    });
  }

  removeFromCart(cartItemId: string): void {
    this.cartService.removeFromCart(cartItemId).subscribe({
      next: () => {
        this.loadCart();
      },
      error: (error) => {
        console.error('Error removing item from cart:', error);
      }
    });
  }

  clearCart(): void {
    this.cartService.clearCart().subscribe({
      next: () => {
        this.cartItems = [];
        this.calculateTotals();
      },
      error: (error) => {
        console.error('Error clearing cart:', error);
      }
    });
  }

  calculateTotals(): void {
    this.totalItems = this.cartItems.length;
    this.totalValue = this.cartItems.reduce((total, item) => total + this.getItemPrice(item), 0);
  }

  checkout(): void {
    this.router.navigate(['/checkout']);
  }

  getRentalDays(item: CartItem): number {
    if (item.type !== 'RENT' || !item.startDate || !item.endDate) {
      return 0;
    }

    const start = new Date(item.startDate);
    const end = new Date(item.endDate);
    return Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  }

  getItemPrice(item: CartItem): number {
    if (!item.product) return 0;
    const type = (item.type as string)?.toUpperCase?.() || '';

    if (type === CartItemType.BUY) {
      return item.product.buyPrice ?? item.product.salePrice ?? 0;
    } else if (type === CartItemType.RENT) {
      if (!item.startDate || !item.endDate || !item.product.rentPrice) {
        return 0;
      }

      const start = new Date(item.startDate);
      const end = new Date(item.endDate);
      const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));

      return days > 0 ? item.product.rentPrice * days : 0;
    }

    return 0;
  }

  getItemTypeLabel(item: CartItem): string {
    const type = (item.type as string)?.toUpperCase?.() || '';
    if (type === CartItemType.RENT) {
      return 'RENT';
    }
    return 'BUY';
  }
  goToWishlist() {
  this.router.navigate(['/wishlist']);
}
}