// Peças comuns aos estilos. Posições pensadas para 4:5 (1080 × 1350).
import { type Acabamento, type Elemento } from "./elementos";
import { type FotoDeExemplo } from "./fotos";
import { type Modelo } from "./modelos";
import { type CamadaDeElemento, type CamadaDeForma, type CamadaDeFoto, type CamadaDePeca, type CamadaDeTexto, type Slide } from "./opcoes";

export type Paleta = { nome: string; claro: string; escuro: string };
export type Estilo = Modelo & { grupo: "criadores" | "estilo" | "nichos" | "impacto"; paletas: Paleta[]; montar: (paleta?: Paleta) => Slide[] };

export type Parte = Partial<Slide> & { titulo: string };

export const base = () => ({ id: crypto.randomUUID(), giro: 0, opacidade: 100, sombra: 0, atras: true });

export const forma = (f: CamadaDeForma["forma"], x: number, y: number, w: number, h = w, extra: Partial<CamadaDeForma> = {}): CamadaDeForma =>
  ({ ...base(), tipo: "forma", forma: f, x, y, w, h, cor: "marca", raio: 0, ...extra });

export const peca = (elemento: Elemento, acabamento: Acabamento, x: number, y: number, tamanho: number, extra: Partial<CamadaDeElemento> = {}): CamadaDeElemento =>
  ({ ...base(), tipo: "elemento", elemento, acabamento, x, y, w: tamanho, h: tamanho, sombra: 45, ...extra });

export const escrito = (texto: string, x: number, y: number, w: number, extra: Partial<CamadaDeTexto> = {}): CamadaDeTexto =>
  ({ ...base(), tipo: "texto", x, y, w, h: 40, texto, fonte: "moderna", tamanho: 34, peso: 700, cor: "#ffffff", alinhar: "center", atras: false, ...extra });

export const etiqueta = (texto: string, x: number, y: number, w: number, extra: Partial<CamadaDeTexto> = {}) => escrito(texto, x, y, w, { caixa: "marca", ...extra });

export const estrela = (x: number, y: number, tamanho: number, cor = "#ffffff") => forma("brilho", x, y, tamanho, tamanho, { cor, atras: false });

export function montar(partes: Parte[], comum: Partial<Slide>): Slide[] {
  return partes.map((p) => ({ chamada: "", sub: "", cta: "", fundo: "liso", layout: "topo", ...comum, ...p }));
}

export const criar = (grupo: Estilo["grupo"], nome: string, descricao: string, paletas: Paleta[], fazer: (p: Paleta) => Slide[]): Estilo => ({
  grupo,
  nome,
  descricao,
  paletas,
  slides: [],
  montar: (paleta) => fazer(paleta ?? paletas[0]),
});

type Nome = FotoDeExemplo extends `exemplo:${infer N}` ? N : never;

export const foto = (nome: Nome, x: number, y: number, w: number, h: number, extra: Partial<CamadaDeFoto> = {}): CamadaDeFoto =>
  ({ ...base(), tipo: "foto", imagem: `exemplo:${nome}`, raio: 0, x, y, w, h, ...extra });

// Moldura de pessoa recortada: quem trocar a foto ganha o recorte automático.
export const recorte = (nome: "notebook" | "fones" | "sorriso" | "camera" | "oculos" | "saude", x: number, y: number, w: number, h: number, extra: Partial<CamadaDeFoto> = {}) =>
  foto(`${nome}-recorte`, x, y, w, h, { recorte: true, ...extra });

export const social = (tipo: CamadaDePeca["peca"], x: number, y: number, w: number, h: number, texto: string, extra: Partial<CamadaDePeca> = {}): CamadaDePeca =>
  ({ ...base(), tipo: "peca", peca: tipo, x, y, w, h, texto, cor: "marca", atras: false, sombra: 30, ...extra });

export const exemplo = (nome: Nome): FotoDeExemplo => `exemplo:${nome}`;
