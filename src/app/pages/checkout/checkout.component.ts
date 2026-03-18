import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { CartService } from '../../services/cart.service';
import { OrderService } from '../../services/order.service';
import { Product } from '../../models/product.model';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './checkout.component.html',
  styleUrl: './checkout.component.scss'
})
export class CheckoutComponent implements OnInit {
  items: Product[] = [];
  loading = false;

  constructor(
    private cartService: CartService,
    private orderService: OrderService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.cartService.getCartItems().subscribe(items => {
      this.items = items;
    });
  }

  remove(productId: number): void {
    this.cartService.removeFromCart(productId).subscribe(() => {
      this.cartService.getCartItems().subscribe(items => (this.items = items));
    });
  }

  getItemPrice(product: Product): number {
    return product.buyPrice ?? product.salePrice ?? 0;
  }

  getTotal(): number {
    return this.items.reduce((sum, p) => sum + this.getItemPrice(p), 0);
  }

  placeOrder(): void {
    if (this.items.length === 0 || this.loading) return;
    this.loading = true;

    const requests = this.items.map(p => this.orderService.createOrder(p.id));

    forkJoin(requests).subscribe({
      next: () => {
        this.cartService.clearCart().subscribe(() => {
          this.loading = false;
          alert('Order placed successfully!');
          this.router.navigate(['/user-dashboard']);
        });
      },
      error: (err) => {
        console.error('Error placing order:', err);
        this.loading = false;
        alert('Could not place order. Please try again.');
      }
    });
  }
}

