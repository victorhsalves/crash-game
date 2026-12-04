export const MAILER = Symbol("MAILER");

export interface Mailer {
  sendVerificationEmail(input: { email: string; username: string; verifyUrl: string }): Promise<void>;
  sendExistingAccountRegistrationEmail(input: {
    email: string;
    forgotPasswordUrl: string;
  }): Promise<void>;
  sendPasswordResetEmail(input: {
    email: string;
    username: string;
    resetUrl: string;
  }): Promise<void>;
}
