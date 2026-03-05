# Admin Dashboard Architecture

## Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    Admin Dashboard Component                 │
│  (admin-dashboard.component.ts)                              │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Observable Subscriptions (async pipe)               │   │
│  │  ├─ summary$ → Summary Cards (6 metrics)             │   │
│  │  ├─ reportedProducts$ → Products Table               │   │
│  │  ├─ reviewModerations$ → Review Cards                │   │
│  │  ├─ systemLogs$ → Logs Table                         │   │
│  │  ├─ loading$ → Loading Spinner                       │   │
│  │  └─ error$ → Error Alert                             │   │
│  └──────────────────────────────────────────────────────┘   │
│                           ↓                                   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Component Methods                                    │   │
│  │  ├─ selectTab() → Tab Navigation                     │   │
│  │  ├─ loadDashboard() → Initial Load                   │   │
│  │  ├─ loadReportedProducts() → Filtered Products       │   │
│  │  ├─ loadReviewModerations() → Filtered Reviews       │   │
│  │  ├─ loadSystemLogs() → Filtered Logs                 │   │
│  │  ├─ updateProductStatus() → Change Status            │   │
│  │  ├─ updateReviewStatus() → Approve/Reject            │   │
│  │  ├─ deleteProduct() → Remove Product                 │   │
│  │  ├─ exportReport() → Generate & Download             │   │
│  │  └─ dismissError() → Clear Error Message             │   │
│  └──────────────────────────────────────────────────────┘   │
└──────────────────────────────│──────────────────────────────┘
                               │
                  ┌────────────▼─────────────┐
                  │    AdminService          │
                  │ (admin.service.ts)       │
                  └────────────┬─────────────┘
                               │
        ┌──────────────────────┼──────────────────────┐
        │                      │                      │
        ▼                      ▼                      ▼
   ┌─────────────┐      ┌─────────────┐      ┌────────────────┐
   │  BehaviorSubjects  │  Observable │      │  HttpClient    │
   │  (State)       │  Methods      │      │  Calls         │
   │             │                   │      │                │
   │ ├─summary$  │ ├─loadSummary    │      │ ├─GET /summary │
   │ ├─products$ │ ├─loadProducts   │      │ ├─GET /reports │
   │ ├─reviews$  │ ├─updateStatus   │      │ ├─GET /reviews │
   │ ├─logs$     │ ├─deleteProduct  │      │ ├─GET /logs    │
   │ ├─loading$  │ └─exportReport   │      │ ├─PATCH /      │
   │ └─error$    │                   │      │ ├─DELETE /     │
   │             │                   │      │ └─POST /export │
   └─────────────┘      └─────────────┘      └────────────────┘
        │                      │                      │
        └──────────────────────┴──────────────────────┘
                               │
                    ┌──────────▼──────────┐
                    │  Backend API        │
                    │  /api/admin/*       │
                    └─────────────────────┘
```

## Component Hierarchy

```
app-root
├── header
├── router-outlet
│   └── admin-dashboard (standalone)
│       ├── header section
│       │   ├── page title
│       │   ├── refresh button
│       │   └── error alert
│       ├── nav-tabs
│       │   ├── Summary tab button
│       │   ├── Products tab button
│       │   ├── Reviews tab button
│       │   └── Logs tab button
│       ├── loading-spinner
│       └── tab-content
│           ├── summary-panel
│           │   ├── summary-cards (6 items)
│           │   └── export-section
│           ├── products-panel
│           │   ├── filters-section
│           │   └── data-table
│           ├── reviews-panel
│           │   ├── filters-section
│           │   └── review-cards
│           └── logs-panel
│               ├── filters-section
│               └── data-table
└── footer
```

## State Management Flow

```
┌─────────────────────────────────────────────────────┐
│         AdminService (Central State Store)           │
├─────────────────────────────────────────────────────┤
│                                                     │
│  BehaviorSubject<AdminSummary> summarySubject      │
│         │                                           │
│         ├─ Internal: Used to store state            │
│         └─ Public: Exposed as summary$              │
│            │                                        │
│            └─ Component: summary$ | async           │
│               HTML: (summary$ | async) as summary   │
│                                                     │
│  BehaviorSubject<ReportedProduct[]> productsSubj   │
│         └─ Similar pattern for products            │
│                                                     │
│  BehaviorSubject<ReviewModeration[]> reviewsSubj   │
│         └─ Similar pattern for reviews             │
│                                                     │
│  BehaviorSubject<SystemLog[]> logsSubject          │
│         └─ Similar pattern for logs                │
│                                                     │
│  BehaviorSubject<boolean> loadingSubject           │
│         └─ Shows/hides loading spinner             │
│                                                     │
│  BehaviorSubject<string | null> errorSubject       │
│         └─ Displays error messages                 │
│                                                     │
└─────────────────────────────────────────────────────┘
```

## Observable Pipeline Example

```
Component Method Call
         │
         ▼
    adminService.loadReportedProducts()
         │
         ├─ Set loading$ = true
         ├─ Clear error$
         │
         ▼
    HttpClient.get<ReportedProductsResponse>(url)
         │
         ├─ Add HttpParams (pagination, filters)
         │
         ├─ Operators applied:
         │  ├─ tap() → Update reportedProducts$
         │  ├─ tap() → Set loading$ = false
         │  └─ catchError() → Set error$
         │
         ▼
    Observable returned to Component
         │
         ├─ takeUntil(destroy$) - Memory leak prevention
         │
         ├─ subscribe() → Handle next/error
         │
         └─ template: async pipe
            ├─ Auto subscribe/unsubscribe
            ├─ Displays data
            └─ Marks component for change detection
```

## Tab Navigation Flow

```
┌────────────────────────────────────────────────────┐
│              selectTab(tabName)                     │
├────────────────────────────────────────────────────┤
│                                                    │
│  1. Set activeTab = tabName                       │
│  2. Reset currentPage = 1 (pagination)            │
│                                                    │
│  3. Switch on tabName:                            │
│     │                                              │
│     ├─ 'summary'                                  │
│     │  └─ Dashboard already loaded on init        │
│     │                                              │
│     ├─ 'products'                                 │
│     │  └─ loadReportedProducts()                  │
│     │     └─ With current filters applied         │
│     │                                              │
│     ├─ 'reviews'                                  │
│     │  └─ loadReviewModerations()                 │
│     │     └─ With current filters applied         │
│     │                                              │
│     └─ 'logs'                                     │
│        └─ loadSystemLogs()                        │
│           └─ With current filters applied         │
│                                                    │
│  4. Template shows/hides sections via:            │
│     *ngIf="activeTab === 'products'"              │
│                                                    │
└────────────────────────────────────────────────────┘
```

## Filtering & Pagination Pattern

```
User Action (Filter/Page Change)
         │
         ▼
Component Method:
├─ Set filter variable (productStatusFilter = 'pending')
├─ Reset currentPage = 1
└─ Call load method: loadReportedProducts()
         │
         ▼
AdminService method receives:
├─ params: { page, limit, sortBy, sortOrder }
└─ filters: { status, severity }
         │
         ▼
Build HttpParams:
├─ Add pagination: page, limit
├─ Add filters: status, severity
└─ Create full URL with query params
         │
         ▼
HTTP Request:
GET /api/admin/reported-products?page=1&limit=10&status=pending
         │
         ▼
Response handling:
├─ tap() → Update reportedProducts$ with new data
├─ tap() → Update loading$ = false
└─ catchError() → Set error$ message
         │
         ▼
Template automatically updates via async pipe
```

## Error Handling Flow

```
Any API Call
     │
     ├─ Success?
     │  └─ Update BehaviorSubject with data
     │     └─ loading$ = false
     │
     └─ Error?
        │
        ├─ Extract error message:
        │  ├─ error.error.message (from API)
        │  ├─ error.message (from HttpClient)
        │  └─ Default: 'An error occurred'
        │
        ├─ Set error$ = errorMessage
        ├─ Set loading$ = false
        ├─ Console.error() for debugging
        │
        └─ Template displays:
           <div *ngIf="(error$ | async) as error">
             {{ error }}
             <button (click)="dismissError()">×</button>
```

## Export Report Flow

```
User clicks "Generate & Download"
         │
         ▼
exportReport() method:
├─ Collect enabled sections
├─ Validate at least one selected
├─ Build ExportReportRequest
│  ├─ format: 'pdf' | 'csv' | 'xlsx'
│  └─ sections: string[]
         │
         ▼
adminService.exportReport(request):
├─ POST /api/admin/export-report
├─ Response: { filename, downloadUrl }
│  └─ Backend generates file on-the-fly
         │
         ▼
downloadFile(downloadUrl, filename):
├─ GET downloadUrl (binary)
├─ Create Blob
├─ Create object URL
├─ Trigger download
├─ Revoke object URL
         │
         └─ User receives: admin-report-2024-03-04.pdf
```

## Responsive Behavior

```
Desktop (> 1024px)
├─ Nav tabs: horizontal
├─ Cards: 6-column grid
├─ Tables: full width with scroll
└─ All controls visible

Tablet (768px - 1024px)
├─ Nav tabs: horizontal with smaller font
├─ Cards: 3-column grid
├─ Tables: smaller font, scrollable
└─ Filters: grid layout

Mobile (< 768px)
├─ Nav tabs: full-width stacked
├─ Cards: 1-column
├─ Tables: responsive with horizontal scroll
├─ Filters: single column
└─ Action buttons: full width

Very Small (< 480px)
├─ Icons hidden from nav tabs
├─ Cards: minimal padding
├─ Font sizes reduced
└─ Simplified layout
```

This architecture ensures:
- ✅ Single source of truth (AdminService)
- ✅ Reactive data flows (Observables)
- ✅ Memory leak prevention (takeUntil)
- ✅ Proper error handling
- ✅ Loading states
- ✅ Responsive design
- ✅ Type safety (strong typing)
