import { useEffect, useState } from "react";
import { Link, routes } from "wasp/client/router";
import { ImageStreamHero, type StreamImage } from "../components/ui/image-stream-hero";
import { carregarFontes, desenhar } from "../studio/desenho";
import { carregarElementos } from "../studio/elementos";
import { ESTILOS } from "../studio/estilos";
import { carregarFotos } from "../studio/fotos";

const marca = (name: string, handle: string, color: string, theme = "claro") => ({ name, handle, color, theme, font: "moderna", logoId: null });

// Uma capa por card do corredor, cada uma com uma marca fictícia.
const AMOSTRAS = [
  { estilo: "Manchete", marca: marca("Rotina Criativa", "@rotinacriativa", "#E11D48") },
  { estilo: "Clínica", marca: marca("Clínica Aurora", "@clinicaaurora", "#0F766E") },
  { estilo: "Brutalismo", marca: marca("Doce da Vila", "@docedavila", "#C2410C") },
  { estilo: "Editorial", marca: marca("Ateliê Lume", "@atelielume", "#9F1239") },
  { estilo: "Imobiliária", marca: marca("Morada Sul", "@moradasul", "#B45309") },
  { estilo: "Colagem retrô", marca: marca("Papel & Café", "@papelecafe", "#166534") },
  { estilo: "Impacto", marca: marca("Prado Contábil", "@pradocontabil", "#1D4ED8") },
  { estilo: "Minimalista premium", marca: marca("Studio Nara", "@studionara", "#7C5E48") },
  { estilo: "Colagem criador", marca: marca("Bia Cria", "@biacria", "#7C3AED") },
];

// Cards em 4:5, como os slides. Fora do componente para o corredor não recalcular a cada desenho.
const CORREDOR = { cardHeight: 22.5 };
// No celular as medidas, relativas à largura, deixariam os cards pequenos: dobram os cards e as fileiras ficam onde estão.
const CORREDOR_ESTREITO = { cardWidth: 34, cardHeight: 42.5, cardRadius: 0.8, birthHeight: 4.9, exitHeight: 87 };

// As capas saem do mesmo desenho que gera o PNG baixado.
async function desenharCapas(): Promise<StreamImage[]> {
  const capas = AMOSTRAS.flatMap((amostra) => {
    const estilo = ESTILOS.find((e) => e.nome === amostra.estilo);
    if (!estilo) return [];
    const slides = estilo.montar();
    return [{ ...amostra, slide: slides[0], total: slides.length }];
  });
  const slides = capas.map((c) => c.slide);
  await Promise.all([carregarFontes(), carregarElementos(slides), carregarFotos(slides)]);
  const tela = document.createElement("canvas");
  return capas.map(({ slide, marca, total }) => {
    desenhar(tela, slide, { formato: "retrato", marca, indice: 0, total }, 540);
    return { src: tela.toDataURL("image/webp", 0.85) };
  });
}

export function LandingPage() {
  const [capas, setCapas] = useState<StreamImage[]>([]);
  const [estreito] = useState(() => window.matchMedia("(max-width: 640px)").matches);
  useEffect(() => {
    let vivo = true;
    desenharCapas().then((prontas) => vivo && setCapas(prontas));
    return () => {
      vivo = false;
    };
  }, []);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center gap-3 px-5 py-4">
        <img src="/marca-cazatech.png" alt="" width={30} />
        <b className="text-titulo flex-1 text-sm whitespace-nowrap sm:text-base">CazaTech<span className="max-sm:hidden"> Studio</span></b>
        <Link to={routes.LoginRoute.to} className="btn btn-texto">Entrar</Link>
        <Link to={routes.SignupRoute.to} className="btn btn-primaria">Criar conta</Link>
      </header>
      <main className="flex flex-1 flex-col">
        {/* Sem capas ainda, o corredor fica vazio: título e botão já aparecem. */}
        <ImageStreamHero images={capas} cards={capas.length ? 9 : 0} path={estreito ? CORREDOR_ESTREITO : CORREDOR} className="flex min-h-[560px] flex-1 flex-col">
          <div className="relative z-10 flex flex-1 flex-col items-center justify-between gap-6 px-5 py-8 text-center md:py-12">
            <h1 className="max-w-2xl text-4xl leading-tight text-balance md:text-6xl md:leading-[1.08]">Carrosséis com a cara da sua marca</h1>
            <div className="flex flex-col items-center">
              <p className="font-titulo max-w-md text-lg font-light text-balance md:text-xl">Escolha um modelo do seu ramo, troque os textos e baixe pronto para postar.</p>
              <Link to={routes.SignupRoute.to} className="btn btn-primaria mt-5">Começar grátis</Link>
            </div>
          </div>
        </ImageStreamHero>
      </main>
    </div>
  );
}
