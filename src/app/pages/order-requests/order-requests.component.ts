import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

import { OrderService } from '../../services/order.service';
import { ChatService } from '../../services/chat.service';
import { CustomToastService } from '../../components/toast-container.component';

type RequestTab = 'pending' | 'approved' | 'rejected' | 'cancelled';

@Component({
  selector: 'app-order-requests',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './order-requests.component.html',
  styleUrl: './order-requests.component.scss'
})
export class OrderRequestsComponent implements OnInit {

  private isBrowser(): boolean {
    return typeof window !== 'undefined';
  }

  private readonly tabKey = 'orderRequestsTab';

  loading = false;
  tab: RequestTab = 'pending';

  orders: any[] = [];
  actionLoadingIds = new Set<number>();

  constructor(
    private orderService: OrderService,
    private chatService: ChatService,
    private toastService: CustomToastService,
    private router: Router
  ) {}

  ngOnInit(): void {
    if (this.isBrowser()) {
      const saved = localStorage.getItem(this.tabKey) as RequestTab | null;
      if (saved) this.tab = saved;
    }
    this.load();
  }

  setTab(tab: RequestTab): void {
    this.tab = tab;
    if (this.isBrowser()) {
      localStorage.setItem(this.tabKey, tab);
    }
  }

  // ✅ LOAD ORDER-BASED DATA
  load(): void {
    this.loading = true;

    this.orderService.getSellerOrders().subscribe({
      next: (orders: any[]) => {
        this.orders = orders || [];
        this.loading = false;
      },
      error: (err: any) => {
        const message = err?.error?.message || 'Failed to load orders';
        this.toastService.error(message);
        this.orders = [];
        this.loading = false;
      }
    });
  }

  // ✅ FILTER ORDERS
  get filteredOrders(): any[] {
    if (this.tab === 'pending') {
      return this.orders.filter(o => o.status === 'PLACED');
    }

    if (this.tab === 'approved') {
      return this.orders.filter(o => o.status === 'APPROVED');
    }

    if (this.tab === 'rejected') {
      return this.orders.filter(o => o.status === 'REJECTED');
    }

    if (this.tab === 'cancelled') {
      return this.orders.filter(o =>
        o.status === 'CANCELLED_BY_CUSTOMER' ||
        o.status === 'CANCELLED_BY_SELLER' ||
        o.status === 'CANCELLED'
      );
    }

    return this.orders;
  }

  // ✅ COUNTS
  get pendingCount(): number {
    return this.orders.filter(o => o.status === 'PLACED').length;
  }

  get approvedCount(): number {
    return this.orders.filter(o => o.status === 'APPROVED').length;
  }

  get rejectedCount(): number {
    return this.orders.filter(o => o.status === 'REJECTED').length;
  }

  get cancelledCount(): number {
    return this.orders.filter(o =>
      o.status === 'CANCELLED_BY_CUSTOMER' ||
      o.status === 'CANCELLED_BY_SELLER' ||
      o.status === 'CANCELLED'
    ).length;
  }

  // ✅ APPROVE ORDER
  approve(orderId: number): void {
    if (this.actionLoadingIds.has(orderId)) return;

    this.actionLoadingIds.add(orderId);

    this.orderService.approveOrder(orderId).subscribe({
      next: () => {
        this.toastService.success('Approved successfully');
        this.load();
        this.actionLoadingIds.delete(orderId);
      },
      error: (err) => {
        this.toastService.error(err?.error?.message || 'Failed to approve');
        this.actionLoadingIds.delete(orderId);
      }
    });
  }

  // ✅ REJECT ORDER
  reject(orderId: number): void {
    if (this.actionLoadingIds.has(orderId)) return;

    this.actionLoadingIds.add(orderId);

    this.orderService.rejectOrder(orderId).subscribe({
      next: () => {
        this.toastService.success('Rejected successfully');
        this.load();
        this.actionLoadingIds.delete(orderId);
      },
      error: (err) => {
        this.toastService.error(err?.error?.message || 'Failed to reject');
        this.actionLoadingIds.delete(orderId);
      }
    });
  }

  // ✅ CHECK IF CAN CHAT (approved orders only)
  canChat(order: any): boolean {
    return order.status === 'APPROVED';
  }

  // ✅ OPEN CHAT
  openChat(order: any): void {
    // Navigate to messages page with customer
    this.router.navigate(['/messages'], {
      queryParams: { customerId: order.customerId }
    });
  }

  // ✅ VIEW PRODUCT
  viewProduct(productId: number): void {
    this.router.navigate(['/product-detail', productId]);
  }

  // ✅ CHECK IF ACTION LOADING
  cancelLoadingIds = new Set<number>();
  cancelReasonMap = new Map<number, string>();
  orderCancelReasons = [
    'Change of mind',
    'Buyer requested cancellation',
    'Item unavailable',
    'Pricing error',
    'Other'
  ];

  isActionLoading(orderId: number): boolean {
    return this.actionLoadingIds.has(orderId) || this.cancelLoadingIds.has(orderId);
  }

  canCancel(order: any): boolean {
    return ['PLACED', 'APPROVED'].includes(order.status);
  }

  getCancelReason(orderId: number): string {
    return this.cancelReasonMap.get(orderId) ?? this.orderCancelReasons[0];
  }

  updateCancelReason(orderId: number, reason: string): void {
    this.cancelReasonMap.set(orderId, reason);
  }

  cancelOrder(orderId: number): void {
    if (this.cancelLoadingIds.has(orderId)) {
      return;
    }

    const reason = this.getCancelReason(orderId);
    if (!reason) {
      this.toastService.warning('Please choose a cancellation reason.');
      return;
    }

    this.cancelLoadingIds.add(orderId);

    this.orderService.cancelOrder(orderId, reason).subscribe({
      next: () => {
        this.toastService.success('Order cancelled successfully');
        this.load();
      },
      error: (err) => {
        this.toastService.error(err?.error?.message || 'Failed to cancel order');
      },
      complete: () => {
        this.cancelLoadingIds.delete(orderId);
      }
    });
  }

  // ✅ STATUS UI
  getStatusBadgeClass(status: string): string {
    switch (status) {
      case 'PLACED': return 'badge pending';
      case 'APPROVED': return 'badge approved';
      case 'REJECTED':
      case 'CANCELLED': return 'badge rejected';
      default: return 'badge';
    }
  }

  getStatusText(status: string): string {
    switch (status) {
      case 'PLACED': return '🟡 Pending';
      case 'APPROVED': return '🟢 Approved';
      case 'REJECTED': return '🔴 Rejected';
      case 'CANCELLED': return '🔴 Cancelled';
      default: return status;
    }
  }
}