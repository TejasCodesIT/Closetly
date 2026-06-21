import { Routes } from '@angular/router';
import { HomeComponent } from './pages/home/home.component';
import { LoginComponent } from './pages/login/login.component';
import { RegisterComponent } from './pages/register/register.component';
import { RegisterSuccessComponent } from './pages/register-success/register-success.component';
import { EmailVerificationComponent } from './pages/email-verification/email-verification.component';
import { ForgotPasswordComponent } from './pages/forgot-password/forgot-password.component';
import { ResetPasswordComponent } from './pages/reset-password/reset-password.component';
import { ProductsComponent } from './pages/products/products.component';
import { ProductDetailComponent } from './pages/product-detail/product-detail.component';
import { ProfileComponent } from './pages/profile/profile.component';
import { DashboardShellComponent } from './pages/dashboard-shell/dashboard-shell.component';
import { DashboardOverviewComponent } from './pages/dashboard-overview/dashboard-overview.component';
import { MyBookingsComponent } from './pages/my-bookings/my-bookings.component';
import { BookingRequestsComponent } from './pages/booking-requests/booking-requests.component';
import { MyProductsComponent } from './pages/my-products/my-products.component';
import { MyOrdersComponent } from './pages/my-orders/my-orders.component';
import { OrderRequestsComponent } from './pages/order-requests/order-requests.component';
import { SettingsComponent } from './pages/settings/settings.component';
import { ListNewItemComponent } from './pages/list-new-item/list-new-item.component';
import { AdminDashboardComponent } from './pages/admin-dashboard/admin-dashboard.component';
import { CartComponent } from './pages/cart/cart.component';
import { WishlistComponent } from './pages/wishlist/wishlist.component';
import { CheckoutComponent } from './pages/checkout/checkout.component';
import { MessagesComponent } from './pages/messages/messages.component';
import { HelpComponent } from './pages/help/help.component';
import { TermsConditionsComponent } from './pages/terms-conditions/terms-conditions.component';
import { MainLayoutComponent } from './layouts/main-layout/main-layout.component';
import { AuthLayoutComponent } from './layouts/auth-layout/auth-layout.component';
import { authGuard } from './guards/auth.guard.functional';
import { adminGuard } from './guards/admin.guard.functional';
import { guestGuard } from './guards/guest.guard.functional';

export const routes: Routes = [
  { path: '', redirectTo: '/home', pathMatch: 'full' },

  { path: 'login', component: AuthLayoutComponent, canActivate: [guestGuard], children: [{ path: '', component: LoginComponent }] },
  { path: 'register', component: AuthLayoutComponent, canActivate: [guestGuard], children: [{ path: '', component: RegisterComponent }] },
  { path: 'register-success', component: AuthLayoutComponent, canActivate: [guestGuard], children: [{ path: '', component: RegisterSuccessComponent }] },
  { path: 'email-verification', component: AuthLayoutComponent, canActivate: [guestGuard], children: [{ path: '', component: EmailVerificationComponent }] },
  { path: 'forgot-password', component: AuthLayoutComponent, canActivate: [guestGuard], children: [{ path: '', component: ForgotPasswordComponent }] },
  { path: 'reset-password', component: AuthLayoutComponent, canActivate: [guestGuard], children: [{ path: '', component: ResetPasswordComponent }] },

  {
    path: '',
    component: MainLayoutComponent,
    children: [
      { path: 'home', component: HomeComponent },
      { path: 'products', component: ProductsComponent },
      { path: 'products/:id', component: ProductDetailComponent },
      {
        path: 'dashboard',
        component: DashboardShellComponent,
        canActivate: [authGuard],
        children: [
          { path: '', redirectTo: 'overview', pathMatch: 'full' },
          { path: 'overview', component: DashboardOverviewComponent },
          { path: 'bookings', component: MyBookingsComponent },
          { path: 'requests', component: BookingRequestsComponent },
          { path: 'my-products', component: MyProductsComponent },
          { path: 'my-orders', component: MyOrdersComponent },
          { path: 'order-requests', component: OrderRequestsComponent },
          { path: 'profile', component: ProfileComponent },
          { path: 'settings', component: SettingsComponent }
        ]
      },
      { path: 'wishlist', component: WishlistComponent, canActivate: [authGuard] },
      { path: 'cart', component: CartComponent, canActivate: [authGuard] },
      { path: 'checkout', component: CheckoutComponent, canActivate: [authGuard] },
      { path: 'list-new-item', component: ListNewItemComponent, canActivate: [authGuard] },
      { path: 'messages', component: MessagesComponent, canActivate: [authGuard] },
      { path: 'help', component: HelpComponent },
      { path: 'terms-conditions', component: TermsConditionsComponent },
      { path: 'admin', component: AdminDashboardComponent, canActivate: [authGuard, adminGuard] }
    ]
  },

  { path: 'bookings', redirectTo: '/dashboard/bookings', pathMatch: 'full' },
  { path: 'requests', redirectTo: '/dashboard/requests', pathMatch: 'full' },
  { path: 'my-products', redirectTo: '/dashboard/my-products', pathMatch: 'full' },
  { path: 'profile', redirectTo: '/dashboard/profile', pathMatch: 'full' },
  { path: 'settings', redirectTo: '/dashboard/settings', pathMatch: 'full' },
  { path: 'user-dashboard', redirectTo: '/dashboard/overview', pathMatch: 'full' },
  { path: 'community', redirectTo: '/home', pathMatch: 'full' },
  { path: '**', redirectTo: '/home' }
];
