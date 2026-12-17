// O andamento de um carrossel feito com IA, guardado junto do rascunho. Só dados e regras:
// servidor e navegador usam o mesmo, e dá para testar sem os dois.

export type Briefing = { tema: string; visual: string; quantos: number; comFotos: boolean; direcao?: string; paleta?: number };
export type Roteiro = { foto: string; objeto: string; destaque: string };
// pendente → gerando (pedido ao provedor) → gerada (imagem guardada) → feita (já está no slide).
export type Item = { chave: string; estado: "pendente" | "gerando" | "gerada" | "feita" | "falhou"; tentativas: number; desde?: number; imagem?: string; erro?: string };
export type Geracao = {
  estado: "roteiro" | "gerando" | "parcial" | "concluida" | "cancelada";
  inicio: number;
  atualizacao: number;
  briefing: Briefing;
  roteiro: Roteiro[];
  itens: Item[];
};

// Passou disso sem resposta, o pedido morreu e pode ser refeito.
const ESPERA_MAXIMA = 4 * 60_000;
export const MAXIMO_DE_TENTATIVAS = 5;

export const criarGeracao = (briefing: Briefing, roteiro: Roteiro[], agora: number): Geracao => ({ estado: "roteiro", inicio: agora, atualizacao: agora, briefing, roteiro, itens: [] });

type Revisao = { roteiro: Roteiro[] } & Partial<Pick<Briefing, "visual" | "comFotos" | "direcao" | "paleta">>;

/** Mudanças da revisão. Depois que a geração começa, devolve null: o roteiro não muda mais. */
export function revisar(g: Geracao, { roteiro, ...escolhas }: Revisao, agora: number): Geracao | null {
  if (g.estado !== "roteiro") return null;
  return { ...g, roteiro, briefing: { ...g.briefing, ...escolhas, quantos: roteiro.length }, atualizacao: agora };
}

function comEstado(g: Geracao, agora: number): Geracao {
  const estado = g.estado === "cancelada" ? g.estado : g.itens.every((i) => i.estado === "feita") ? "concluida" : g.itens.some((i) => i.estado === "falhou") ? "parcial" : "gerando";
  return { ...g, estado, atualizacao: agora };
}

/** Depois de vestir o roteiro: uma imagem por slide, identificado por `chave`. */
export function planejar(g: Geracao, chaves: string[], agora: number): Geracao {
  return comEstado({ ...g, estado: "gerando", itens: g.briefing.comFotos ? chaves.map((chave) => ({ chave, estado: "pendente", tentativas: 0 })) : [] }, agora);
}

export const pendentes = (g: Geracao): Item[] => (g.estado === "cancelada" ? [] : g.itens.filter((i) => i.estado !== "feita"));

export const resumir = (g: Geracao) => ({ total: g.itens.length, feitas: g.itens.filter((i) => i.estado === "feita").length, falhas: g.itens.filter((i) => i.estado === "falhou").length });

export type Registro = { estado: "gerada" | "feita" | "falhou"; imagem?: string; erro?: string };

export function registrar(g: Geracao, chave: string, registro: Registro, agora: number): Geracao {
  return comEstado({ ...g, itens: g.itens.map((i) => (i.chave === chave ? { ...i, erro: undefined, desde: undefined, ...registro } : i)) }, agora);
}

type Reserva = { acao: "pedir"; geracao: Geracao } | { acao: "usar"; imagem: string } | { acao: "esperar" } | { acao: "desistir" };

/** Decide, antes de gastar, se a imagem precisa mesmo ser pedida. */
export function reservar(g: Geracao, chave: string, agora: number): Reserva {
  const item = g.itens.find((i) => i.chave === chave);
  if (!item || g.estado === "cancelada" || item.estado === "feita") return { acao: "desistir" };
  if (item.imagem) return { acao: "usar", imagem: item.imagem };
  if (item.estado === "gerando" && agora - (item.desde ?? 0) < ESPERA_MAXIMA) return { acao: "esperar" };
  if (item.tentativas >= MAXIMO_DE_TENTATIVAS) return { acao: "desistir" };
  const itens = g.itens.map((i): Item => (i.chave === chave ? { ...i, estado: "gerando", desde: agora, tentativas: i.tentativas + 1, erro: undefined } : i));
  return { acao: "pedir", geracao: { ...g, itens, atualizacao: agora } };
}
