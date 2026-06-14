import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

import { OrderService } from '../../services/order.service';
import { ChatService } from '../../services/chat.service';
import { CustomToastService } from '../../components/toast-container.component';
import { Order } from '../../models/order.model';

type OrderTab = 'all' | 'placed' | 'approved' | 'delivered' | 'rejected' | 'cancelled';

@Component({
  selector: 'app-my-orders',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './my-orders.component.html',
  styleUrl: './my-orders.component.scss'
})
export class MyOrdersComponent implements OnInit {

  private isBrowser(): boolean {
    return typeof window !== 'undefined';
  }

  private readonly tabKey = 'myOrdersTab';

  loading = false;
  tab: OrderTab = 'all';

  orders: Order[] = [];
  currentPage = 0;
  pageSize = 20;
  totalPages = 0;

  constructor(
    private orderService: OrderService,
    private chatService: ChatService,
    private toastService: CustomToastService,
    private router: Router
  ) {}

  ngOnInit(): void {
    if (this.isBrowser()) {
      const saved = localStorage.getItem(this.tabKey) as OrderTab | null;
      if (saved) this.tab = saved;
    }
    this.load(0, this.pageSize);
  }

  setTab(tab: OrderTab): void {
    this.tab = tab;
    if (this.isBrowser()) {
      localStorage.setItem(this.tabKey, tab);
    }
    this.load(0, this.pageSize); // Reload data when tab changes
  }

  // ✅ FIXED PAGINATION HANDLING
  load(page = 0, size = 20): void {
    this.loading = true;

    // Determine status filter based on tab
    let status: string | undefined;
    if (this.tab === 'cancelled') {
      status = 'CANCELLED';
    } else if (this.tab !== 'all') {
      // For specific tabs, we still filter locally but could use API filtering in future
      status = undefined;
    }

    this.orderService.getMyOrders(page, size, status).subscribe({
      next: (res: any) => {
        this.orders = res.content || [];
        this.totalPages = res.totalPages || 0;
        this.currentPage = res.page || page;
        this.loading = false;
      },
      error: (err) => {
        const message = err?.error?.message || 'Failed to load orders';
        this.toastService.error(message);
        this.orders = [];
        this.loading = false;
      }
    });
  }

  // ✅ FILTER LOGIC
  get filteredOrders(): Order[] {
    if (this.tab === 'all') return this.orders;

    if (this.tab === 'placed') {
      return this.orders.filter(o => o.status === 'PLACED');
    }

    if (this.tab === 'approved') {
      return this.orders.filter(o => o.status === 'APPROVED');
    }

    if (this.tab === 'delivered') {
      return this.orders.filter(o => o.status === 'DELIVERED');
    }

    if (this.tab === 'rejected') {
      return this.orders.filter(o => o.status === 'REJECTED');
    }

    if (this.tab === 'cancelled') {
      // Data is already filtered by API for cancelled status
      return this.orders;
    }

    return this.orders;
  }

  // ✅ STATUS UI
  getStatusBadgeClass(status: string): string {
    switch (status) {
      case 'PLACED': return 'badge pending';
      case 'APPROVED': return 'badge approved';
      case 'DELIVERED': return 'badge delivered';
      case 'REJECTED': return 'badge rejected';
      case 'CANCELLED':
      case 'CANCELLED_BY_CUSTOMER':
      case 'CANCELLED_BY_SELLER': return 'badge cancelled';
      default: return 'badge';
    }
  }

  getStatusText(status: string): string {
    switch (status) {
      case 'PLACED': return 'Pending';
      case 'APPROVED': return 'Approved';
      case 'DELIVERED': return 'Delivered';
      case 'REJECTED': return 'Rejected';
      case 'CANCELLED': return 'Cancelled';
      case 'CANCELLED_BY_CUSTOMER': return 'Cancelled by Customer';
      case 'CANCELLED_BY_SELLER': return 'Cancelled by Seller';
      default: return status;
    }
  }

  cancelLoadingIds = new Set<number>();
  cancelReasonMap = new Map<number, string>();
  orderCancelReasons = [
    'Change of mind',
    'Incorrect order placed',
    'Found a better option',
    'Need a different size',
    'Other'
  ];

  // ✅ SAFE CHAT LOGIC
  canChat(order: Order): boolean {
    return (order.status === 'APPROVED' || order.status === 'DELIVERED')
      && order.orderItems?.length > 0;
  }

  isCancelled(order: Order): boolean {
    return ['CANCELLED', 'CANCELLED_BY_CUSTOMER', 'CANCELLED_BY_SELLER'].includes(order.status);
  }

  getCancelledByText(order: Order): string {
    if (order.cancelledBy === 'CUSTOMER') return 'You (Customer)';
    if (order.cancelledBy === 'SELLER') return order.sellerName || 'Seller';
    return 'Unknown';
  }

  canCancel(order: Order): boolean {
    return ['PLACED', 'APPROVED'].includes(order.status);
  }

  updateCancelReason(orderId: number, reason: string): void {
    this.cancelReasonMap.set(orderId, reason);
  }

  getCancelReason(orderId: number): string {
    return this.cancelReasonMap.get(orderId) ?? this.orderCancelReasons[0];
  }

  isCancelLoading(orderId: number): boolean {
    return this.cancelLoadingIds.has(orderId);
  }

  cancelOrder(order: Order): void {
    if (this.isCancelLoading(order.id)) {
      return;
    }

    const reason = this.getCancelReason(order.id);
    if (!reason) {
      this.toastService.warning('Please select a cancellation reason.');
      return;
    }

    this.cancelLoadingIds.add(order.id);

    this.orderService.cancelOrder(order.id, reason).subscribe({
      next: () => {
        this.toastService.success('Order cancelled successfully');
        this.load(this.currentPage, this.pageSize);
      },
      error: (err) => {
        this.toastService.error(err?.error?.message || 'Failed to cancel order');
      },
      complete: () => {
        this.cancelLoadingIds.delete(order.id);
      }
    });
  }

  openChat(order: Order): void {
    if (!this.canChat(order)) return;

    const firstItem = order.orderItems?.[0];

    if (!firstItem) {
      this.toastService.error('No product found for this order');
      return;
    }

    const request = {
      productId: firstItem.productId,
      orderId: order.id
    };

    this.chatService.createOrGetChatRoom(request).subscribe({
      next: (room: { id: number }) => {
        this.router.navigate(['/messages'], {
          queryParams: { roomId: room.id }
        });
      },
      error: (err) => {
        this.toastService.error(err?.error?.message || 'Chat failed');
      }
    });
  }

  viewProduct(productId: number): void {
    this.router.navigate(['/products', productId], {
      queryParamsHandling: 'preserve'
    });
  }

  // ✅ PAGINATION CONTROLS
  nextPage(): void {
    if (this.currentPage < this.totalPages - 1) {
      this.load(this.currentPage + 1, this.pageSize);
    }
  }

  prevPage(): void {
    if (this.currentPage > 0) {
      this.load(this.currentPage - 1, this.pageSize);
    }
  }
}