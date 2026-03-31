import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

import { OrderService } from '../../services/order.service';
import { ChatService } from '../../services/chat.service';
import { Order } from '../../models/order.model';

type RequestTab = 'pending' | 'approved' | 'rejected';

@Component({
  selector: 'app-order-requests',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './order-requests.component.html',
  styleUrl: './order-requests.component.scss'
})
export class OrderRequestsComponent implements OnInit {
  private readonly tabKey = 'orderRequestsTab';

  loading = false;
  tab: RequestTab = 'pending';
  orders: Order[] = [];
  actionLoadingIds = new Set<number>();

  constructor(
    private orderService: OrderService,
    private chatService: ChatService,
    private router: Router
  ) {}

  ngOnInit(): void {
    const saved = localStorage.getItem(this.tabKey) as RequestTab | null;
    if (saved) this.tab = saved;
    this.load();
  }

  setTab(tab: RequestTab): void {
    this.tab = tab;
    localStorage.setItem(this.tabKey, tab);
  }

  load(): void {
    this.loading = true;
    this.orderService.getSellerOrders().subscribe({
      next: (orders) => {
        this.orders = orders.sort((a, b) => b.id - a.id); // Newest first
        this.loading = false;
      },
      error: () => {
        this.orders = [];
        this.loading = false;
      }
    });
  }

  get filteredOrders(): Order[] {
    if (this.tab === 'pending') return this.orders.filter(o => o.status === 'PLACED');
    if (this.tab === 'approved') return this.orders.filter(o => o.status === 'APPROVED');
    if (this.tab === 'rejected') return this.orders.filter(o => o.status === 'REJECTED' || o.status === 'CANCELLED');
    return this.orders;
  }

  get pendingCount(): number {
    return this.orders.filter(o => o.status === 'PLACED').length;
  }

  get approvedCount(): number {
    return this.orders.filter(o => o.status === 'APPROVED').length;
  }

  get rejectedCount(): number {
    return this.orders.filter(o => o.status === 'REJECTED' || o.status === 'CANCELLED').length;
  }

  approve(orderId: number): void {
    if (this.actionLoadingIds.has(orderId)) return;

    this.actionLoadingIds.add(orderId);
    this.orderService.approveOrder(orderId).subscribe({
      next: (updatedOrder) => {
        // Update the order in the list
        const index = this.orders.findIndex(o => o.id === orderId);
        if (index !== -1) {
          this.orders[index] = updatedOrder;
        }
        this.actionLoadingIds.delete(orderId);
      },
      error: (err) => {
        console.error('Failed to approve order:', err);
        this.actionLoadingIds.delete(orderId);
      }
    });
  }

  reject(orderId: number): void {
    if (this.actionLoadingIds.has(orderId)) return;

    this.actionLoadingIds.add(orderId);
    this.orderService.rejectOrder(orderId).subscribe({
      next: (updatedOrder) => {
        // Update the order in the list
        const index = this.orders.findIndex(o => o.id === orderId);
        if (index !== -1) {
          this.orders[index] = updatedOrder;
        }
        this.actionLoadingIds.delete(orderId);
      },
      error: (err) => {
        console.error('Failed to reject order:', err);
        this.actionLoadingIds.delete(orderId);
      }
    });
  }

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

  canChat(order: Order): boolean {
    return order.status === 'APPROVED';
  }

  openChat(order: Order): void {
    if (!this.canChat(order)) return;

    // Create or get chat room for this order
    const request = {
      productId: order.orderItems[0]?.productId, // Use first product
      orderId: order.id
    };

    this.chatService.createOrGetChatRoom(request).subscribe({
      next: (room: { id: number }) => {
        this.router.navigate(['/messages'], {
          queryParams: { roomId: room.id }
        });
      },
      error: (err: any) => {
        console.error('Failed to create chat room:', err);
      }
    });
  }

  viewProduct(productId: number): void {
    this.router.navigate(['/products', productId]);
  }

  isActionLoading(orderId: number): boolean {
    return this.actionLoadingIds.has(orderId);
  }
}
