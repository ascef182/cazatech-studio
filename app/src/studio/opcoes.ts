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
  condensada: "Anton",
  display: "DM Serif Display",
  assinatura: "Pinyon Script",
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
  condensada: "Condensada",
  display: "Serifa de capa",
  assinatura: "Assinatura",
};
export const MAXIMO_DE_CAMADAS = 12;
// O que enche a conta é o espaço, não a quantidade (em média, 140 KB por imagem).
export const MAXIMO_DE_BYTES_NA_CONTA = 150_000_000;
// Trava contra laço ou abuso.
export const MAXIMO_DE_IMAGENS = 2000;
export const MAXIMO_DE_BYTES_DA_IMAGEM = 900_000;
export const FORMATOS = {
  retrato: { nome: "4:5", altura: 1350, topo: 90, base: 90 },
  quadrado: { nome: "1:1", altura: 1080, topo: 80, base: 80 },
  stories: { nome: "9:16", altura: 1920, topo: 250, base: 280 },
  linkedin: { nome: "LinkedIn", altura: 1350, topo: 90, base: 90 },
} as const;

export type Formato = keyof typeof FORMATOS;
export type Slide = {
  ajustes?: Partial<Record<TextoDoSlide, Ajuste>>;
  // Identidade do slide enquanto a IA ainda está entregando as imagens.
  chave?: string;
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
  // Tamanho do título em %, para a composição dar espaço à imagem. Sem isto, 100.
  escalaTitulo?: number;
  corTexto?: string;
  rodape?: { mostrar: boolean; texto: string };
  camadas?: Camada[];
  caixaAlta?: boolean;
  // Palavra enorme atrás de tudo. `y` é a altura do centro (0 a 100).
  gigante?: { texto: string; contorno: boolean; fonte?: Fonte; y?: number; cor?: string };
  granulado?: boolean;
  // Em "tres" e "pilulas", o texto é dividido por "/".
  cabecalho?: { mostrar: boolean; texto: string; estilo?: (typeof CABECALHOS)[number] };
  // Palavras entre *asteriscos* trocam também de fonte.
  fonteDestaque?: Fonte;
  textura?: (typeof TEXTURAS)[number];
  // Qual parte da foto de fundo aparece (0 = esquerda, 100 = direita).
  focoDoFundo?: number;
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
export const CABECALHOS = ["numero", "tres", "pilulas"] as const;
export const TEXTURAS = ["amassado", "trama"] as const;
export const PECAS = ["notificacao", "balao", "selo", "barra", "arraste", "nota", "codigo", "celular", "notebook"] as const;
export const MASCARAS = ["arco", "circulo"] as const;

export const FORMAS = ["retangulo", "elipse", "brilho", "anel", "esfera", "arco", "fita", "rasgado", "seta", "rabisco", "degrade"] as const;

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
  // Travada: não anda nem é apagada sem destravar.
  travada?: boolean;
  // De cima para baixo, quanto (%) o texto do modelo não deve cobrir. Sem isto, a camada inteira.
  textoSobre?: number;
};

// Textos do modelo que a pessoa pode arrastar. `x` e `y` são o deslocamento; `escala` em %.
export const TEXTOS_DO_SLIDE = ["chamada", "titulo", "sub", "cta"] as const;
export type TextoDoSlide = (typeof TEXTOS_DO_SLIDE)[number];
export type Ajuste = { x: number; y: number; escala?: number };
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
// Peças de rede social com texto editável. A altura segue a caixa; linhas separadas por quebra.
export type CamadaDePeca = Base & { tipo: "peca"; peca: (typeof PECAS)[number]; texto: string; cor: string };
export type Camada = CamadaDeTexto | CamadaDeFoto | CamadaDeForma | CamadaDeElemento | CamadaDePeca;
export type DadosDaMarca = { name: string; handle: string; color: string; theme: string; font: string; logoId: string | null };
export type Imagens = Map<string, HTMLImageElement>;
