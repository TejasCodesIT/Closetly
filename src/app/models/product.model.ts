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
  size?: string;
  condition?: string;
  salePrice?: number;
  rentPricePerDay?: number;
  isForSale: boolean;
  isForRent: boolean;
  quantity: number;
  sellerId: number;
  images?: string[];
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
}

export interface ProductRequest {
  title: string;
  description?: string;
  brand?: string;
  size?: string;
  condition?: string;
  salePrice?: number;
  rentPricePerDay?: number;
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

