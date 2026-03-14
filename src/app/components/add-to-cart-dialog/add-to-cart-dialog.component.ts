import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { CartService } from '../../services/cart.service';
import { AddToCartRequest, CartItemType } from '../../models/cart.model';
import { Product } from '../../models/product.model';

@Component({
  selector: 'app-add-to-cart-dialog',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatSelectModule,
    MatDatepickerModule,
    MatNativeDateModule
  ],
  templateUrl: './add-to-cart-dialog.component.html',
  styles: [`
    .dialog-container {
      min-width: 400px;
      max-width: 500px;
    }

    .product-info {
      display: flex;
      gap: 16px;
      margin-bottom: 24px;
      padding-bottom: 16px;
      border-bottom: 1px solid #e0e0e0;
    }

    .product-image {
      width: 80px;
      height: 100px;
      object-fit: cover;
      border-radius: 4px;
    }

    .product-details {
      flex: 1;

      h3 {
        margin: 0 0 4px 0;
        font-size: 18px;
        font-weight: 600;
      }

      .brand {
        margin: 0 0 8px 0;
        font-size: 12px;
        color: #666;
        text-transform: uppercase;
        letter-spacing: 1px;
      }

      .price {
        margin: 4px 0;
        font-size: 14px;
        font-weight: 500;
      }
    }

    .cart-form {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .full-width {
      width: 100%;
    }

    .rental-dates {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
    }

    .date-field, .quantity-field {
      width: 100%;
    }

    mat-dialog-actions {
      padding: 16px 24px 24px 24px;
    }
  `]
})
export class AddToCartDialogComponent {
  selectedType: CartItemType = CartItemType.BUY;
  startDate: Date | null = null;
  endDate: Date | null = null;
  quantity: number = 1;
  minDate: Date = new Date();
  maxDate: Date = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000); // 90 days from now

  // Expose enum to template
  CartItemType = CartItemType;

  constructor(
    public dialogRef: MatDialogRef<AddToCartDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { product: Product },
    private cartService: CartService
  ) {
    // Set default type based on available options
    if (data.product.salePrice) {
      this.selectedType = CartItemType.BUY;
    } else if (data.product.rentPricePerDay) {
      this.selectedType = CartItemType.RENT;
    }
  }

  onTypeChange(): void {
    // Reset dates when switching types
    if (this.selectedType === CartItemType.BUY) {
      this.startDate = null;
      this.endDate = null;
    }
  }

  isValid(): boolean {
    if (this.selectedType === CartItemType.RENT) {
      return !!(this.startDate && this.endDate && this.startDate < this.endDate);
    }
    return this.quantity > 0;
  }

  onAddToCart(): void {
    if (!this.isValid()) return;

    const request: AddToCartRequest = {
      productId: this.data.product.id,
      type: this.selectedType,
      quantity: this.selectedType === CartItemType.BUY ? this.quantity : 1,
      startDate: this.selectedType === CartItemType.RENT && this.startDate ? this.startDate.toISOString().split('T')[0] : undefined,
      endDate: this.selectedType === CartItemType.RENT && this.endDate ? this.endDate.toISOString().split('T')[0] : undefined
    };

    this.cartService.addToCart(request).subscribe({
      next: (item) => {
        this.dialogRef.close(item);
      },
      error: (error) => {
        console.error('Error adding to cart:', error);
        // Could show error message here
      }
    });
  }

  onCancel(): void {
    this.dialogRef.close();
  }
}