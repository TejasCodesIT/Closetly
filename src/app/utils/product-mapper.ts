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
    isForRent: item.productRentPricePerDay != null && item.productRentPricePerDay > 0,

    salePrice: item.productSalePrice,
    rentPricePerDay: item.productRentPricePerDay
  } as Product;
}