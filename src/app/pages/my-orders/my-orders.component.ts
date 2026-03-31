import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

import { OrderService } from '../../services/order.service';
import { ChatService } from '../../services/chat.service';
import { Order } from '../../models/order.model';

type OrderTab = 'all' | 'placed' | 'approved' | 'rejected';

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
  actionLoadingIds = new Set<number>();

  constructor(
    private orderService: OrderService,
    private chatService: ChatService,
    private router: Router
  ) {}

  ngOnInit(): void {
    const saved = localStorage.getItem(this.tabKey) as OrderTab | null;
    if (saved) this.tab = saved;
    this.load();
  }

  setTab(tab: OrderTab): void {
    this.tab = tab;
    localStorage.setItem(this.tabKey, tab);
  }

  load(): void {
    this.loading = true;
    this.orderService.getCustomerOrders().subscribe({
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
    if (this.tab === 'all') return this.orders;
    if (this.tab === 'placed') return this.orders.filter(o => o.status === 'PLACED');
    if (this.tab === 'approved') return this.orders.filter(o => o.status === 'APPROVED');
    if (this.tab === 'rejected') return this.orders.filter(o => o.status === 'REJECTED' || o.status === 'CANCELLED');
    return this.orders;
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
}
