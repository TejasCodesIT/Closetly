import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CartService } from '../../services/cart.service';
import { Product } from '../../models/product.model';

@Component({
  selector: 'app-cart',
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './cart.component.html',
  styleUrl: './cart.component.scss'
})
export class CartComponent implements OnInit {
  cartItems: Product[] = [];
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
      next: (items: Product[]) => {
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

  removeFromCart(productId: number): void {
    this.cartService.removeFromCart(productId).subscribe({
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

  checkout(): void {
    this.router.navigate(['/checkout']);
  }

  calculateTotals(): void {
    this.totalItems = this.cartItems.length;
    this.totalValue = this.cartItems.reduce((total, item) => total + this.getItemPrice(item), 0);
  }

  getItemPrice(item: Product): number {
    return item.buyPrice ?? item.salePrice ?? 0;
  }

  getItemTypeLabel(): string {
    return 'PURCHASE';
  }
}