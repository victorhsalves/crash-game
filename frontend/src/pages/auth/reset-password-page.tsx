import { Link, useSearch } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { parseApiError } from "@/services/api/api-error";
import { authApi } from "@/services/auth/auth.api";

export function ResetPasswordPage() {
  const search = useSearch({ from: "/reset-password" });
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setErrorMessage(null);

    if (!search.token) {
      setErrorMessage("Link de redefinicao invalido.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("As senhas nao conferem.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await authApi.resetPassword(search.token, password);
      setSuccessMessage(response.message);
    } catch (error) {
      const parsed = parseApiError(error);
      setErrorMessage(
        typeof parsed.message === "string"
          ? parsed.message
          : "Nao foi possivel redefinir a senha. Solicite um novo link.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 py-8 sm:py-16">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Redefinir senha</h1>
        <p className="mt-1 text-sm text-muted">Escolha uma nova senha para sua conta.</p>
      </div>

      {successMessage ? (
        <div className="space-y-4 rounded-xl border border-primary/30 bg-primary/10 p-6 text-sm text-foreground">
          <p className="text-muted">{successMessage}</p>
          <Link
            to="/login"
            className="inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-background hover:bg-primary-hover"
          >
            Ir para o login
          </Link>
        </div>
      ) : (
        <form
          onSubmit={(event) => void handleSubmit(event)}
          className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-6"
        >
          {errorMessage ? (
            <p className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
              {errorMessage}
            </p>
          ) : null}

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Nova senha</span>
            <input
              type="password"
              required
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none"
            />
            <span className="text-xs text-muted">
              Minimo de 8 caracteres, com maiuscula, minuscula e numero.
            </span>
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Confirmar nova senha</span>
            <input
              type="password"
              required
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none"
            />
          </label>

          <Button type="submit" disabled={isSubmitting} className="mt-2 w-full">
            {isSubmitting ? "Salvando..." : "Salvar nova senha"}
          </Button>
        </form>
      )}
    </div>
  );
}
