import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { parseApiError } from "@/services/api/api-error";
import { authApi } from "@/services/auth/auth.api";
import { authService } from "@/services/auth/auth.service";

export function LoginPage() {
  const navigate = useNavigate();
  const search = useSearch({ from: "/login" });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resendInfo, setResendInfo] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setErrorMessage(null);
    setNeedsVerification(false);
    setResendInfo(null);
    setIsSubmitting(true);

    try {
      await authService.login({ email, password });
      await navigate({ to: "/dashboard" });
    } catch (error) {
      const parsed = parseApiError(error);
      if (parsed.code === "auth.email_not_verified") {
        setNeedsVerification(true);
        setErrorMessage("Seu e-mail ainda nao foi confirmado. Verifique sua caixa de entrada.");
      } else if (parsed.code === "auth.invalid_credentials") {
        setErrorMessage("E-mail/usuario ou senha invalidos.");
      } else if (parsed.code === "auth.unavailable") {
        setErrorMessage("Servico de autenticacao indisponivel. Tente novamente em instantes.");
      } else {
        setErrorMessage(
          typeof parsed.message === "string" ? parsed.message : "Nao foi possivel entrar.",
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResend() {
    if (!email.trim()) return;
    setResendInfo(null);
    try {
      const result = await authApi.resendVerification(email.trim());
      setResendInfo(result.message);
    } catch {
      setResendInfo("Nao foi possivel reenviar agora. Tente novamente em instantes.");
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 py-8 sm:py-16">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Entrar no Crash Game</h1>
        <p className="mt-1 text-sm text-muted">
          Acesse sua conta para jogar com suas Fichas ficticias.
        </p>
      </div>

      {search.session_expired ? (
        <p className="rounded-lg border border-border bg-surface px-4 py-3 text-sm text-muted">
          Sua sessao expirou. Faca login novamente.
        </p>
      ) : null}

      {errorMessage ? (
        <div className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          <p>{errorMessage}</p>
          {needsVerification ? (
            <button
              type="button"
              onClick={() => void handleResend()}
              className="mt-2 font-semibold underline hover:opacity-80"
            >
              Reenviar e-mail de confirmacao
            </button>
          ) : null}
        </div>
      ) : null}

      {resendInfo ? (
        <p className="rounded-lg border border-primary/30 bg-primary/10 px-4 py-3 text-sm text-primary">
          {resendInfo}
        </p>
      ) : null}

      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-6"
      >
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">E-mail ou nome de usuario</span>
          <input
            type="text"
            required
            autoComplete="username"
            maxLength={254}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="voce@exemplo.com"
            className="rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-sm">
          <div className="flex items-center justify-between">
            <span className="font-medium text-foreground">Senha</span>
            <Link to="/forgot-password" className="text-xs text-primary hover:underline">
              Esqueci minha senha
            </Link>
          </div>
          <input
            type="password"
            required
            autoComplete="current-password"
            maxLength={128}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
          />
        </label>

        <Button type="submit" disabled={isSubmitting} className="mt-2 w-full">
          {isSubmitting ? "Entrando..." : "Entrar"}
        </Button>
      </form>

      <p className="text-center text-sm text-muted">
        Ainda nao tem conta?{" "}
        <Link to="/register" className="font-medium text-primary hover:underline">
          Criar conta e ganhar 20 Fichas
        </Link>
      </p>
    </div>
  );
}
