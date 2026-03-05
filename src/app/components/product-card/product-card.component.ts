import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Product } from '../../models/product.model';

@Component({
  selector: 'app-product-card',
  templateUrl: './product-card.component.html',
  styleUrls: ['./product-card.component.scss'],
  standalone: true,
  imports: [CommonModule, RouterLink]
})
export class ProductCardComponent {
  @Input() product!: Product;

  get displayPrice(): string {
    if (this.product.isForSale && this.product.salePrice) {
      return `$${this.product.salePrice}`;
    } else if (this.product.isForRent && this.product.rentPricePerDay) {
      return `$${this.product.rentPricePerDay}/day`;
    }
    return 'N/A';
  }
}
