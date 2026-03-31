export interface Seller {
  id: number;
  name: string;
  status: string;
  location: string;
  comment?: string;
  avatar?: string;
  badge?: string;
  quote?: string;
}

export interface Product {
  id: number;
  title: string;
  description?: string;
  brand?: string;
  category?: string;
  size?: string;
  condition?: string;
  /**
   * Preferred field for UI logic.
   * If backend doesn't send it yet, UI may infer it from `isForRent` / `isForSale`.
   */
  productType?: 'RENT' | 'BUY' | 'BOTH';
  rentPricePerDay?: number;
  buyPrice?: number;

  // Backwards-compatible fields used in existing UI/API payloads
  salePrice?: number;
  isForSale: boolean;
  isForRent: boolean;
  quantity: number;
  sellerId: number;
  images?: string[];
  latitude?: number;
  longitude?: number;
  city?: string;
  address?: string;
  state?: string;
  rentalStart?: string;
  rentalEnd?: string;
  rentalDuration?: number;
  seller?: Seller;
  shippingInfo?: string;
  authenticityInfo?: string;
  status?: 'ACTIVE' | 'INACTIVE' | 'BLOCKED';
  deleted?: boolean;
  createdAt?: string;
  updatedAt?: string;
  distance?: number;
}

export interface ProductRequest {
  title: string;
  description?: string;
  latitude?: number;
  longitude?: number;
  city?: string;
  address?: string;
  state?: string;
  brand?: string;
  category?: string;
  size?: string;
  condition?: string;
  productType?: 'RENT' | 'BUY' | 'BOTH';
  rentPricePerDay?: number;
  buyPrice?: number;

  // Backwards-compatible fields
  salePrice?: number;
  isForSale: boolean;
  isForRent: boolean;
  quantity: number;
  sellerId?: number;
  images?: string[];
}

export interface ProductPage {
  products: Product[];
  totalElements: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
}

