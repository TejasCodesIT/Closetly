import { Routes } from '@angular/router';
import { HomeComponent } from './pages/home/home.component';
import { LoginComponent } from './pages/login/login.component';
import { RegisterComponent } from './pages/register/register.component';
import { ForgotPasswordComponent } from './pages/forgot-password/forgot-password.component';
import { ResetPasswordComponent } from './pages/reset-password/reset-password.component';
import { ProductsComponent } from './pages/products/products.component';
import { ProductDetailComponent } from './pages/product-detail/product-detail.component';
import { ProfileComponent } from './pages/profile/profile.component';
import { DashboardShellComponent } from './pages/dashboard-shell/dashboard-shell.component';
import { DashboardOverviewComponent } from './pages/dashboard-overview/dashboard-overview.component';
import { MyBookingsComponent } from './pages/my-bookings/my-bookings.component';
import { BookingRequestsComponent } from './pages/booking-requests/booking-requests.component';
import { OrderHistoryComponent } from './pages/order-history/order-history.component';
import { SettingsComponent } from './pages/settings/settings.component';
import { ListNewItemComponent } from './pages/list-new-item/list-new-item.component';
import { ChatComponent } from './pages/chat/chat.component';
import { AdminDashboardComponent } from './pages/admin-dashboard/admin-dashboard.component';
import { CartComponent } from './pages/cart/cart.component';
import { WishlistComponent } from './pages/wishlist/wishlist.component';
import { CheckoutComponent } from './pages/checkout/checkout.component';
import { MessagesComponent } from './pages/messages/messages.component';
import { AuthGuard } from './guards/auth.guard';
import { AdminGuard } from './guards/admin.guard';

export const routes: Routes = [
  { path: '', redirectTo: '/home', pathMatch: 'full' },
  { path: 'home', component: HomeComponent },
  { path: 'login', component: LoginComponent },
  { path: 'forgot-password', component: ForgotPasswordComponent },
  { path: 'reset-password', component: ResetPasswordComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'products', component: ProductsComponent },
  { path: 'products/:id', component: ProductDetailComponent },
  { path: 'dashboard', component: DashboardShellComponent, canActivate: [AuthGuard], children: [
    { path: '', redirectTo: 'overview', pathMatch: 'full' },
    { path: 'overview', component: DashboardOverviewComponent },
    { path: 'bookings', component: MyBookingsComponent },
    { path: 'requests', component: BookingRequestsComponent },
    { path: 'history', component: OrderHistoryComponent },
    { path: 'profile', component: ProfileComponent },
    { path: 'settings', component: SettingsComponent }
  ]},

  { path: 'bookings', redirectTo: '/dashboard/bookings', pathMatch: 'full' },
  { path: 'requests', redirectTo: '/dashboard/requests', pathMatch: 'full' },
  { path: 'history', redirectTo: '/dashboard/history', pathMatch: 'full' },
  { path: 'profile', redirectTo: '/dashboard/profile', pathMatch: 'full' },
  { path: 'settings', redirectTo: '/dashboard/settings', pathMatch: 'full' },
  { path: 'user-dashboard', redirectTo: '/dashboard/overview', pathMatch: 'full' },
  { path: 'wishlist', component: WishlistComponent, canActivate: [AuthGuard] },
  { path: 'cart', component: CartComponent, canActivate: [AuthGuard] },
  { path: 'checkout', component: CheckoutComponent, canActivate: [AuthGuard] },
  { path: 'list-new-item', component: ListNewItemComponent, canActivate: [AuthGuard] },
  { path: 'messages', component: MessagesComponent, canActivate: [AuthGuard] },
  { path: 'chat', component: ChatComponent, canActivate: [AuthGuard] },
  { path: 'admin', component: AdminDashboardComponent, canActivate: [AuthGuard, AdminGuard] },
  { path: 'community', redirectTo: '/home', pathMatch: 'full' }, // Placeholder for community page
  { path: '**', redirectTo: '/home' }
];
