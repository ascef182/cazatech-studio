// Onde cada imagem aparece: slides, logos e gerações ainda não terminadas.
type ComSlides = { title: string; slides: unknown; geracao?: unknown };
type ComLogo = { name: string; logoId: string | null };
type Slides = { imagem?: string; camadas?: { imagem?: string }[] }[];

export function ondeSaoUsadas(carrosseis: ComSlides[], marcas: ComLogo[]): Map<string, string[]> {
  const usos = new Map<string, string[]>();
  const anotar = (id: string | undefined | null, onde: string) => {
    if (!id) return;
    const lugares = usos.get(id) ?? [];
    if (!lugares.includes(onde)) usos.set(id, [...lugares, onde]);
  };
  for (const c of carrosseis) {
    for (const slide of (c.slides ?? []) as Slides) {
      anotar(slide.imagem, c.title);
      for (const camada of slide.camadas ?? []) anotar(camada.imagem, c.title);
    }
    for (const item of (c.geracao as { itens?: { imagem?: string }[] } | null)?.itens ?? []) anotar(item.imagem, c.title);
  }
  for (const m of marcas) anotar(m.logoId, `Logo de ${m.name}`);
  return usos;
}

// Uma foto recém-enviada pode ainda não ter sido gravada no slide.
const RECENTE = 10 * 60_000;

export const podeApagar = (imagem: { id: string; createdAt: Date }, usos: Map<string, string[]>, agora: number) =>
  !usos.has(imagem.id) && agora - imagem.createdAt.getTime() > RECENTE;
