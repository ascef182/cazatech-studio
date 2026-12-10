// Usado pelo servidor (validação) e pelo navegador (desenho).
import { type Acabamento, type Elemento } from "./elementos";
export const FUNDOS = ["noite", "papel", "liso", "cor", "gradiente", "manchas", "aneis", "imagem"] as const;
export const LAYOUTS = ["capa", "topo", "base", "centro", "destaque", "numero", "citacao", "dividido"] as const;
// Versão aberta (rodando no seu computador): sem planos e sem marca d'água.
// Mude para `false` numa versão hospedada com teste grátis.
export const VERSAO_ABERTA: boolean = true;

export const FONTES = {
  moderna: "Figtree",
  elegante: "Fraunces",
  amigavel: "Nunito",
  geometrica: "Montserrat",
  editorial: "Playfair Display",
  impacto: "Bebas Neue",
  manuscrita: "Caveat",
  pesada: "Archivo Black",
  classica: "Cormorant Garamond",
  marcador: "Permanent Marker",
} as const;
export const NOMES_DE_FONTE: Record<keyof typeof FONTES, string> = {
  moderna: "Moderna",
  elegante: "Elegante",
  amigavel: "Amigável",
  geometrica: "Geométrica",
  editorial: "Editorial",
  impacto: "Impacto",
  manuscrita: "Manuscrita",
  pesada: "Pesada",
  classica: "Clássica",
  marcador: "Pincel atômico",
};
export const MAXIMO_DE_CAMADAS = 12;
export const MAXIMO_DE_IMAGENS = 60;
export const MAXIMO_DE_BYTES_DA_IMAGEM = 900_000;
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
  veu?: number;
  sombraTexto?: boolean;
  fonteTitulo?: Fonte;
  corTexto?: string;
  rodape?: { mostrar: boolean; texto: string };
  camadas?: Camada[];
  caixaAlta?: boolean;
  gigante?: { texto: string; contorno: boolean };
  granulado?: boolean;
  cabecalho?: { mostrar: boolean; texto: string };
  // Cor própria do fundo; sem ela, o fundo segue a marca.
  corFundo?: string;
  fonteTexto?: Fonte;
  pesoTitulo?: 300 | 500 | 700;
  italico?: boolean;
  // Palavras entre *asteriscos* ganham uma tarja em vez de só mudar de cor.
  marcaTexto?: boolean;
  botao?: (typeof BOTOES)[number];
  moldura?: { cor: string; largura: number; recuo: number };
};

export const BOTOES = ["pilula", "bloco", "linha"] as const;
export const MASCARAS = ["arco", "circulo"] as const;

export const FORMAS = ["retangulo", "elipse", "brilho", "anel", "esfera", "arco", "fita", "rasgado", "seta", "rabisco"] as const;

export type Fonte = keyof typeof FONTES;
type Base = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  giro: number;
  opacidade: number;
  sombra: number;
  atras: boolean;
  borda?: { cor: string; largura: number };
  // Sombra chapada, sem esfumar.
  sombraDura?: boolean;
  // Contorno branco em volta do recorte, como um adesivo.
  adesivo?: boolean;
};
export type CamadaDeTexto = Base & {
  tipo: "texto";
  texto: string;
  fonte: Fonte;
  tamanho: number;
  peso: 300 | 500 | 700;
  cor: string;
  alinhar: "left" | "center" | "right";
  // Fundo em pílula atrás do texto; "marca" acompanha a cor da marca.
  caixa?: string;
};
export const FILTROS = ["pb", "granulado"] as const;
// `recorte`: a moldura espera uma foto sem fundo, apoiada embaixo. `foco` e `zoom` enquadram a foto.
export type CamadaDeFoto = Base & {
  tipo: "foto";
  imagem: string;
  raio: number;
  brilho?: number;
  mascara?: (typeof MASCARAS)[number];
  recorte?: boolean;
  filtro?: (typeof FILTROS)[number];
  zoom?: number;
  foco?: { x: number; y: number };
};
export type CamadaDeForma = Base & { tipo: "forma"; forma: (typeof FORMAS)[number]; cor: string; raio: number };
// `tingir` pinta o acabamento branco com a cor da marca.
export type CamadaDeElemento = Base & { tipo: "elemento"; elemento: Elemento; acabamento: Acabamento; tingir?: boolean; brilho?: number };
export type Camada = CamadaDeTexto | CamadaDeFoto | CamadaDeForma | CamadaDeElemento;
export type DadosDaMarca = { name: string; handle: string; color: string; theme: string; font: string; logoId: string | null };
export type Imagens = Map<string, HTMLImageElement>;
