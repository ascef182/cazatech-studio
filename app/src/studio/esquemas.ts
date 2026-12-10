import * as z from "zod";
import { FUNDOS, LAYOUTS } from "./opcoes";

const texto = (max: number) => z.string().trim().max(max);
export const id = z.string().uuid();

export const marcaSchema = z.strictObject({
  name: texto(40).min(1),
  handle: texto(60),
  area: texto(200),
  tone: texto(40),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  theme: z.enum(["claro", "escuro"]),
});

const slideSchema = z.strictObject({
  chamada: texto(60),
  titulo: texto(140),
  sub: texto(280),
  cta: texto(40),
  // Só nomes de uma lista: o navegador nunca manda endereço de imagem nem CSS.
  fundo: z.enum(FUNDOS).default("liso"),
  layout: z.enum(LAYOUTS).default("base"),
});

const campos = {
  title: texto(80).min(1),
  format: z.enum(["retrato", "quadrado", "stories", "linkedin"]),
  status: z.enum(["rascunho", "pronto", "postado"]),
  date: z.iso.date().nullable(),
  slides: z.array(slideSchema).min(1).max(12),
};

export const novoCarrosselSchema = z.strictObject({ brandId: id, ...campos });
export const edicaoCarrosselSchema = z.strictObject({ id, ...campos });
export const porIdSchema = z.strictObject({ id });
