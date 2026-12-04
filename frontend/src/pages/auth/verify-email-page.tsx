import { Link, useSearch } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { parseApiError } from "@/services/api/api-error";
import { authApi } from "@/services/auth/auth.api";

export function VerifyEmailPage() {
  const search = useSearch({ from: "/verify-email" });
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState<string>("");
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    if (!search.token) {
      setStatus("error");
      setMessage("Link de confirmacao invalido ou incompleto.");
      return;
    }

    void authApi
      .verifyEmail(search.token)
      .then((res) => {
        setStatus("success");
        setMessage(res.message);
      })
      .catch((error) => {
        const parsed = parseApiError(error);
        setStatus("error");
        setMessage(
          typeof parsed.message === "string"
            ? parsed.message
            : "Link invalido ou expirado. Tente reenviar a confirmacao pelo login.",
        );
      });
  }, [search.token]);

  if (status === "loading") {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-16 text-center">
        <LoadingSpinner />
        <p className="text-sm text-muted">Confirmando seu e-mail...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 py-12 sm:py-20">
      <div
        className={`space-y-4 rounded-xl border p-6 text-sm ${
          status === "success"
            ? "border-primary/30 bg-primary/10 text-foreground"
            : "border-danger/30 bg-danger/10 text-danger"
        }`}
      >
        <h1 className="text-xl font-bold">
          {status === "success" ? "E-mail confirmado!" : "Nao foi possivel confirmar"}
        </h1>
        <p className={status === "success" ? "text-muted" : "text-danger"}>{message}</p>
        <Link
          to="/login"
          className="inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-background hover:bg-primary-hover"
        >
          Ir para o login
        </Link>
      </div>
    </div>
  );
}
