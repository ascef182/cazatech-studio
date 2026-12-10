import { page, route, type Auth, type SocialAuthConfig, type Spec } from "@wasp.sh/spec";

import { LoginPage, SignupPage, EmailVerificationPage, RequestPasswordResetPage, PasswordResetPage } from "./paginas" with { type: "ref" };
import { getPasswordResetEmailContent, getVerificationEmailContent } from "./emails" with { type: "ref" };
import { getEmailUserFields, getGoogleAuthConfig, getGoogleUserFields } from "./userSignupFields" with { type: "ref" };

// Ligue depois de colocar GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET no .env.server
// e mude também `GOOGLE_ATIVO` em src/auth/paginas.tsx. Passo a passo em docs/GOOGLE.md.
const GOOGLE_ATIVO = false;

const google: SocialAuthConfig = {
  userSignupFields: getGoogleUserFields,
  configFn: getGoogleAuthConfig,
};

export const authConfig: Auth = {
  userEntity: "User",
  methods: {
    email: {
      fromField: { name: "CazaTech Studio", email: "nao-responda@caza-tech.com" },
      emailVerification: {
        clientRoute: "EmailVerificationRoute",
        getEmailContentFn: getVerificationEmailContent,
      },
      passwordReset: {
        clientRoute: "PasswordResetRoute",
        getEmailContentFn: getPasswordResetEmailContent,
      },
      userSignupFields: getEmailUserFields,
    },
    ...(GOOGLE_ATIVO ? { google } : {}),
  },
  onAuthFailedRedirectTo: "/login",
  onAuthSucceededRedirectTo: "/inicio",
};

export const authSpec: Spec = [
  route("LoginRoute", "/login", page(LoginPage)),
  route("SignupRoute", "/signup", page(SignupPage)),
  route("RequestPasswordResetRoute", "/request-password-reset", page(RequestPasswordResetPage)),
  route("PasswordResetRoute", "/password-reset", page(PasswordResetPage)),
  route("EmailVerificationRoute", "/email-verification", page(EmailVerificationPage)),
];
