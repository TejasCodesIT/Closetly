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
  productRentPricePerDay: number;
  productImages: string[];
  addedAt: string; // ISO date string
}

// Check response
export interface WishlistCheckResponse {
  inWishlist: boolean;
}