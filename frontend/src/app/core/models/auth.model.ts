export interface User {
  id: number;
  username: string;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
}

export interface ApiResponse {
  success: boolean;
  message: string;
}
