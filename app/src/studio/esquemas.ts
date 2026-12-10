import * as z from "zod";
import { FONTES, FUNDOS, LAYOUTS, MAXIMO_DE_BYTES_DA_IMAGEM } from "./opcoes";

const texto = (max: number) => z.string().trim().max(max);
export const id = z.string().uuid();

export const marcaSchema = z.strictObject({
  name: texto(40).min(1),
  handle: texto(60),
  area: texto(200),
  tone: texto(40),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  theme: z.enum(["claro", "escuro"]),
  font: z.enum(Object.keys(FONTES) as [keyof typeof FONTES]).default("moderna"),
  logoId: id.nullable().default(null),
});

// Só PNG, JPEG e WebP em base64. SVG fica de fora porque pode carregar script.
export const imagemSchema = z.strictObject({
  kind: z.enum(["logo", "fundo"]),
  dataUrl: z
    .string()
    .max(Math.ceil((MAXIMO_DE_BYTES_DA_IMAGEM * 4) / 3) + 40)
    .regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/),
});

const slideSchema = z.strictObject({
  chamada: texto(60),
  titulo: texto(140),
  sub: texto(280),
  cta: texto(40),
  // Só nomes de uma lista: o navegador nunca manda endereço de imagem nem CSS.
  fundo: z.enum(FUNDOS).default("liso"),
  layout: z.enum(LAYOUTS).default("base"),
  imagem: id.optional(),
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
