import { HttpErrorResponse } from '@angular/common/http';

export interface ApiErrorBody {
  message?: string;
  errors?: Record<string, string>;
  status?: number;
}

/**
 * Extract a user-friendly error message from an HTTP error response.
 * Handles backend ApiError format and various HTTP status codes.
 */
export function getErrorMessage(error: unknown, fallback = 'Something went wrong, please try again later.'): string {
  if (error instanceof HttpErrorResponse) {
    const body = error.error;
    if (body && typeof body === 'object') {
      const apiError = body as ApiErrorBody;
      if (apiError.errors && typeof apiError.errors === 'object') {
        const firstError = Object.values(apiError.errors)[0];
        if (firstError) return firstError;
      }
      if (apiError.message && typeof apiError.message === 'string') {
        return apiError.message;
      }
    }
    switch (error.status) {
      case 0:
        return 'Unable to connect. Please check your internet connection.';
      case 400:
        return body?.message || 'Invalid request. Please check your input.';
      case 401:
        return body?.message || 'Please sign in to continue.';
      case 403:
        return body?.message || 'You do not have permission to perform this action.';
      case 404:
        return body?.message || 'The requested resource was not found.';
      case 500:
      default:
        return body?.message || fallback;
    }
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}
