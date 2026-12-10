import { type GetPasswordResetEmailContentFn, type GetVerificationEmailContentFn } from "wasp/server/auth";

export const getVerificationEmailContent: GetVerificationEmailContentFn = ({ verificationLink }) => ({
  subject: "Confirme o seu e-mail",
  text: `Confirme o seu e-mail para entrar no CazaTech Studio: ${verificationLink}`,
  html: `<p>Confirme o seu e-mail para entrar no CazaTech Studio.</p><p><a href="${verificationLink}">Confirmar e-mail</a></p>`,
});

export const getPasswordResetEmailContent: GetPasswordResetEmailContentFn = ({ passwordResetLink }) => ({
  subject: "Criar uma nova senha",
  text: `Crie uma nova senha: ${passwordResetLink}`,
  html: `<p><a href="${passwordResetLink}">Criar uma nova senha</a></p><p>Se não foi você, ignore este e-mail.</p>`,
});
