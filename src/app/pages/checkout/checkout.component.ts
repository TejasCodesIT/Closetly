import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { CartService } from '../../services/cart.service';
import { OrderService } from '../../services/order.service';
import { ToastService } from '../../services/toast.service';
import { Product } from '../../models/product.model';
import { Order } from '../../models/order.model';
import { getErrorMessage } from '../../utils/error.utils';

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
    private toast: ToastService,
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
      next: (orders: Order[]) => {
        // Store purchased orders for chat access (product detail shows "Chat with Seller")
        try {
          const existingRaw = localStorage.getItem('closetly_purchased_orders_v1');
          const existing = existingRaw ? JSON.parse(existingRaw) : [];
          const mapped = (orders ?? []).map(o => ({
            productId: o.product?.id,
            orderId: o.id
          })).filter(x => typeof x.productId === 'number');

          const merged = [
            ...(Array.isArray(existing) ? existing : []),
            ...mapped
          ].reduce((acc: Array<{ productId: number; orderId: number }>, item) => {
            // Replace by productId (latest order wins)
            const filtered = acc.filter(x => x.productId !== item.productId);
            filtered.push(item);
            return filtered;
          }, []);

          localStorage.setItem('closetly_purchased_orders_v1', JSON.stringify(merged));
        } catch (e) {
          console.warn('Could not persist purchased orders for chat:', e);
        }

        this.cartService.clearCart().subscribe(() => {
          this.loading = false;
          this.toast.success('Order placed successfully!');
          this.router.navigate(['/user-dashboard']);
        });
      },
      error: (err) => {
        this.loading = false;
        this.toast.error(getErrorMessage(err, 'Could not place order. Please try again.'));
      }
    });
  }
}

