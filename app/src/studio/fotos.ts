// Fotos de exemplo que vêm com o app (CC0, ver CREDITOS.md). O servidor só aceita estes nomes.
export const FOTOS_DE_EXEMPLO = [
  "exemplo:notebook", "exemplo:notebook-recorte",
  "exemplo:fones", "exemplo:fones-recorte",
  "exemplo:sorriso", "exemplo:sorriso-recorte",
  "exemplo:camera", "exemplo:camera-recorte",
  "exemplo:oculos", "exemplo:oculos-recorte",
  "exemplo:saude", "exemplo:saude-recorte",
  "exemplo:cafe", "exemplo:creme", "exemplo:sala", "exemplo:sala-quente", "exemplo:casa", "exemplo:fachada",
] as const;
export type FotoDeExemplo = (typeof FOTOS_DE_EXEMPLO)[number];

const prontas = new Map<string, HTMLImageElement>();
const buscas = new Map<string, Promise<unknown>>();

export const fotoPronta = (nome: string) => prontas.get(nome);

function carregar(nome: string) {
  if (!buscas.has(nome)) {
    const img = new Image();
    img.src = `/fotos/${nome.slice("exemplo:".length)}.webp`;
    buscas.set(nome, img.decode().then(() => prontas.set(nome, img), () => buscas.delete(nome)));
  }
  return buscas.get(nome);
}

type ComFotos = { imagem?: string; camadas?: readonly object[] };

export function carregarFotos(slides: ComFotos[]) {
  const usadas = slides.flatMap((s) => [s.imagem, ...(s.camadas ?? []).map((c) => (c as { imagem?: string }).imagem)]);
  return Promise.all(usadas.filter((n): n is string => (FOTOS_DE_EXEMPLO as readonly string[]).includes(n ?? "")).map(carregar));
}
