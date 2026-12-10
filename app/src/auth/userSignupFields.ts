import { defineUserSignupFields } from "wasp/auth/providers/types";
import { z } from "zod";

const emailSchema = z.object({ email: z.string().email().max(200) });

export const getEmailUserFields = defineUserSignupFields({
  email: (data) => emailSchema.parse(data).email.trim().toLowerCase(),
});

// Só aceita contas do Google com e-mail confirmado.
const googleSchema = z.object({
  profile: z.object({ email: z.string().email(), email_verified: z.literal(true) }),
});

export const getGoogleUserFields = defineUserSignupFields({
  email: (data) => googleSchema.parse(data).profile.email.toLowerCase(),
});

export function getGoogleAuthConfig() {
  return { scopes: ["profile", "email"] };
}
