import { Link, useSearch } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";

const steps = [
  {
    number: "01",
    title: "Defina suas Fichas",
    description:
      "Na janela de apostas antes de cada rodada, escolha quantas Fichas deseja colocar em jogo.",
  },
  {
    number: "02",
    title: "Acompanhe o multiplicador",
    description:
      "Quando a rodada comeca, o multiplicador sobe em tempo real a partir de 1,00x. Quanto mais tempo esperar, maior o retorno potencial.",
  },
  {
    number: "03",
    title: "Faca cashout antes do crash",
    description:
      "Encerre sua aposta antes que a curva pare. Se fizer cashout a tempo, voce recebe suas Fichas multiplicadas. Se crashar antes, perde a aposta da rodada.",
  },
  {
    number: "04",
    title: "Resultado verificavel (Provably Fair)",
    description:
      "Cada rodada e gerada por uma cadeia criptografica de hashes. Ao final, voce pode auditar o ponto de crash diretamente na interface.",
  },
];

export function HomePage() {
  const { isAuthenticated } = useAuth();
  const search = useSearch({ from: "/" });

  if (isAuthenticated) {
    return null;
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-10 py-6 sm:py-12">
      {search.session_expired ? (
        <p className="rounded-lg border border-border bg-surface px-4 py-3 text-sm text-muted">
          Sua sessao expirou. Faca login novamente para continuar jogando.
        </p>
      ) : null}

      {search.auth_error ? (
        <p className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          {search.auth_error}
        </p>
      ) : null}

      <section className="rounded-2xl border border-border bg-surface p-6 sm:p-10">
        <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
          100% dinheiro ficticio — sem dinheiro real
        </div>

        <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
          Crash Game em tempo real com <span className="text-primary">Fichas ficticias</span>
        </h1>

        <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
          Aposte suas Fichas, acompanhe o multiplicador subir ao vivo e decida o momento exato de
          fazer cashout antes do crash. Todas as rodadas sao auditaveis com algoritmo Provably Fair.
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Link
            to="/register"
            className="inline-flex items-center justify-center rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-background transition-colors hover:bg-primary-hover"
          >
            Criar conta gratis (20 Fichas)
          </Link>
          <Link
            to="/login"
            className="inline-flex items-center justify-center rounded-lg border border-border bg-background px-5 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-surface-hover"
          >
            Ja tenho conta — Entrar
          </Link>
        </div>

        <div className="mt-8 grid gap-4 border-t border-border pt-6 sm:grid-cols-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted">Bonus de boas-vindas</p>
            <p className="mt-1 text-xl font-bold text-primary">20,00 Fichas gratis</p>
            <p className="mt-1 text-xs text-muted">
              Creditadas automaticamente ao criar sua nova conta.
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted">Zero dinheiro real</p>
            <p className="mt-1 text-xl font-bold text-foreground">Apenas entretenimento</p>
            <p className="mt-1 text-xs text-muted">
              Nao ha depositos, saques nem conversao de Fichas em dinheiro real.
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted">Transparencia</p>
            <p className="mt-1 text-xl font-bold text-foreground">Provably Fair</p>
            <p className="mt-1 text-xs text-muted">
              Verifique matematicamente a integridade de cada rodada encerrada.
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-foreground sm:text-2xl">Como funciona o jogo</h2>
          <p className="mt-1 text-sm text-muted">
            Quatro passos simples para entender a mecanica de cada rodada.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {steps.map((step) => (
            <div
              key={step.number}
              className="rounded-xl border border-border bg-surface p-5"
            >
              <span className="font-mono text-xs font-bold text-primary">{step.number}</span>
              <h3 className="mt-2 text-base font-semibold text-foreground">{step.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{step.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-border bg-surface/60 p-5 text-sm text-muted">
        <strong className="text-foreground">Aviso importante:</strong> este projeto utiliza
        exclusivamente <strong className="text-foreground">dinheiro ficticio (Fichas)</strong> para
        fins de demonstracao e diversao. Contas novas recebem{" "}
        <strong className="text-foreground">20,00 Fichas</strong> ficticias sem nenhum custo e sem
        qualquer valor monetario real.
      </section>
    </div>
  );
}
