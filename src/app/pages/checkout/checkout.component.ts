import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { CartService } from '../../services/cart.service';
import { OrderService } from '../../services/order.service';
import { ToastService } from '../../services/toast.service';
import { CartItem, CartItemType } from '../../models/cart.model';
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
  items: CartItem[] = [];
  loading = false;

  constructor(
    private cartService: CartService,
    private orderService: OrderService,
    private toast: ToastService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadCartItems();
  }

  loadCartItems(): void {
    this.cartService.getCartItems().subscribe({
      next: (items) => {
        this.items = items;
      },
      error: (error) => {
        console.error('Error loading cart items:', error);
        this.items = [];
      }
    });
  }

  remove(cartItemId: string): void {
    this.cartService.removeFromCart(cartItemId).subscribe({
      next: () => {
        this.loadCartItems(); // Refresh cart items
      },
      error: (error) => {
        console.error('Error removing item:', error);
        this.toast.error('Failed to remove item from cart');
      }
    });
  }

  getItemPrice(item: CartItem): number {
  if (!item.product) return 0;

  const type = (item.type || '').toUpperCase();

  if (type === 'BUY') {
    return item.product.buyPrice ?? item.product.salePrice ?? 0;
  }

  if (type === 'RENT') {
    if (!item.startDate || !item.endDate || !item.product.rentPricePerDay) {
      return 0;
    }

    const start = new Date(item.startDate);
    const end = new Date(item.endDate);
    const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));

    return days > 0 ? item.product.rentPricePerDay * days : 0;
  }

  return 0;
}

  getRentalDays(item: CartItem): number {
  const type = (item.type || '').toUpperCase();

  if (type !== 'RENT' || !item.startDate || !item.endDate) {
    return 0;
  }

  const start = new Date(item.startDate);
  const end = new Date(item.endDate);

  return Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
}

  getItemTypeLabel(item: CartItem): string {
    const type = (item.type || '').toString().toUpperCase();
    return type === CartItemType.RENT ? 'RENT' : 'BUY';
  }

  getTotal(): number {
    return this.items.reduce((sum, item) => sum + this.getItemPrice(item), 0);
  }

  placeOrder(): void {
    if (this.items.length === 0 || this.loading) return;
    this.loading = true;

    // For now, create orders for BUY items only
    // RENT items would need different handling (booking creation)
    const buyItems = this.items.filter(item => (item.type || '').toUpperCase() === 'BUY');

    if (buyItems.length === 0) {
      this.toast.error('No items available for purchase');
      this.loading = false;
      return;
    }

    const requests = buyItems.map(item => this.orderService.createOrder(item.product.id));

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

