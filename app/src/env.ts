import { defineEnvValidationSchema } from "wasp/env";
import * as z from "zod";

// Variáveis próprias do servidor entram aqui, sempre validadas na partida.
export const serverEnvValidationSchema = defineEnvValidationSchema(
  z.object({
    // Cifra as chaves de IA no banco. Sem ele, a IA fica desligada.
    SEGREDO_DAS_CHAVES: z.string().min(32, "SEGREDO_DAS_CHAVES precisa de 32 caracteres ou mais.").optional(),
  }),
);
