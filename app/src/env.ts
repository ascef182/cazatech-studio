import { defineEnvValidationSchema } from "wasp/env";
import * as z from "zod";

// Variáveis próprias do servidor entram aqui, sempre validadas na partida.
export const serverEnvValidationSchema = defineEnvValidationSchema(z.object({}));
