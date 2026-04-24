import { WishlistItem } from '../models/wishlist.model';
import { Product } from '../models/product.model';

export function mapWishlistToProduct(item: WishlistItem): Product {
  return {
    id: item.productId,
    title: item.productTitle,
    images: item.productImages || [],
    brand: item.productBrand,

    // ✅ STRICT CHECK
    isForSale: item.productSalePrice != null && item.productSalePrice > 0,
    isForRent: item.productRentPrice != null && item.productRentPrice > 0,

    salePrice: item.productSalePrice,
    rentPrice: item.productRentPrice
  } as Product;
}