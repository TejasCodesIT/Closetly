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

  // Expose enum to template
  CartItemType = CartItemType;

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
        // Cart service will update the subject automatically
        this.loadCart(); // Reload to get updated data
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

  checkout(): void {
    this.loading = true;
    this.cartService.checkoutCart().subscribe({
      next: (result) => {
        this.loading = false;
        if (result.success) {
          // Redirect to orders/bookings page
          this.router.navigate(['/user-dashboard']);
        }
      },
      error: (error) => {
        console.error('Error during checkout:', error);
        this.loading = false;
      }
    });
  }

  calculateTotals(): void {
    this.totalItems = this.cartItems.reduce((total, item) => total + item.quantity, 0);
    this.totalValue = this.cartItems.reduce((total, item) => {
      const price = item.type === CartItemType.RENT ? item.productRentPricePerDay || 0 : item.productSalePrice || 0;
      return total + (price * item.quantity);
    }, 0);
  }

  getItemPrice(item: CartItem): number {
    return item.type === CartItemType.RENT ? item.productRentPricePerDay || 0 : item.productSalePrice || 0;
  }

  getItemTypeLabel(item: CartItem): string {
    return item.type === CartItemType.RENT ? 'RENTAL' : 'PURCHASE';
  }

  getRentalDuration(item: CartItem): string {
    if (item.type === CartItemType.RENT && item.startDate && item.endDate) {
      const start = new Date(item.startDate);
      const end = new Date(item.endDate);
      const diffTime = Math.abs(end.getTime() - start.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return `${diffDays} day${diffDays > 1 ? 's' : ''}`;
    }
    return '';
  }
}