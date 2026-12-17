// O que se pede ao modelo e o que se aceita de volta. A IA escreve; o estilo desenha.
import * as z from "zod";
import { ELEMENTOS } from "../elementos";

const campo = { type: "string" };
export const FORMATO_DA_RESPOSTA = {
  type: "object",
  additionalProperties: false,
  required: ["nome", "legenda", "slides"],
  properties: {
    nome: campo,
    legenda: campo,
    slides: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["chamada", "titulo", "sub", "cta", "foto", "objeto", "destaque"],
        properties: { chamada: campo, titulo: campo, sub: campo, cta: campo, foto: campo, objeto: { type: "string", enum: Object.keys(ELEMENTOS) }, destaque: campo },
      },
    },
  },
};

export const INSTRUCOES = `Você escreve carrosséis para redes sociais em português do Brasil, com acentuação correta.
Regras:
- Primeiro slide: capa que dá vontade de arrastar. Último: convite para uma ação simples.
- "titulo" tem no máximo 8 palavras, com uma delas entre asteriscos para destaque, assim: *palavra*.
- "chamada" é um rótulo de 1 a 3 palavras. "sub" é uma frase curta de até 18 palavras, ou vazio.
- "cta" só no último slide (até 4 palavras); nos outros, vazio.
- "foto" descreve em uma frase uma fotografia que combine com o slide, sem texto escrito nela.
- "objeto" é o objeto 3D que melhor representa o slide; evite repetir. Opções (código = o que é): ${Object.entries(ELEMENTOS).map(([id, [nome]]) => `${id} = ${nome}`).join("; ")}.
- "destaque" é uma frase de 2 a 4 palavras, como um bilhete colado no slide.
- "legenda" é o texto da publicação, com até 600 caracteres e poucas hashtags.
- Não invente números, preços, depoimentos nem promessas de resultado. Em saúde, direito e finanças, informe sem prometer.`;

export const OBJETIVOS = ["Ensinar", "Vender", "Engajar", "Apresentar"] as const;
export type Intencao = { objetivo?: (typeof OBJETIVOS)[number]; publico?: string };

export const pedidoDoCarrossel = (tema: string, quantos: number, marca: { name: string; area: string; tone: string }, { objetivo, publico }: Intencao = {}) =>
  [`Faça um carrossel com exatamente ${quantos} slides.`, `Tema: ${tema}`, objetivo && `Objetivo: ${objetivo.toLowerCase()}`, publico && `Público: ${publico}`, `Marca: ${marca.name}`, marca.area && `Ramo: ${marca.area}`, marca.tone && `Tom de voz: ${marca.tone}`]
    .filter(Boolean)
    .join("\n");

// A resposta do modelo é dado de fora: confere o tipo e corta no limite de cada campo.
const ate = (max: number) => z.string().transform((s) => s.trim().slice(0, max));
export const respostaSchema = z.object({
  nome: ate(80),
  legenda: ate(2200),
  slides: z.array(z.object({ chamada: ate(60), titulo: ate(140), sub: ate(280), cta: ate(40), foto: ate(300), objeto: ate(40).catch(""), destaque: ate(40).catch("") })).min(1),
});
export type CarrosselDaIA = z.infer<typeof respostaSchema>;

// `direcao` é a proposta de arte que vale para todas as imagens do carrossel.
export const pedidoDaFoto = (descricao: string, recorte: boolean, direcao = "") =>
  `${descricao}.${direcao ? ` Direção de arte: ${direcao}.` : ""} Fotografia realista, luz natural, sem nenhum texto, logotipo ou marca d'água.` +
  (recorte ? " Um único assunto, inteiro e centralizado, sobre fundo liso e claro, para ser recortado." : "");
