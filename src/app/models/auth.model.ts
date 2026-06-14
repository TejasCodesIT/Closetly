export interface Role {
  id: number;
  name: string;
}
export interface User {
  id: number;
  email: string;
  fullName: string;
  phoneNumber?: string;
  latitude?: number;
  longitude?: number;
  profileImageUrl?: string;
  roles: Role[];
  enabled: boolean;
  deleted: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken?: string;
  tokenType: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  fullName: string;
  latitude?: number;
  longitude?: number;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ApiError {
  status: number;
  message: string;
  errors?: { [key: string]: string } | null;
  timestamp: string;
}
