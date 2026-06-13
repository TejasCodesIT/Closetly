# SSR Architecture & API Design Guide

**Version:** 1.0  
**Last Updated:** June 12, 2026  
**Status:** Production Ready

---

## Overview

This document outlines the SSR (Server-Side Rendering) architecture and API design patterns for the Closetly Angular 19+ application. This architecture ensures consistent, reliable API communication in both Client-Side Rendering (CSR) and Server-Side Rendering (SSR) contexts.

---

## Architecture Components

### 1. **API Configuration** (`src/app/config/api.config.ts`)

Central configuration file that defines all API endpoints and constants.

**Purpose:**
- Single source of truth for all API endpoints
- Prevents hardcoded URLs throughout the codebase
- Easy to maintain and update endpoints
- Enables consistent error handling

**Key Exports:**
```typescript
export const API_ENDPOINTS = {
  AUTH: { LOGIN, REGISTER, VERIFY_EMAIL, ME, ... },
  PRODUCTS: { LIST, DETAIL, SEARCH, NEARBY, ... },
  CART: { LIST, ADD, REMOVE, ... },
  BOOKINGS: { LIST, CREATE, APPROVE, REJECT, ... },
  // ... more endpoints
};

export const API_CONFIG = {
  BASE_URL: '/api',
  TIMEOUT: 30000,
  RETRY_ATTEMPTS: 2
};
```

**Usage:**
```typescript
import { API_ENDPOINTS } from '@app/config/api.config';

// In services
const url = API_ENDPOINTS.PRODUCTS.SEARCH;
const url = API_ENDPOINTS.BOOKINGS.APPROVE(bookingId);
```

---

### 2. **API Base Service** (`src/app/services/api-base.service.ts`)

Foundation service that all data-access services extend from.

**Responsibilities:**
- Centralize HTTP client usage
- Automatic `/api` prefix handling
- SSR-aware logging and debugging
- Consistent error handling

**Key Methods:**
- `get<T>(path, params?): Observable<T>`
- `post<T>(path, body): Observable<T>`
- `put<T>(path, body): Observable<T>`
- `delete<T>(path): Observable<T>`

**Implementation:**
```typescript
@Injectable({ providedIn: 'root' })
export class ApiBaseService {
  protected base = environment.apiUrl || '/api';
  
  constructor(
    protected http: HttpClient,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    this.isServer = !isPlatformBrowser(this.platformId);
  }

  protected join(path: string): string {
    // Joins path with base URL
    // Returns: /api/products/search
  }

  get<T>(path: string, params?: HttpParams) {
    return this.http.get<T>(this.join(path), { params });
  }
}
```

---

### 3. **API Prefix Interceptor** (`src/app/interceptors/api-prefix.interceptor.ts`)

HTTP interceptor that ensures all API requests have the `/api` prefix.

**Responsibilities:**
- Add `/api` prefix to relative URLs
- Skip non-API requests (assets, websockets)
- Prevent double-prefixing
- SSR-specific logging for debugging

**Features:**
- ✅ Automatic `/api` prefix addition
- ✅ Handles both `/endpoint` and `endpoint` formats
- ✅ Skips absolute URLs (http://, https://)
- ✅ Skips static assets and websockets
- ✅ Prevents double-prefixing
- ✅ SSR-aware logging

**Processing Flow:**
1. Check if URL is absolute → Skip prefixing
2. Check if URL is static/asset → Skip prefixing
3. Check if already has `/api` → Skip prefixing
4. Add `/api` prefix to relative path
5. Log SSR requests for debugging

---

### 4. **JWT Interceptor** (`src/app/interceptors/jwt.interceptor.ts`)

HTTP interceptor that manages authentication tokens and handles auth errors.

**Responsibilities:**
- Add JWT token to request headers
- Handle 401/403 errors
- SSR-aware (doesn't redirect during SSR)
- Prevent auth redirect loops

**Features:**
- ✅ Automatic JWT attachment
- ✅ Handles unauthorized errors gracefully
- ✅ SSR-aware (isPlatformBrowser check)
- ✅ Skips redirect on auth endpoints

---

### 5. **Environment Configuration** (`src/environments/environment*.ts`)

Defines API base URL and WebSocket URL for different environments.

```typescript
// development
export const environment = {
  production: false,
  apiUrl: '/api',
  wsUrl: '/ws-chat',
  opencageApiKey: '...'
};

// production
export const environment = {
  production: true,
  apiUrl: '/api',
  wsUrl: '/ws-chat',
  opencageApiKey: '...'
};
```

**Key Points:**
- `apiUrl` is relative (works in both CSR and SSR)
- SSR server proxies `/api` to Spring Boot backend
- Both environments use `/api`

---

### 6. **SSR Server Configuration** (`src/server.ts`)

Express server that handles SSR and proxies API requests.

**Key Configuration:**
```typescript
const backendUrl = process.env['BACKEND_URL'] || 'http://localhost:8080';

// API Proxy
app.use('/api', createProxyMiddleware(apiProxyOptions));

// WebSocket Proxy
app.use('/ws-chat', createProxyMiddleware({...}));

// Angular SSR
app.use('/**', (req, res, next) => {
  angularApp.handle(req).then(response => {...});
});
```

**Request Flow:**
1. Client → `/api/products` → SSR Server
2. SSR Server proxies → Backend `/api/products`
3. Backend responds → SSR Server → Client

---

## Service Architecture Pattern

All data services should follow this pattern:

### ✅ **CORRECT** - Extending ApiBaseService

```typescript
@Injectable({ providedIn: 'root' })
export class ProductService extends ApiBaseService {
  protected resource = '/products';

  constructor(
    http: HttpClient,
    @Inject(PLATFORM_ID) platformId: Object
  ) {
    super(http, platformId);
  }

  getProducts(): Observable<Product[]> {
    return this.get<Product[]>(`${this.resource}`);
  }

  getProduct(id: number): Observable<Product> {
    return this.get<Product>(`${this.resource}/${id}`);
  }

  createProduct(data: ProductRequest): Observable<Product> {
    return this.post<Product>(`${this.resource}`, data);
  }
}
```

### ❌ **INCORRECT** - Injecting HttpClient Directly

```typescript
// DON'T DO THIS - Inconsistent and bypasses interceptors
export class ProductService {
  constructor(private http: HttpClient) {}

  getProducts(): Observable<Product[]> {
    return this.http.get<Product[]>('/products'); // ❌ Wrong!
  }
}
```

### ❌ **INCORRECT** - Hardcoded URLs

```typescript
// DON'T DO THIS - Breaks in SSR and is unmaintainable
this.http.get('/api/products');
this.http.post('/auth/login', data);
this.http.delete('/cart/items/123');
```

---

## API Request Flow Diagram

```
Component
    ↓
Service (extends ApiBaseService)
    ↓
this.get('/products') 
    → this.join('/products') 
    → '/api/products'
    ↓
HTTP Interceptors:
    1. ApiPrefixInterceptor (adds /api if needed)
    2. JwtInterceptor (adds auth token)
    ↓
HttpClient
    ↓
SSR Server (proxy)
    ↓
Backend (Spring Boot)
    ↓
Response (JSON)
```

---

## File Structure

```
src/app/
├── config/
│   └── api.config.ts              ← API endpoints configuration
├── interceptors/
│   ├── api-prefix.interceptor.ts  ← Ensures /api prefix
│   └── jwt.interceptor.ts         ← Handles authentication
├── services/
│   ├── api-base.service.ts        ← Base service (all extend this)
│   ├── product.service.ts         ← Example: extends ApiBaseService
│   ├── booking.service.ts         ← Example: extends ApiBaseService
│   ├── cart.service.ts            ← Example: extends ApiBaseService
│   ├── user.service.ts            ← Example: extends ApiBaseService
│   ├── auth.service.ts            ← Example: extends ApiBaseService
│   └── ...
├── app.config.ts                  ← Registers interceptors
├── app.config.server.ts           ← SSR configuration
└── server.ts                       ← Express SSR server
```

---

## Services Refactored to Use ApiBaseService

The following services have been refactored for consistency and SSR compatibility:

1. ✅ **AuthService** - Extends ApiBaseService
2. ✅ **ProductService** - Extends ApiBaseService
3. ✅ **OrderService** - Extends ApiBaseService
4. ✅ **ReviewService** - Extends ApiBaseService
5. ✅ **BookingService** - Extends ApiBaseService
6. ✅ **CartService** - Extends ApiBaseService
7. ✅ **UserService** - Extends ApiBaseService
8. ✅ **NotificationService** - Extends ApiBaseService
9. ✅ **WishlistService** - Extends ApiBaseService
10. ✅ **SupportService** - Extends ApiBaseService
11. ✅ **ChatService** - Extends ApiBaseService

---

## SSR Safety Checklist

### ✅ **DO:**

- ✅ Extend `ApiBaseService` for all HTTP operations
- ✅ Use `isPlatformBrowser(platformId)` to skip browser-only code
- ✅ Use `environment.apiUrl` for relative URLs
- ✅ Store tokens in memory during SSR
- ✅ Skip WebSocket connections during SSR
- ✅ Avoid direct `window` and `document` access
- ✅ Check platform ID in constructors
- ✅ Use `localStorage` only in browser context
- ✅ Import `PLATFORM_ID` from `@angular/core`

### ❌ **DON'T:**

- ❌ Inject `HttpClient` directly (use service inheritance)
- ❌ Use hardcoded URLs like `/auth/login`
- ❌ Use `typeof window` for platform detection
- ❌ Make HTTP requests in constructors without SSR check
- ❌ Use `localStorage` unconditionally
- ❌ Connect to WebSockets during SSR
- ❌ Bypass the interceptor chain
- ❌ Use relative paths that don't include `/api`

---

## Common SSR Issues & Fixes

### Issue: "/auth/login" endpoint returns "404 No static resource"

**Cause:** Missing `/api` prefix

**Solution:**
```typescript
// WRONG
this.http.get('/auth/login')

// CORRECT (with interceptor)
this.api.get('/auth/login')  // becomes /api/auth/login

// Or via endpoint constant
const url = API_ENDPOINTS.AUTH.LOGIN; // '/auth/login'
this.api.get(url);  // interceptor adds /api
```

### Issue: "ReferenceError: window is not defined" during SSR

**Cause:** Accessing window during server rendering

**Solution:**
```typescript
// WRONG
const token = localStorage.getItem('token');

// CORRECT
if (isPlatformBrowser(this.platformId)) {
  const token = localStorage.getItem('token');
}
```

### Issue: Duplicate HTTP requests during SSR

**Cause:** Not using `TransferState` for pre-rendered data

**Solution:**
Use Angular's `TransferState` to avoid duplicate requests:
```typescript
constructor(private transferState: TransferState) {
  this.data = transferState.get(KEY, null);
}
```

---

## Deployment Configuration

### SSR Server Environment Variables

```bash
# Backend connection
BACKEND_URL=http://backend-service:8080

# Port for SSR
PORT=4000

# Node environment
NODE_ENV=production
```

### Server Startup

```bash
# Development
npm run serve:ssr:closetly

# Production
export BACKEND_URL=https://api.closetly.com
node dist/closetly/server/server.mjs
```

---

## Debugging SSR Issues

### 1. Enable SSR Logging

Check the API prefix interceptor logs in the console:

```
[ApiPrefixInterceptor.SSR] GET /products → /api/products
[ApiPrefixInterceptor.SSR] POST /auth/login → /api/auth/login
```

### 2. Check Server Proxy Logs

Monitor the Express server output:

```
[REQUEST] POST /api/auth/login host=localhost:4000
[PROXY REQ] -> POST /api/auth/login proxying to http://backend:8080/api/auth/login
[PROXY RES] POST /api/auth/login status=200
```

### 3. Verify Backend Configuration

Ensure Spring Boot backend is configured correctly:

```properties
# Spring Boot
server.servlet.context-path=/
server.api-prefix=/api
```

### 4. Test API Calls

```bash
# Test via SSR server
curl -H "Host: localhost" http://localhost:4000/api/products

# Test backend directly
curl http://localhost:8080/api/products
```

---

## Testing

### Unit Tests

```typescript
// Test that service uses correct endpoint
it('should call /api/products', () => {
  spyOn(http, 'get');
  service.getProducts();
  expect(http.get).toHaveBeenCalledWith(jasmine.stringMatching('/api/products'));
});
```

### E2E Tests (SSR)

```typescript
// Test that SSR renders with data
it('should render products in SSR', async () => {
  const response = await fetch('http://localhost:4000/');
  expect(response.status).toBe(200);
  expect(response.text()).toContain('product');
});
```

---

## Performance Considerations

1. **Minimize API Calls During SSR**
   - Only fetch data needed for first render
   - Use lazy loading for non-critical data

2. **HTTP Timeout**
   - SSR has stricter timeout (30s default)
   - Configure in `API_CONFIG.TIMEOUT`

3. **Caching**
   - Consider server-side caching for static endpoints
   - Use `transfer-state` for pre-rendered data

4. **Bundle Size**
   - Remove unused interceptors
   - Tree-shake unused code

---

## Migration Checklist

For adding new services or migrating existing ones:

- [ ] Extend `ApiBaseService`
- [ ] Define `protected resource` property
- [ ] Accept `HttpClient` and `PLATFORM_ID` in constructor
- [ ] Call `super(http, platformId)` in constructor
- [ ] Replace all `this.http.*` calls with `this.get/post/put/delete`
- [ ] Replace all `${environment.apiUrl}` with `${this.resource}`
- [ ] Remove direct `LocalStorage` access (use browser check)
- [ ] Remove WebSocket init from constructor
- [ ] Add unit tests
- [ ] Verify SSR build passes
- [ ] Test in SSR server

---

## Related Documentation

- [Angular SSR Guide](https://angular.io/guide/ssr)
- [Express Proxy Middleware](https://github.com/chimurai/http-proxy-middleware)
- [Spring Boot REST API](https://spring.io/guides/gs/rest-service/)
- [HTTP Interceptors](https://angular.io/guide/http-interceptors)

---

## Support & Questions

For questions about SSR architecture or API patterns:

1. Check this guide first
2. Review existing service implementations
3. Run `ng serve --ssr` for local SSR testing
4. Check server logs for proxy issues

---

**Last Updated:** June 12, 2026  
**Architecture Version:** 1.0 (Production Ready)
