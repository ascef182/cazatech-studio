// Composição: o texto ocupa o seu lugar e o resto sai da frente. Só contas, sem canvas, para testar
// sem navegador. Quem mede o texto é `desenhar`; quem chama é `compor.ts`.
import type { Camada, Slide } from "./opcoes";

export type Caixa = { x: number; y: number; w: number; h: number; corpo?: number };
export type CaixasDeTexto = Partial<Record<"chamada" | "titulo" | "sub" | "cta" | "gigante", Caixa>>;
export type Area = { altura: number; topo: number; base: number };
export type Problema = { tipo: "coberto" | "contraste" | "pequeno" | "fora"; onde: keyof CaixasDeTexto; camada?: string };

const LARGURA = 1080;
// Menor letra aceitável num slide de 1080 px de largura, que no celular aparece com cerca de um terço disso.
const MINIMO = { chamada: 24, titulo: 52, sub: 29, cta: 25 };
const FOLGA = 24;

const cruzamento = (a: Caixa, b: Caixa) => ({ x: Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), y: Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) });
const encosta = (a: Caixa, b: Caixa) => {
  const c = cruzamento(a, b);
  return c.x > 12 && c.y > 12;
};
const doTexto = (caixas: CaixasDeTexto) => (["chamada", "titulo", "sub", "cta"] as const).flatMap((onde) => (caixas[onde] ? [{ onde, ...caixas[onde]! }] : []));

const caixaDe = (c: Camada): Caixa => ({ x: c.x, y: c.y, w: c.w, h: c.tipo === "texto" ? Math.max(c.h, c.tamanho * 1.15) : c.h });

// Linhas, degradês e formas de fundo existem para ficar atrás do texto.
function podeFicarAtras(c: Camada, altura: number) {
  const { w, h } = caixaDe(c);
  if (c.tipo === "forma" && (c.forma === "degrade" || h <= 4 || w <= 4 || w >= LARGURA)) return true;
  const cobre = (w * h) / (LARGURA * altura);
  return cobre >= (c.tipo === "foto" ? 0.85 : 0.55) && c.atras;
}

// `textoSobre` (0 a 100) diz até onde, de cima para baixo, a camada não pode ser coberta.
function protegida(c: Camada): Caixa {
  const caixa = caixaDe(c);
  return c.textoSobre === undefined ? caixa : { ...caixa, h: (caixa.h * c.textoSobre) / 100 };
}

export function conferir(slide: Slide, caixas: CaixasDeTexto, { altura, base }: Area): Problema[] {
  const achados: Problema[] = [];
  const anotar = (p: Problema) => {
    if (!achados.some((a) => a.tipo === p.tipo)) achados.push(p);
  };
  for (const texto of doTexto(caixas)) {
    for (const c of slide.camadas ?? []) {
      if (podeFicarAtras(c, altura)) continue;
      const area = cruzamento(texto, protegida(c));
      if (area.x > 12 && area.y > 12 && area.x * area.y > texto.w * texto.h * 0.04) anotar({ tipo: "coberto", onde: texto.onde, camada: c.id });
    }
    if (slide.fundo === "imagem" && (slide.veu ?? 55) < 40) anotar({ tipo: "contraste", onde: texto.onde });
    if (caixas.gigante && slide.gigante && !slide.gigante.contorno && encosta(texto, caixas.gigante)) anotar({ tipo: "contraste", onde: texto.onde });
    if (texto.corpo !== undefined && texto.corpo < MINIMO[texto.onde]) anotar({ tipo: "pequeno", onde: texto.onde });
    if (texto.x < 0 || texto.y < 0 || texto.x + texto.w > LARGURA || texto.y + texto.h > altura - base) anotar({ tipo: "fora", onde: texto.onde });
  }
  return achados;
}

// Junta o que se encosta: arco e foto, balão e pessoa andam juntos.
function grupos(camadas: Camada[]): Camada[][] {
  let saida: Camada[][] = [];
  for (const c of camadas) {
    const vizinhos = saida.filter((g) => g.some((o) => encosta(caixaDe(o), caixaDe(c))));
    saida = [...saida.filter((g) => !vizinhos.includes(g)), [...vizinhos.flat(), c]];
  }
  return saida;
}

function envolver(camadas: Camada[]): Caixa {
  const caixas = camadas.map(caixaDe);
  const x = Math.min(...caixas.map((c) => c.x));
  const y = Math.min(...caixas.map((c) => c.y));
  return { x, y, w: Math.max(...caixas.map((c) => c.x + c.w)) - x, h: Math.max(...caixas.map((c) => c.y + c.h)) - y };
}

const entre = (valor: number, min: number, max: number) => Math.min(Math.max(valor, min), Math.max(min, max));

/** Devolve uma cópia do slide com as camadas fora do texto. Nunca muda o texto nem o original. */
export function compor(slide: Slide, caixas: CaixasDeTexto, area: Area): Slide {
  const novo = structuredClone(slide);
  const textos = doTexto(caixas);
  if (!textos.length) return novo;
  if (novo.fundo === "imagem" && (novo.veu ?? 55) < 40) novo.veu = 45;

  const topoDoTexto = Math.min(...textos.map((t) => t.y));
  const fimDoTexto = Math.max(...textos.map((t) => t.y + t.h));
  const camadas = novo.camadas ?? [];
  const moveis = camadas.filter((c) => !c.travada && !podeFicarAtras(c, area.altura));
  const mudadas = new Map<string, Camada>();

  for (const grupo of grupos(moveis)) {
    if (!grupo.some((c) => textos.some((t) => encosta(t, protegida(c))))) continue;
    const bloco = envolver(grupo);
    // Quem já sangra pela borda continua sangrando.
    const sangraEmCima = bloco.y <= 10;
    const sangraEmBaixo = bloco.y + bloco.h >= area.altura - 20;
    const faixas = [
      { de: sangraEmCima ? 0 : area.topo + 80, ate: topoDoTexto - FOLGA, emCima: true },
      { de: fimDoTexto + FOLGA, ate: sangraEmBaixo ? area.altura : area.altura - area.base - 40, emCima: false },
    ];
    const estavaEmCima = bloco.y + bloco.h / 2 < (topoDoTexto + fimDoTexto) / 2;
    const cabe = (f: (typeof faixas)[number]) => Math.min(1, (f.ate - f.de) / bloco.h);
    const faixa = faixas.sort((a, b) => cabe(b) - cabe(a) || Number(b.emCima === estavaEmCima) - Number(a.emCima === estavaEmCima))[0];
    // Sem lugar que preste, fica como está e o aviso aparece.
    if (faixa.ate - faixa.de < 160) continue;

    // Foto de ponta a ponta encurta (o corte se ajusta sozinho); o resto encolhe sem distorcer.
    const larga = grupo.find((c) => c.tipo === "foto" && c.w >= LARGURA);
    if (larga && faixa.emCima) {
      const alto = faixa.ate - larga.y;
      const diferenca = alto - larga.h;
      for (const c of grupo) mudadas.set(c.id, { ...c, h: Math.round(Math.max(2, Math.min(c.h, faixa.ate - c.y))) });
      for (const c of camadas) {
        // A faixa diagonal que fecha a foto sobe junto com ela.
        if (c.tipo === "forma" && c.forma === "retangulo" && c.w >= LARGURA && c.y <= larga.y + larga.h + 100) mudadas.set(c.id, { ...c, y: Math.round(c.y + diferenca) });
      }
      continue;
    }

    const k = Math.max(0.4, cabe(faixa));
    const w = bloco.w * k;
    const h = bloco.h * k;
    const x = bloco.x + (bloco.w - w) / 2;
    const y = !faixa.emCima && sangraEmBaixo ? area.altura - h : entre(bloco.y, faixa.de, faixa.ate - h);
    for (const c of grupo) {
      const movida = { ...c, x: Math.round(x + (c.x - bloco.x) * k), y: Math.round(y + (c.y - bloco.y) * k), w: Math.round(Math.max(10, c.w * k)), h: Math.round(Math.max(2, c.h * k)) };
      mudadas.set(c.id, movida.tipo === "texto" ? { ...movida, tamanho: Math.round(Math.max(12, movida.tamanho * k)) } : movida);
    }
  }

  // Palavra gigante cheia atrás do texto atrapalha a leitura: sobe para cima dele.
  const g = caixas.gigante;
  if (g && novo.gigante && !novo.gigante.contorno && textos.some((t) => encosta(t, g)) && topoDoTexto - FOLGA > g.h + area.topo) {
    novo.gigante.y = Math.round(entre(((topoDoTexto - FOLGA - g.h / 2) / area.altura) * 100, 0, 100));
  }
  if (novo.camadas) novo.camadas = camadas.map((c) => mudadas.get(c.id) ?? c);
  return novo;
}
