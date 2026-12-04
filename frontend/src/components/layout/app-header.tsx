import { Link } from "@tanstack/react-router";
import logoCrashGame from "@/assets/logo-crash-game.png";
import { AppNav } from "@/components/layout/app-nav";
import { PlayerMenu } from "@/components/layout/player-menu";
import { useAuth } from "@/hooks/use-auth";
import { emptyHomeSearch } from "@/router/search";

export function AppHeader() {
  const { isAuthenticated, isInitialized } = useAuth();

  return (
    <header className="shrink-0 border-b border-border bg-surface">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-4 py-3 sm:gap-4 sm:px-6 sm:py-4">
        {isAuthenticated ? (
          <Link to="/dashboard" className="shrink-0">
            <img
              src={logoCrashGame}
              alt="Crash Game"
              className="h-10 w-20 max-w-none sm:w-[100px]"
            />
          </Link>
        ) : (
          <Link to="/" search={emptyHomeSearch} className="shrink-0">
            <img
              src={logoCrashGame}
              alt="Crash Game"
              className="h-10 w-20 max-w-none sm:w-[100px]"
            />
          </Link>
        )}

        <AppNav />

        {isInitialized && isAuthenticated ? (
          <PlayerMenu />
        ) : isInitialized ? (
          <div className="flex items-center gap-2">
            <Link
              to="/login"
              search={{ session_expired: undefined }}
              className="rounded-lg px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-surface-hover hover:text-foreground sm:text-sm"
            >
              Entrar
            </Link>
            <Link
              to="/register"
              className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-background transition-colors hover:bg-primary-hover sm:text-sm"
            >
              Criar conta
            </Link>
          </div>
        ) : null}
      </div>
    </header>
  );
}
