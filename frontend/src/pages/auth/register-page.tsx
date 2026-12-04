import { Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { parseApiError } from "@/services/api/api-error";
import { authApi } from "@/services/auth/auth.api";

export function RegisterPage() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsSubmitting(true);

    try {
      const response = await authApi.register({ username, email, password });
      setSuccessMessage(response.message);
    } catch (error) {
      const parsed = parseApiError(error);
      if (Array.isArray(parsed.message)) {
        setErrorMessage(parsed.message.join(" "));
      } else if (typeof parsed.message === "string") {
        setErrorMessage(parsed.message);
      } else {
        setErrorMessage("Nao foi possivel concluir o cadastro.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 py-8 sm:py-16">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Criar conta gratis</h1>
        <p className="mt-1 text-sm text-muted">
          Contas novas ganham <strong className="text-primary">20,00 Fichas ficticias</strong>{" "}
          automaticamente. Sem dinheiro real.
        </p>
      </div>

      {successMessage ? (
        <div className="space-y-4 rounded-xl border border-primary/30 bg-primary/10 p-6 text-sm text-foreground">
          <p className="font-semibold text-primary">Quase la! Verifique seu e-mail.</p>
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
            <span className="font-medium text-foreground">Nome de usuario</span>
            <input
              type="text"
              required
              minLength={3}
              maxLength={32}
              pattern="[a-zA-Z0-9_-]+"
              autoComplete="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="seu_apelido"
              className="rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
            />
            <span className="text-xs text-muted">3 a 32 caracteres (letras, numeros, _ ou -).</span>
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">E-mail</span>
            <input
              type="email"
              required
              maxLength={254}
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="voce@exemplo.com"
              className="rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Senha</span>
            <input
              type="password"
              required
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
            />
            <span className="text-xs text-muted">
              Minimo de 8 caracteres, com maiuscula, minuscula e numero.
            </span>
          </label>

          <Button type="submit" disabled={isSubmitting} className="mt-2 w-full">
            {isSubmitting ? "Criando conta..." : "Criar conta"}
          </Button>
        </form>
      )}

      <p className="text-center text-sm text-muted">
        Ja possui conta?{" "}
        <Link to="/login" className="font-medium text-primary hover:underline">
          Entrar
        </Link>
      </p>
    </div>
  );
}
