// Mede o texto com o mesmo desenho do arquivo final e pede à geometria para abrir espaço.
// Só vale para o que está sendo criado agora: o que já está salvo não muda sozinho.
import { carregarFontes, desenhar } from "./desenho";
import { compor, conferir, type Problema } from "./geometria";
import { FORMATOS, type DadosDaMarca, type Formato, type Slide } from "./opcoes";

const medir = (slide: Slide, formato: Formato, marca: DadosDaMarca, indice: number, total: number) =>
  desenhar(document.createElement("canvas"), slide, { marca, formato, indice, total }, 270);

export const problemasDoSlide = (slide: Slide, formato: Formato, marca: DadosDaMarca, indice: number, total: number): Problema[] =>
  conferir(slide, medir(slide, formato, marca, indice, total), FORMATOS[formato]);

// Texto pequeno pesa mais que foto clara; coberto e fora do slide, mais ainda.
const PESO: Record<Problema["tipo"], number> = { coberto: 4, fora: 4, pequeno: 2, contraste: 1 };

// Quanto a imagem mais prejudicada perdeu de tamanho (0 = nada).
const perda = (antes: Slide, depois: Slide) =>
  Math.max(0, ...(antes.camadas ?? []).map((c, i) => (c.tipo === "foto" || c.tipo === "elemento" ? 1 - (depois.camadas![i].w * depois.camadas![i].h) / (c.w * c.h) : 0)));

// Experimenta layouts e tamanhos de título; fica com o que lê melhor encolhendo menos a imagem.
function melhorar(slide: Slide, formato: Formato, marca: DadosDaMarca, indice: number, total: number): Slide {
  const fixo = slide.layout === "citacao" || slide.layout === "dividido";
  const layouts = fixo ? [slide.layout] : [slide.layout, ...(["base", "topo", "centro"] as const).filter((l) => l !== slide.layout)];
  let melhor = slide;
  let nota = Infinity;
  for (const layout of layouts) {
    for (const escalaTitulo of [undefined, 85, 74]) {
      const base = { ...slide, layout, escalaTitulo };
      const tentativa = compor(base, medir(base, formato, marca, indice, total), FORMATOS[formato]);
      const problemas = problemasDoSlide(tentativa, formato, marca, indice, total).reduce((s, p) => s + PESO[p.tipo], 0);
      const dela = problemas * 10 + perda(base, tentativa) * 8 + (100 - (escalaTitulo ?? 100)) / 12 + (layout === slide.layout ? 0 : 1);
      if (dela < nota) [melhor, nota] = [tentativa, dela];
    }
  }
  return melhor;
}

export async function comporSlides(slides: Slide[], formato: Formato, marca: DadosDaMarca): Promise<Slide[]> {
  await carregarFontes();
  return slides.map((s, i) => melhorar(s, formato, marca, i, slides.length));
}

export const AVISOS: Record<Problema["tipo"], string> = {
  coberto: "Uma imagem ou objeto cobre o texto.",
  contraste: "O texto disputa com o fundo (foto clara ou palavra gigante) e perde leitura.",
  pequeno: "O texto ficou pequeno demais para ler no celular. Encurte ou divida em dois slides.",
  fora: "O texto passa da área do slide.",
};
