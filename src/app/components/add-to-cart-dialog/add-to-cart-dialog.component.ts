import { Component, Inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-add-to-cart-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule, MatButtonModule],
  templateUrl: './add-to-cart-dialog.component.html',
  styleUrl: './add-to-cart-dialog.component.scss'
})
export class AddToCartDialogComponent implements OnInit {
  selectedType: 'BUY' | 'RENT' = 'BUY';
  selectedSize: string | null = null;
  startDate: string = '';
  endDate: string = '';
  minDate: string = '';
  dateError: string = '';
  
  buyPrice: number = 0;
  rentPricePerDay: number = 0;
  calculatedRentTotal: number = 0;

  product: any = null;

  constructor(
    public dialogRef: MatDialogRef<AddToCartDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    console.log('Dialog Data Received:', this.data);
  }

  ngOnInit(): void {
    try {
      this.product = this.data?.product || null;
      this.selectedSize = this.data?.selectedSize || null;

      console.log('Product Object:', this.product);
      console.log('Product Keys:', this.product ? Object.keys(this.product) : []);

      // Try multiple field names for pricing
      this.buyPrice = this.getBuyPrice();
      this.rentPricePerDay = this.getRentPrice();

      console.log('Buy Price:', this.buyPrice);
      console.log('Rent Price Per Day:', this.rentPricePerDay);

      this.setMinDate();
      this.selectedType = this.data?.defaultType || 'BUY';
    } catch (error) {
      console.error('AddToCartDialog ngOnInit error:', error);
    }
  }

  setMinDate(): void {
    const today = new Date();
    this.minDate = today.toISOString().split('T')[0];
  }

  selectType(type: 'BUY' | 'RENT'): void {
    this.selectedType = type;
    this.dateError = '';
    this.startDate = '';
    this.endDate = '';
    this.calculatedRentTotal = 0;
  }

  validateDates(): boolean {
    if (!this.startDate || !this.endDate) {
      this.dateError = 'Please select both start and end dates';
      return false;
    }

    const start = new Date(this.startDate);
    const end = new Date(this.endDate);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      this.dateError = 'Invalid date format';
      return false;
    }

    if (end <= start) {
      this.dateError = 'End date must be after start date';
      return false;
    }

    this.dateError = '';
    return true;
  }

  calculateRentPrice(): void {
    if (!this.startDate || !this.endDate || this.rentPricePerDay <= 0) {
      this.calculatedRentTotal = 0;
      return;
    }

    try {
      const start = new Date(this.startDate);
      const end = new Date(this.endDate);
      const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));

      if (days > 0) {
        this.calculatedRentTotal = this.rentPricePerDay * days;
      }
    } catch (error) {
      console.error('Error calculating rent price:', error);
      this.calculatedRentTotal = 0;
    }
  }

  onStartDateChange(): void {
    this.calculateRentPrice();
    this.validateDates();
  }

  onEndDateChange(): void {
    this.calculateRentPrice();
    this.validateDates();
  }

  isAddToBagDisabled(): boolean {
    if (this.selectedType === 'RENT') {
      return !this.startDate || !this.endDate || !!this.dateError;
    }
    return false;
  }

  getDaysCount(): number {
    if (!this.startDate || !this.endDate) return 0;
    try {
      const start = new Date(this.startDate);
      const end = new Date(this.endDate);
      return Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    } catch (error) {
      console.error('Error calculating days:', error);
      return 0;
    }
  }

  // Get Buy Price - Try multiple field names
  getBuyPrice(): number {
    if (!this.product) return 0;

    return (
      this.product?.buyPrice ||
      this.product?.salePrice ||
      this.product?.price ||
      this.product?.amount ||
      this.product?.cost ||
      this.product?.sellingPrice ||
      0
    );
  }

  // Get Rent Price - Try multiple field names
  getRentPrice(): number {
    if (!this.product) return 0;

    return (
      this.product?.rentPricePerDay ||
      this.product?.rentalPrice ||
      this.product?.dailyRentPrice ||
      this.product?.rentPrice ||
      this.product?.pricePerDay ||
      0
    );
  }

  // Get Product Image - Try multiple field names
  getProductImage(): string {
    try {
      if (!this.product) return 'https://via.placeholder.com/80x100';

      return (
        this.product?.images?.[0] ||
        this.product?.image ||
        this.product?.imageUrl ||
        this.product?.mainImage ||
        this.product?.productImage ||
        this.product?.photo ||
        this.product?.thumbnail ||
        'https://via.placeholder.com/80x100'
      );
    } catch (error) {
      console.error('Error getting product image:', error);
      return 'https://via.placeholder.com/80x100';
    }
  }

  // Get Product Name - Try multiple field names
  getProductName(): string {
    try {
      return (
        this.product?.title ||
        this.product?.name ||
        this.product?.productName ||
        this.product?.itemName ||
        this.product?.description ||
        'Product'
      );
    } catch (error) {
      console.error('Error getting product name:', error);
      return 'Product';
    }
  }

  // Get Display Price
  getDisplayPrice(): number {
    try {
      if (this.selectedType === 'BUY') {
        return this.buyPrice || 0;
      } else {
        return this.calculatedRentTotal || (this.rentPricePerDay * 1) || 0;
      }
    } catch (error) {
      console.error('Error getting display price:', error);
      return 0;
    }
  }

  addToBag(): void {
    try {
      if (!this.product) {
        console.warn('AddToCartDialog: Product is null');
        return;
      }

      if (this.selectedType === 'BUY') {
        this.dialogRef.close({
          type: 'BUY',
          productId: this.product.id || this.product.productId,
          size: this.selectedSize,
          quantity: 1,
          price: this.buyPrice
        });
      } else {
        if (!this.validateDates()) {
          return;
        }

        this.dialogRef.close({
          type: 'RENT',
          productId: this.product.id || this.product.productId,
          size: this.selectedSize,
          startDate: new Date(this.startDate),
          endDate: new Date(this.endDate),
          price: this.calculatedRentTotal
        });
      }
    } catch (error) {
      console.error('Error in addToBag:', error);
    }
  }

  closeDialog(): void {
    this.dialogRef.close(null);
  }
}