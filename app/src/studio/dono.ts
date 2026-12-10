import { HttpError } from "wasp/server";
import * as z from "zod";

/** Toda operação começa aqui: devolve o id do usuário logado, nunca um id enviado pelo navegador. */
export function exigirUsuario(context: { user?: { id: string } | null }): string {
  if (!context.user) throw new HttpError(401, "Entre na sua conta.");
  return context.user.id;
}

/** Mesma resposta para "não existe" e "é de outra pessoa". */
export function naoEncontrado(): never {
  throw new HttpError(404, "Não encontrado.");
}

export function validar<S extends z.ZodType>(schema: S, args: unknown): z.infer<S> {
  const resultado = schema.safeParse(args);
  if (!resultado.success) throw new HttpError(400, "Dados inválidos.");
  return resultado.data;
}
