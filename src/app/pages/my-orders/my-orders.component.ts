import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

import { OrderService } from '../../services/order.service';
import { ChatService } from '../../services/chat.service';
import { Order } from '../../models/order.model';

type OrderTab = 'all' | 'placed' | 'approved' | 'rejected' | 'delivered';

@Component({
  selector: 'app-my-orders',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './my-orders.component.html',
  styleUrl: './my-orders.component.scss'
})
export class MyOrdersComponent implements OnInit {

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
    private router: Router
  ) {}

  ngOnInit(): void {
    const saved = localStorage.getItem(this.tabKey) as OrderTab | null;
    if (saved) this.tab = saved;
    this.load(0, this.pageSize);
  }

  setTab(tab: OrderTab): void {
    this.tab = tab;
    localStorage.setItem(this.tabKey, tab);
  }

  // ✅ FIXED PAGINATION HANDLING
  load(page = 0, size = 20): void {
    this.loading = true;

    this.orderService.getMyOrders(page, size).subscribe({
      next: (res: any) => {
        this.orders = res.content || [];
        this.totalPages = res.totalPages || 0;
        this.currentPage = res.page || page;
        this.loading = false;
      },
      error: (err) => {
        const message = err?.error?.message || 'Failed to load orders';
        alert(message);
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

    if (this.tab === 'rejected') {
      return this.orders.filter(o =>
        o.status === 'REJECTED' || o.status === 'CANCELLED'
      );
    }

    if (this.tab === 'delivered') {
      return this.orders.filter(o => o.status === 'DELIVERED');
    }

    return this.orders;
  }

  // ✅ STATUS UI
  getStatusBadgeClass(status: string): string {
    switch (status) {
      case 'PLACED': return 'badge pending';
      case 'APPROVED': return 'badge approved';
      case 'DELIVERED': return 'badge delivered';
      case 'REJECTED':
      case 'CANCELLED': return 'badge rejected';
      default: return 'badge';
    }
  }

  getStatusText(status: string): string {
    switch (status) {
      case 'PLACED': return '🟡 Pending';
      case 'APPROVED': return '🟢 Approved';
      case 'DELIVERED': return '📦 Delivered';
      case 'REJECTED': return '🔴 Rejected';
      case 'CANCELLED': return '🔴 Cancelled';
      default: return status;
    }
  }

  // ✅ SAFE CHAT LOGIC
  canChat(order: Order): boolean {
    return (order.status === 'APPROVED' || order.status === 'DELIVERED')
      && order.orderItems?.length > 0;
  }

  openChat(order: Order): void {
    if (!this.canChat(order)) return;

    const firstItem = order.orderItems?.[0];

    if (!firstItem) {
      alert('No product found for this order');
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
        alert(err?.error?.message || 'Chat failed');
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