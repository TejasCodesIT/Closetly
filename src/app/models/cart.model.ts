export enum CartItemType {
  BUY = 'BUY',
  RENT = 'RENT'
}



export interface CartItem {
  id: string; // unique identifier for cart item
  productId: number;
  productTitle: string;
  productBrand?: string;
  productImages: string[];
  productSalePrice?: number;
  productRentPricePerDay?: number;
  type: CartItemType;
  quantity: number;
  startDate?: string; // for rentals
  endDate?: string; // for rentals
  addedAt: string;
}

export interface AddToCartRequest {
  productId: number;
  type: CartItemType;
  quantity?: number;
  startDate?: string; // required for rentals
  endDate?: string; // required for rentals
}

export interface CartSummary {
  items: CartItem[];
  totalItems: number;
  totalValue: number;
  rentalDays?: number; // for rentals
}