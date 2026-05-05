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
import { AuthGuard } from './guards/auth.guard';
import { AdminGuard } from './guards/admin.guard';
import { GuestGuard } from './guards/guest.guard';

export const routes: Routes = [
  { path: '', redirectTo: '/home', pathMatch: 'full' },

  { path: 'login', component: AuthLayoutComponent, canActivate: [GuestGuard], children: [{ path: '', component: LoginComponent }] },
  { path: 'register', component: AuthLayoutComponent, canActivate: [GuestGuard], children: [{ path: '', component: RegisterComponent }] },
  { path: 'register-success', component: AuthLayoutComponent, canActivate: [GuestGuard], children: [{ path: '', component: RegisterSuccessComponent }] },
  { path: 'email-verification', component: AuthLayoutComponent, canActivate: [GuestGuard], children: [{ path: '', component: EmailVerificationComponent }] },
  { path: 'forgot-password', component: AuthLayoutComponent, canActivate: [GuestGuard], children: [{ path: '', component: ForgotPasswordComponent }] },
  { path: 'reset-password', component: AuthLayoutComponent, canActivate: [GuestGuard], children: [{ path: '', component: ResetPasswordComponent }] },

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
        canActivate: [AuthGuard],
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
      { path: 'wishlist', component: WishlistComponent, canActivate: [AuthGuard] },
      { path: 'cart', component: CartComponent, canActivate: [AuthGuard] },
      { path: 'checkout', component: CheckoutComponent, canActivate: [AuthGuard] },
      { path: 'list-new-item', component: ListNewItemComponent, canActivate: [AuthGuard] },
      { path: 'messages', component: MessagesComponent, canActivate: [AuthGuard] },
      { path: 'help', component: HelpComponent },
      { path: 'terms-conditions', component: TermsConditionsComponent },
      { path: 'admin', component: AdminDashboardComponent, canActivate: [AuthGuard, AdminGuard] }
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
