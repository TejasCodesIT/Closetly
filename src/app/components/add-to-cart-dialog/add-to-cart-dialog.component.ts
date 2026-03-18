import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { CartService } from '../../services/cart.service';
import { Product } from '../../models/product.model';

@Component({
  selector: 'app-add-to-cart-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule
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

    mat-dialog-actions {
      padding: 16px 24px 24px 24px;
    }
  `]
})
export class AddToCartDialogComponent {
  constructor(
    public dialogRef: MatDialogRef<AddToCartDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { product: Product },
    private cartService: CartService
  ) {}

  onAddToCart(): void {
    this.cartService.addToCart(this.data.product).subscribe({
      next: () => {
        this.dialogRef.close(true);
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