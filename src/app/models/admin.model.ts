// Admin Dashboard Models/Interfaces

// Summary Statistics
export interface AdminSummary {
  grossBookings: number;
  activeResellers: number;
  totalUsers: number;
  pendingReviews: number;
  unresolvedReports: number;
  systemHealth: number; // percentage
}

// Reported Products
export interface ReportedProduct {
  id: number;
  productId: number;
  productTitle: string;
  sellerId: number;
  sellerName: string;
  reportCount: number;
  reportReasons: string[];
  reportedAt: string;
  status: 'pending' | 'reviewing' | 'resolved' | 'dismissed';
  severity: 'low' | 'medium' | 'high';
  images?: string[];
}

// Review Moderation
export interface ReviewModeration {
  id: number;
  reviewId: number;
  productId: number;
  productTitle: string;
  reviewerName: string;
  reviewText: string;
  rating: number;
  flagReason: string;
  flaggedAt: string;
  status: 'pending' | 'approved' | 'rejected';
  reportedFor: ('spam' | 'inappropriate' | 'fake' | 'other')[];
}

// System Logs
export interface SystemLog {
  id: number;
  timestamp: string;
  level: 'info' | 'warning' | 'error' | 'critical';
  module: string;
  message: string;
  userId?: number;
  action?: string;
  status?: 'success' | 'failure';
}

// API Response Models
export interface AdminDashboardResponse {
  summary: AdminSummary;
  reportedProducts: ReportedProduct[];
  reviewModerations: ReviewModeration[];
  systemLogs: SystemLog[];
}

export interface AdminStatsResponse {
  timestamp: string;
  data: AdminSummary;
}

export interface ReportedProductsResponse {
  total: number;
  pending: number;
  data: ReportedProduct[];
}

export interface ReviewModerationResponse {
  total: number;
  pending: number;
  data: ReviewModeration[];
}

export interface SystemLogsResponse {
  total: number;
  data: SystemLog[];
}

export interface ExportReportRequest {
  format: 'pdf' | 'csv' | 'xlsx';
  sections: ('summary' | 'products' | 'reviews' | 'logs')[];
  dateRange?: {
    startDate: string;
    endDate: string;
  };
}

export interface ExportReportResponse {
  filename: string;
  downloadUrl: string;
  generatedAt: string;
}

// Pagination
export interface PaginationParams {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
