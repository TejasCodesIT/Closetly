import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';
import { MatDialog } from '@angular/material/dialog';

import { WishlistComponent } from './wishlist.component';
import { WishlistService } from '../../services/wishlist.service';
import { ProductService } from '../../services/product.service';
import { CartService } from '../../services/cart.service';
import { BookingService } from '../../services/booking.service';

const wishlistServiceStub = {
  getWishlistItems: () => of([]),
  removeFromWishlist: () => of(undefined),
  addToWishlist: () => of(undefined),
  isInWishlist: () => false
};

const productServiceStub = {
  getProduct: () => of(null)
};

const cartServiceStub = {
  addToCart: () => of(undefined),
  refreshCart: () => {}
};

const bookingServiceStub = {
  createBooking: () => of(undefined)
};

const matDialogStub = {
  open: () => ({ afterClosed: () => of(null) })
};

describe('WishlistComponent', () => {
  let component: WishlistComponent;
  let fixture: ComponentFixture<WishlistComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, WishlistComponent],
      providers: [
        { provide: WishlistService, useValue: wishlistServiceStub },
        { provide: ProductService, useValue: productServiceStub },
        { provide: CartService, useValue: cartServiceStub },
        { provide: BookingService, useValue: bookingServiceStub },
        { provide: MatDialog, useValue: matDialogStub }
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(WishlistComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
