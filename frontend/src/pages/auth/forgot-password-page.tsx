import { Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { authApi } from "@/services/auth/auth.api";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setIsSubmitting(true);
    try {
      const response = await authApi.forgotPassword(email.trim());
      setDoneMessage(response.message);
    } catch {
      setDoneMessage(
        "Se o e-mail estiver cadastrado e confirmado, enviaremos instrucoes de redefinicao.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 py-8 sm:py-16">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Esqueci minha senha</h1>
        <p className="mt-1 text-sm text-muted">
          Informe seu e-mail para receber um link de redefinicao de senha.
        </p>
      </div>

      {doneMessage ? (
        <div className="space-y-4 rounded-xl border border-primary/30 bg-primary/10 p-6 text-sm text-foreground">
          <p className="text-muted">{doneMessage}</p>
          <Link to="/login" className="inline-block font-semibold text-primary hover:underline">
            Voltar para o login
          </Link>
        </div>
      ) : (
        <form
          onSubmit={(event) => void handleSubmit(event)}
          className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-6"
        >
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

          <Button type="submit" disabled={isSubmitting} className="mt-2 w-full">
            {isSubmitting ? "Enviando..." : "Enviar link de redefinicao"}
          </Button>
        </form>
      )}

      <p className="text-center text-sm text-muted">
        Lembrou a senha?{" "}
        <Link to="/login" className="font-medium text-primary hover:underline">
          Entrar
        </Link>
      </p>
    </div>
  );
}
