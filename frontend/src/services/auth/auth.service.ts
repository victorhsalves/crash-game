import { authApi } from "@/services/auth/auth.api";
import { useAuthStore } from "@/stores/auth.store";
import type { LoginPayload } from "@/types/auth.types";

export function clearSession(): void {
  useAuthStore.getState().clear();
}

export const authService = {
  async initialize(): Promise<void> {
    const store = useAuthStore.getState();
    store.setLoading(true);

    try {
      await authApi.getMe(true);
      store.setAuthenticated(true);
    } catch {
      store.setAuthenticated(false);
    } finally {
      store.setLoading(false);
      store.setInitialized(true);
    }
  },

  async login(payload: LoginPayload): Promise<void> {
    await authApi.login(payload);
    useAuthStore.getState().setAuthenticated(true);
  },

  async logout(): Promise<void> {
    try {
      await authApi.logout();
    } catch {
      // Logout always clears local state even if backend call fails.
    } finally {
      clearSession();
    }
  },
};
