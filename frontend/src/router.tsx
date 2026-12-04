import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  redirect,
} from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { ForgotPasswordPage } from "@/pages/auth/forgot-password-page";
import { LoginPage } from "@/pages/auth/login-page";
import { RegisterPage } from "@/pages/auth/register-page";
import { ResetPasswordPage } from "@/pages/auth/reset-password-page";
import { VerifyEmailPage } from "@/pages/auth/verify-email-page";
import { CrashGamePage } from "@/pages/crash-game/crash-game-page";
import { DashboardPage } from "@/pages/dashboard/dashboard-page";
import { WebSocketTestPage } from "@/pages/dev/websocket-test-page";
import { HomePage } from "@/pages/home/home-page";
import { emptyHomeSearch } from "@/router/search";
import { useAuthStore } from "@/stores/auth.store";

function redirectIfAuthenticated() {
  const { isAuthenticated, isInitialized } = useAuthStore.getState();
  if (isInitialized && isAuthenticated) {
    throw redirect({ to: "/dashboard" });
  }
}

function requireAuthenticated() {
  const { isAuthenticated, isInitialized } = useAuthStore.getState();
  if (isInitialized && !isAuthenticated) {
    throw redirect({ to: "/login", search: { session_expired: undefined } });
  }
}

const rootRoute = createRootRoute({
  component: () => (
    <AppShell>
      <Outlet />
    </AppShell>
  ),
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  validateSearch: (search: Record<string, unknown>) => ({
    auth_error: typeof search.auth_error === "string" ? search.auth_error : undefined,
    session_expired:
      typeof search.session_expired === "string" ? search.session_expired : undefined,
  }),
  beforeLoad: redirectIfAuthenticated,
  component: HomePage,
});

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  validateSearch: (search: Record<string, unknown>): { session_expired?: string } => ({
    session_expired:
      typeof search.session_expired === "string" ? search.session_expired : undefined,
  }),
  beforeLoad: redirectIfAuthenticated,
  component: LoginPage,
});

const registerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/register",
  beforeLoad: redirectIfAuthenticated,
  component: RegisterPage,
});

const verifyEmailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/verify-email",
  validateSearch: (search: Record<string, unknown>) => ({
    token: typeof search.token === "string" ? search.token : undefined,
  }),
  component: VerifyEmailPage,
});

const forgotPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/forgot-password",
  beforeLoad: redirectIfAuthenticated,
  component: ForgotPasswordPage,
});

const resetPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/reset-password",
  validateSearch: (search: Record<string, unknown>) => ({
    token: typeof search.token === "string" ? search.token : undefined,
  }),
  component: ResetPasswordPage,
});

const dashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/dashboard",
  beforeLoad: requireAuthenticated,
  component: DashboardPage,
});

const websocketTestRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/dev/websocket",
  beforeLoad: () => {
    const { isAuthenticated, isInitialized } = useAuthStore.getState();
    if (isInitialized && !isAuthenticated) {
      throw redirect({ to: "/", search: emptyHomeSearch });
    }
  },
  component: WebSocketTestPage,
});

const crashGameRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/crash-game",
  beforeLoad: requireAuthenticated,
  component: CrashGamePage,
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  loginRoute,
  registerRoute,
  verifyEmailRoute,
  forgotPasswordRoute,
  resetPasswordRoute,
  dashboardRoute,
  websocketTestRoute,
  crashGameRoute,
]);

export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
