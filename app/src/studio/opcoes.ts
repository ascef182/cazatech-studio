// Usado pelo servidor (validação) e pelo navegador (desenho).
export const FUNDOS = ["liso", "cor", "gradiente", "manchas", "aneis", "imagem"] as const;
export const LAYOUTS = ["base", "centro", "destaque", "numero", "citacao", "dividido"] as const;
export const FONTES = { moderna: "Satoshi", elegante: "Fraunces", amigavel: "Nunito" } as const;
export const MAXIMO_DE_IMAGENS = 12;
export const MAXIMO_DE_BYTES_DA_IMAGEM = 340_000;
export const FORMATOS = {
  retrato: { nome: "4:5", altura: 1350, topo: 90, base: 90 },
  quadrado: { nome: "1:1", altura: 1080, topo: 80, base: 80 },
  stories: { nome: "9:16", altura: 1920, topo: 250, base: 280 },
  linkedin: { nome: "LinkedIn", altura: 1350, topo: 90, base: 90 },
} as const;

export type Formato = keyof typeof FORMATOS;
export type Slide = {
  chamada: string;
  titulo: string;
  sub: string;
  cta: string;
  fundo: (typeof FUNDOS)[number];
  layout: (typeof LAYOUTS)[number];
  imagem?: string;
};
export type DadosDaMarca = { name: string; handle: string; color: string; theme: string; font: string; logoId: string | null };
export type Imagens = Map<string, HTMLImageElement>;
