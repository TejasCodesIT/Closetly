// Request DTO
export interface AddToWishlistRequest {
  productId: number;
}

// Response DTO
export interface WishlistItem {
  id: number;
  userId: number;
  productId: number;
  productTitle: string;
  productDescription: string;
  productBrand: string;
  productSalePrice: number;
  productRentPrice: number;
  productImages: string[];
  productType?: 'RENT' | 'BUY' | 'BOTH';
  isForSale: boolean;
  isForRent: boolean;
  addedAt: string; // ISO date string
}

// Check response
export interface WishlistCheckResponse {
  inWishlist: boolean;
}