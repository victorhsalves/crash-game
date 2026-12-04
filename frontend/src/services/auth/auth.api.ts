import { apiClient } from "@/services/api/api.client";
import type {
  AuthenticatedUser,
  LoginPayload,
  MessageResponse,
  RegisterPayload,
} from "@/types/auth.types";

export const authApi = {
  getMe(skipUnauthorizedHandler = false): Promise<AuthenticatedUser> {
    return apiClient.get<AuthenticatedUser>("/auth/me", { skipUnauthorizedHandler });
  },

  login(payload: LoginPayload): Promise<{ ok: true }> {
    return apiClient.post<{ ok: true }>("/auth/login", payload, {
      skipUnauthorizedHandler: true,
    });
  },

  logout(): Promise<void> {
    return apiClient.post<void>("/auth/logout", undefined, {
      skipUnauthorizedHandler: true,
    });
  },

  register(payload: RegisterPayload): Promise<MessageResponse> {
    return apiClient.post<MessageResponse>("/identity/register", payload, {
      skipUnauthorizedHandler: true,
    });
  },

  verifyEmail(token: string): Promise<MessageResponse> {
    return apiClient.post<MessageResponse>(
      "/identity/verify-email",
      { token },
      { skipUnauthorizedHandler: true },
    );
  },

  resendVerification(email: string): Promise<MessageResponse> {
    return apiClient.post<MessageResponse>(
      "/identity/resend-verification",
      { email },
      { skipUnauthorizedHandler: true },
    );
  },

  forgotPassword(email: string): Promise<MessageResponse> {
    return apiClient.post<MessageResponse>(
      "/identity/forgot-password",
      { email },
      { skipUnauthorizedHandler: true },
    );
  },

  resetPassword(token: string, password: string): Promise<MessageResponse> {
    return apiClient.post<MessageResponse>(
      "/identity/reset-password",
      { token, password },
      { skipUnauthorizedHandler: true },
    );
  },
};
