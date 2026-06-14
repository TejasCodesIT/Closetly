# Admin Dashboard - Mock API Data & Testing

## Mock Response Data Examples

Use these examples to understand the expected API response format and for testing.

---

## 1. Dashboard Summary Response

```json
{
  "timestamp": "2024-03-04T10:30:00Z",
  "data": {
    "grossBookings": 125000,
    "activeResellers": 450,
    "totalUsers": 5200,
    "pendingReviews": 28,
    "unresolvedReports": 12,
    "systemHealth": 98
  }
}
```

---

## 2. Reported Products Response

```json
{
  "total": 150,
  "pending": 12,
  "data": [
    {
      "id": 1,
      "productId": 123,
      "productTitle": "Designer Louis Vuitton Handbag",
      "sellerId": 45,
      "sellerName": "John Doe",
      "reportCount": 5,
      "reportReasons": ["inappropriate", "fake"],
      "reportedAt": "2024-03-04T10:30:00Z",
      "status": "pending",
      "severity": "high",
      "images": ["https://api.example.com/images/product-123-1.jpg"]
    },
    {
      "id": 2,
      "productId": 124,
      "productTitle": "Gucci Shoes - Size 10",
      "sellerId": 46,
      "sellerName": "Jane Smith",
      "reportCount": 2,
      "reportReasons": ["spam"],
      "reportedAt": "2024-03-03T15:20:00Z",
      "status": "reviewing",
      "severity": "medium"
    },
    {
      "id": 3,
      "productId": 125,
      "productTitle": "Nike Sneakers",
      "sellerId": 47,
      "sellerName": "Bob Wilson",
      "reportCount": 1,
      "reportReasons": ["fake"],
      "reportedAt": "2024-03-02T09:45:00Z",
      "status": "resolved",
      "severity": "low"
    }
  ]
}
```

---

## 3. Review Moderation Response

```json
{
  "total": 45,
  "pending": 8,
  "data": [
    {
      "id": 1,
      "reviewId": 501,
      "productId": 123,
      "productTitle": "Designer Handbag",
      "reviewerName": "Sarah Johnson",
      "reviewText": "This product is absolutely amazing! The quality is outstanding and the delivery was super fast. Highly recommend!",
      "rating": 5,
      "flagReason": "Looks like promotional review",
      "flaggedAt": "2024-03-04T08:15:00Z",
      "status": "pending",
      "reportedFor": ["spam", "fake"]
    },
    {
      "id": 2,
      "reviewId": 502,
      "productId": 124,
      "productTitle": "Gucci Shoes",
      "reviewerName": "Mike Chen",
      "reviewText": "Terrible product, waste of money!",
      "rating": 1,
      "flagReason": "Inappropriate language detected",
      "flaggedAt": "2024-03-04T07:30:00Z",
      "status": "pending",
      "reportedFor": ["inappropriate"]
    },
    {
      "id": 3,
      "reviewId": 503,
      "productId": 125,
      "productTitle": "Nike Sneakers",
      "reviewerName": "Emily Rodriguez",
      "reviewText": "Great shoes, comfortable fit, exactly as described. Perfect for running!",
      "rating": 4,
      "flagReason": "Flagged as promotional",
      "flaggedAt": "2024-03-03T14:00:00Z",
      "status": "approved",
      "reportedFor": ["spam"]
    }
  ]
}
```

---

## 4. System Logs Response

```json
{
  "total": 523,
  "data": [
    {
      "id": 1,
      "timestamp": "2024-03-04T10:45:32Z",
      "level": "critical",
      "module": "payment-processing",
      "message": "Payment gateway timeout - reconnection failed",
      "userId": 1,
      "action": "RETRY_PAYMENT",
      "status": "failure"
    },
    {
      "id": 2,
      "timestamp": "2024-03-04T10:30:15Z",
      "level": "error",
      "module": "user-authentication",
      "message": "Invalid JWT token detected",
      "userId": null,
      "action": "SESSION_REVOKE",
      "status": "success"
    },
    {
      "id": 3,
      "timestamp": "2024-03-04T10:15:00Z",
      "level": "warning",
      "module": "inventory-management",
      "message": "Low stock alert for product ID 456",
      "userId": 3,
      "action": "STOCK_ALERT",
      "status": "success"
    },
    {
      "id": 4,
      "timestamp": "2024-03-04T10:00:22Z",
      "level": "info",
      "module": "user-service",
      "message": "User registration completed successfully",
      "userId": 789,
      "action": "USER_REGISTER",
      "status": "success"
    }
  ]
}
```

---

## 5. Complete Dashboard Response

```json
{
  "summary": {
    "grossBookings": 125000,
    "activeResellers": 450,
    "totalUsers": 5200,
    "pendingReviews": 28,
    "unresolvedReports": 12,
    "systemHealth": 98
  },
  "reportedProducts": [
    {
      "id": 1,
      "productId": 123,
      "productTitle": "Designer Louis Vuitton Handbag",
      "sellerId": 45,
      "sellerName": "John Doe",
      "reportCount": 5,
      "reportReasons": ["inappropriate", "fake"],
      "reportedAt": "2024-03-04T10:30:00Z",
      "status": "pending",
      "severity": "high"
    }
  ],
  "reviewModerations": [
    {
      "id": 1,
      "reviewId": 501,
      "productId": 123,
      "productTitle": "Designer Handbag",
      "reviewerName": "Sarah Johnson",
      "reviewText": "This product is absolutely amazing!",
      "rating": 5,
      "flagReason": "Looks like promotional review",
      "flaggedAt": "2024-03-04T08:15:00Z",
      "status": "pending",
      "reportedFor": ["spam", "fake"]
    }
  ],
  "systemLogs": [
    {
      "id": 1,
      "timestamp": "2024-03-04T10:45:32Z",
      "level": "critical",
      "module": "payment-processing",
      "message": "Payment gateway timeout",
      "userId": 1,
      "action": "RETRY_PAYMENT",
      "status": "failure"
    }
  ]
}
```

---

## Testing with Mock Data

### Option 1: Use Mock HTTP Interceptor

```typescript
// http-mock.interceptor.ts
import { Injectable } from '@angular/core';
import { HttpInterceptor, HttpRequest, HttpHandler, HttpEvent, HttpResponse } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { delay } from 'rxjs/operators';

@Injectable()
export class MockHttpInterceptor implements HttpInterceptor {
  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    // Mock dashboard endpoint
    if (req.url.includes('/api/admin/dashboard')) {
      return of(new HttpResponse({
        status: 200,
        body: {
          summary: { ... },
          reportedProducts: [ ... ],
          reviewModerations: [ ... ],
          systemLogs: [ ... ]
        }
      })).pipe(delay(500));
    }

    // Pass through other requests
    return next.handle(req);
  }
}

// Add to app.config.ts
export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(
      withInterceptors([mockHttpInterceptor])
    )
  ]
};
```

### Option 2: Use Angular Testing Helpers

```typescript
// admin-dashboard.component.spec.ts
import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { AdminDashboardComponent } from './admin-dashboard.component';
import { AdminService } from '../../services/admin.service';

describe('AdminDashboardComponent', () => {
  let component: AdminDashboardComponent;
  let httpMock: HttpTestingController;
  let service: AdminService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminDashboardComponent, HttpClientTestingModule],
      providers: [AdminService]
    }).compileComponents();

    service = TestBed.inject(AdminService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  it('should load dashboard data on init', () => {
    component.loadDashboard();

    const req = httpMock.expectOne('/api/admin/dashboard');
    expect(req.request.method).toBe('GET');

    req.flush(mockDashboardData);
    expect(component.summary$ | toHaveBeenEmittedWith(mockDashboardData.summary));
  });

  afterEach(() => {
    httpMock.verify();
  });
});
```

### Option 3: Use JSON Server (Local Testing)

```bash
# Install JSON Server
npm install -g json-server

# Create db.json with mock data
# db.json
{
  "admin": {
    "dashboard": { ... },
    "summary": { ... },
    "reported-products": { ... }
  }
}

# Start server
json-server --watch db.json --port 3000

# Update environment.ts
export const environment = {
  production: false,
  apiUrl: 'http://localhost:3000'
};
```

---

## Postman Collection

Use this collection to test the admin dashboard endpoints:

```json
{
  "info": {
    "name": "Admin Dashboard API",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "item": [
    {
      "name": "Get Dashboard",
      "request": {
        "method": "GET",
        "url": "{{baseUrl}}/api/admin/dashboard"
      }
    },
    {
      "name": "Get Summary",
      "request": {
        "method": "GET",
        "url": "{{baseUrl}}/api/admin/summary"
      }
    },
    {
      "name": "Get Reported Products",
      "request": {
        "method": "GET",
        "url": "{{baseUrl}}/api/admin/reported-products?page=1&limit=10"
      }
    },
    {
      "name": "Get Review Moderation",
      "request": {
        "method": "GET",
        "url": "{{baseUrl}}/api/admin/review-moderation?page=1&limit=10"
      }
    },
    {
      "name": "Get System Logs",
      "request": {
        "method": "GET",
        "url": "{{baseUrl}}/api/admin/system-logs?page=1&limit=20"
      }
    },
    {
      "name": "Update Product Status",
      "request": {
        "method": "PATCH",
        "url": "{{baseUrl}}/api/admin/reported-products/123",
        "body": {
          "mode": "raw",
          "raw": "{\"status\": \"resolved\"}"
        }
      }
    },
    {
      "name": "Export Report",
      "request": {
        "method": "POST",
        "url": "{{baseUrl}}/api/admin/export-report",
        "body": {
          "mode": "raw",
          "raw": "{\"format\": \"pdf\", \"sections\": [\"summary\", \"products\", \"reviews\"]}"
        }
      }
    }
  ]
}
```

---

## Testing Scenarios

### Scenario 1: Load Dashboard on Initialization
1. Component mounts
2. `ngOnInit()` calls `loadDashboard()`
3. Service fetches `/api/admin/dashboard`
4. Data updates observables
5. Template renders with data

**Expected**: All cards, tables, and logs display correctly

### Scenario 2: Filter Reported Products
1. User selects Status = "pending"
2. User selects Severity = "high"
3. User clicks "Apply Filters"
4. Service filters loaded with new params
5. Table updates with filtered data

**Expected**: Only high severity pending products shown

### Scenario 3: Export Report
1. User selects format "PDF"
2. User checks "Summary" and "Products"
3. User clicks "Generate & Download"
4. Service POSTs to `/export-report`
5. File downloads automatically

**Expected**: PDF file downloaded to Downloads folder

### Scenario 4: Error Handling
1. Backend returns 500 error
2. Service catches error
3. Error message displayed in alert
4. User can dismiss error
5. Component remains functional

**Expected**: Error shown, loading spinner removed, UI responsive

---

## Performance Testing

### Metrics to Monitor
- Initial load time
- Time to interactive
- Memory usage
- API response time
- Re-render performance

### Tools
- Chrome DevTools Performance
- Lighthouse
- Angular DevTools
- Memory Profiler

---

## Security Considerations

1. **Authentication**
   - API requests should include JWT token
   - Validate token before each request

2. **Authorization**
   - Verify user is admin
   - Check role-based access

3. **Data Privacy**
   - Don't expose sensitive data in logs
   - Sanitize user input
   - Use HTTPS only

4. **CSRF Protection**
   - Include CSRF tokens in POST/PATCH requests
   - Validate on backend

---

## Common Issues & Solutions

### Issue: "Cannot resolve module 'net'"
**Solution**: This is from stompjs dependency, not your code. Update stompjs or configure esbuild.

### Issue: "Property used before initialization"
**Solution**: Already fixed in implementation - observables initialized in constructor.

### Issue: Memory leaks
**Solution**: Using `takeUntil(destroy$)` pattern - properly unsubscribes on component destroy.

### Issue: Slow data loading
**Solution**: Check network tab, implement pagination, consider lazy loading data.

---

## Browser Support

- ✅ Chrome 90+
- ✅ Firefox 88+
- ✅ Safari 14+
- ✅ Edge 90+
- ✅ Mobile browsers (iOS Safari, Chrome Mobile)

---

**Test Data Created**: March 4, 2024  
**Status**: Ready for Testing ✅
