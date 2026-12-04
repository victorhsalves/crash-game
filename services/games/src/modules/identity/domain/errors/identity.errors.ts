export class IdentityError extends Error {
  public constructor(
    public readonly code: string,
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = "IdentityError";
  }
}

export const IdentityErrors = {
  invalidCredentials: () =>
    new IdentityError("auth.invalid_credentials", 401, "E-mail ou senha invalidos."),
  emailNotVerified: () =>
    new IdentityError(
      "auth.email_not_verified",
      403,
      "Confirme seu e-mail antes de entrar.",
    ),
  unavailable: () =>
    new IdentityError(
      "auth.unavailable",
      503,
      "Servico de autenticacao temporariamente indisponivel.",
    ),
  weakPassword: () =>
    new IdentityError(
      "identity.weak_password",
      400,
      "A senha deve ter entre 8 e 128 caracteres, com maiuscula, minuscula e numero, sem conter o e-mail ou usuario.",
    ),
  usernameTaken: () =>
    new IdentityError(
      "identity.username_taken",
      409,
      "Este nome de usuario ja esta em uso.",
    ),
  emailTaken: () =>
    new IdentityError("identity.email_taken", 409, "Este e-mail ja esta cadastrado."),
  invalidToken: () =>
    new IdentityError(
      "identity.invalid_token",
      400,
      "Link invalido ou expirado. Solicite um novo.",
    ),
  mailFailed: () =>
    new IdentityError(
      "identity.mail_failed",
      502,
      "Nao foi possivel enviar o e-mail agora. Tente novamente em instantes.",
    ),
  forbiddenOrigin: () =>
    new IdentityError("auth.forbidden_origin", 403, "Origem da requisicao nao permitida."),
};
