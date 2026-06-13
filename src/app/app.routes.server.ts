import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  // Public routes - enable SSR for SEO and performance
  {
    path: 'home',
    renderMode: RenderMode.Server
  },
  {
    path: 'products',
    renderMode: RenderMode.Server
  },
  {
    path: 'products/:id',
    renderMode: RenderMode.Server
  },
  {
    path: 'help',
    renderMode: RenderMode.Server
  },
  {
    path: 'terms-conditions',
    renderMode: RenderMode.Server
  },

  // Auth routes - client-side only (contain forms and user interactions)
  {
    path: 'login',
    renderMode: RenderMode.Client
  },
  {
    path: 'register',
    renderMode: RenderMode.Client
  },
  {
    path: 'register-success',
    renderMode: RenderMode.Client
  },
  {
    path: 'email-verification',
    renderMode: RenderMode.Client
  },
  {
    path: 'forgot-password',
    renderMode: RenderMode.Client
  },
  {
    path: 'reset-password',
    renderMode: RenderMode.Client
  },

  // Protected routes - client-side only (require authentication)
  {
    path: 'dashboard',
    renderMode: RenderMode.Client
  },
  {
    path: 'wishlist',
    renderMode: RenderMode.Client
  },
  {
    path: 'cart',
    renderMode: RenderMode.Client
  },
  {
    path: 'checkout',
    renderMode: RenderMode.Client
  },
  {
    path: 'list-new-item',
    renderMode: RenderMode.Client
  },
  {
    path: 'messages',
    renderMode: RenderMode.Client
  },
  {
    path: 'admin',
    renderMode: RenderMode.Client
  },

  // Catch-all - client-side for everything else
  {
    path: '**',
    renderMode: RenderMode.Client
  }
];