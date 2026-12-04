import { Injectable, Logger } from "@nestjs/common";
import nodemailer, { type Transporter } from "nodemailer";
import type { Mailer } from "../../domain/ports/mailer";

const PRODUCT_NAME = "Crash Game";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderHtml(title: string, greeting: string, paragraphs: string[], ctaLabel: string, url: string): string {
  const safeTitle = escapeHtml(title);
  const safeGreeting = escapeHtml(greeting);
  const safeUrl = escapeHtml(url);
  const safeCta = escapeHtml(ctaLabel);
  const bodyHtml = paragraphs
    .map((p) => `<p style="margin:0 0 12px;color:#cbd5e1;font-size:15px;line-height:1.5;">${escapeHtml(p)}</p>`)
    .join("");

  return `<!doctype html>
<html lang="pt-BR">
<body style="margin:0;padding:24px;background:#090d16;font-family:system-ui,-apple-system,sans-serif;">
  <div style="max-width:520px;margin:0 auto;background:#111827;border:1px solid #1f2937;border-radius:12px;padding:28px;">
    <h1 style="margin:0 0 16px;color:#f8fafc;font-size:20px;">${safeTitle}</h1>
    <p style="margin:0 0 12px;color:#f8fafc;font-size:15px;">${safeGreeting}</p>
    ${bodyHtml}
    <p style="margin:24px 0;">
      <a href="${safeUrl}" style="display:inline-block;padding:12px 20px;background:#22c55e;color:#052e16;font-weight:700;text-decoration:none;border-radius:8px;">${safeCta}</a>
    </p>
    <p style="margin:16px 0 0;color:#94a3b8;font-size:12px;word-break:break-all;">
      Se o botao nao funcionar, copie e abra este link: ${safeUrl}
    </p>
  </div>
</body>
</html>`;
}

@Injectable()
export class NodemailerMailerAdapter implements Mailer {
  private readonly logger = new Logger(NodemailerMailerAdapter.name);
  private readonly transportMode: "smtp" | "log";
  private readonly fromAddress: string;
  private readonly transporter: Transporter | null;

  public constructor() {
    const isProd = process.env.NODE_ENV === "production";
    const mode = (process.env.MAIL_TRANSPORT || (isProd ? "smtp" : "log")).toLowerCase();

    if (mode !== "smtp" && mode !== "log") {
      throw new Error(`MAIL_TRANSPORT must be "smtp" or "log", got "${mode}".`);
    }
    if (isProd && mode === "log") {
      throw new Error('MAIL_TRANSPORT="log" is not allowed in production.');
    }

    this.transportMode = mode;
    const rawFrom = process.env.MAIL_FROM || process.env.MAIL_USER || "no-reply@localhost";
    this.fromAddress = rawFrom.includes("<") ? rawFrom : `"${PRODUCT_NAME}" <${rawFrom}>`;

    if (mode === "smtp") {
      const host = process.env.MAIL_HOST;
      const user = process.env.MAIL_USER;
      const pass = process.env.MAIL_PASSWORD;
      const port = Number(process.env.MAIL_PORT || "587");
      const secure = process.env.MAIL_SECURE === "true";
      const requireTLS = process.env.MAIL_REQUIRE_TLS !== "false";

      if (!host || !user || !pass) {
        throw new Error("MAIL_HOST, MAIL_USER and MAIL_PASSWORD are required when MAIL_TRANSPORT=smtp.");
      }

      this.transporter = nodemailer.createTransport({
        host,
        port,
        secure,
        requireTLS,
        auth: { user, pass },
      });
    } else {
      this.transporter = null;
    }
  }

  public async sendVerificationEmail(input: {
    email: string;
    username: string;
    verifyUrl: string;
  }): Promise<void> {
    const subject = "Confirme seu e-mail";
    const text = [
      `Ola, ${input.username}!`,
      "",
      "Confirme seu e-mail para ativar sua conta no Crash Game e receber 20 Fichas ficticias para jogar.",
      `Link de confirmacao (valido por 48 horas): ${input.verifyUrl}`,
    ].join("\n");
    const html = renderHtml(
      subject,
      `Ola, ${input.username}!`,
      [
        "Confirme seu e-mail para ativar sua conta no Crash Game e receber 20 Fichas ficticias para jogar.",
        "Este link e valido por 48 horas.",
      ],
      "Confirmar e-mail",
      input.verifyUrl,
    );

    await this.deliver(input.email, subject, text, html, input.verifyUrl);
  }

  public async sendExistingAccountRegistrationEmail(input: {
    email: string;
    forgotPasswordUrl: string;
  }): Promise<void> {
    const subject = "Tentativa de cadastro";
    const text = [
      "Ola!",
      "",
      "Alguem tentou criar uma conta no Crash Game com este e-mail, mas ele ja esta cadastrado.",
      "Nenhuma alteracao foi feita. Se voce esqueceu sua senha, redefina pelo link abaixo:",
      input.forgotPasswordUrl,
    ].join("\n");
    const html = renderHtml(
      subject,
      "Ola!",
      [
        "Alguem tentou criar uma conta no Crash Game com este e-mail, mas ele ja esta cadastrado.",
        "Nenhuma alteracao foi feita. Se voce esqueceu sua senha, use o link abaixo:",
      ],
      "Redefinir senha",
      input.forgotPasswordUrl,
    );

    await this.deliver(input.email, subject, text, html, input.forgotPasswordUrl);
  }

  public async sendPasswordResetEmail(input: {
    email: string;
    username: string;
    resetUrl: string;
  }): Promise<void> {
    const subject = "Redefinicao de senha";
    const text = [
      `Ola, ${input.username}!`,
      "",
      "Recebemos um pedido para redefinir a senha da sua conta no Crash Game.",
      `Use o link abaixo (valido por 1 hora, uso unico): ${input.resetUrl}`,
    ].join("\n");
    const html = renderHtml(
      subject,
      `Ola, ${input.username}!`,
      [
        "Recebemos um pedido para redefinir a senha da sua conta no Crash Game.",
        "Este link e valido por 1 hora e pode ser usado apenas uma vez.",
      ],
      "Redefinir senha",
      input.resetUrl,
    );

    await this.deliver(input.email, subject, text, html, input.resetUrl);
  }

  private async deliver(
    to: string,
    subject: string,
    text: string,
    html: string,
    actionUrl: string,
  ): Promise<void> {
    if (this.transportMode === "log" || !this.transporter) {
      this.logger.log(`[mail:log] subject="${subject}" link=${actionUrl}`);
      return;
    }

    await this.transporter.sendMail({
      from: this.fromAddress,
      to,
      subject,
      text,
      html,
    });
  }
}
