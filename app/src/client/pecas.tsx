import { memo, useEffect, useRef, type ReactNode } from "react";
import { carregarFontes, desenhar, type Caixas, type Opcoes } from "../studio/desenho";
import { carregarElementos } from "../studio/elementos";
import { carregarFotos } from "../studio/fotos";
import { type Slide } from "../studio/opcoes";

export const MARCA_DE_EXEMPLO = { name: "Sua marca", handle: "@suamarca", color: "#6C3CFF", theme: "claro", font: "moderna", logoId: null };

// `memo`: ao arrastar uma camada, só o slide que mudou é redesenhado.
export const Tela = memo(function Tela({ slide, largura = 360, className = "", aoDesenhar, ...opcoes }: { slide: Slide; largura?: number; className?: string; aoDesenhar?: (caixas: Caixas) => void } & Opcoes) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let vivo = true;
    Promise.all([carregarFontes(), carregarElementos([slide]), carregarFotos([slide])]).then(() => {
      if (vivo && ref.current) {
        const caixas = desenhar(ref.current, slide, opcoes, largura);
        aoDesenhar?.(caixas);
      }
    });
    return () => {
      vivo = false;
    };
  });
  return <canvas ref={ref} role="img" aria-label={slide.titulo.replaceAll("*", "") || "Slide sem título"} className={className} />;
});

// Título, resumo e ações em cima; filtros numa linha própria.
export function Pagina({ titulo, resumo, acoes, filtros, children }: { titulo: ReactNode; resumo?: string; acoes?: ReactNode; filtros?: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
        <div>
          <h1 className="text-[1.75rem] leading-tight">{titulo}</h1>
          {resumo && <p className="mt-0.5 text-sm">{resumo}</p>}
        </div>
        {acoes}
      </div>
      {filtros && <div className="flex flex-wrap items-center gap-2">{filtros}</div>}
      {children}
    </div>
  );
}

export function Vazio({ titulo, texto, children }: { titulo: string; texto: string; children?: ReactNode }) {
  return (
    <div className="cartao flex flex-col items-center !py-14 text-center">
      <h2 className="text-lg">{titulo}</h2>
      <p className="mt-1 max-w-sm text-sm">{texto}</p>
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}

export function Aviso({ tipo = "info", acao, children }: { tipo?: "info" | "alerta" | "erro"; acao?: ReactNode; children: ReactNode }) {
  const cor = { info: "text-titulo", alerta: "text-alerta", erro: "text-erro" }[tipo];
  return (
    <div className="cartao flex flex-wrap items-center justify-between gap-3 !py-3" role={tipo === "erro" ? "alert" : "status"}>
      <p className={`text-sm ${cor}`}>{children}</p>
      {acao}
    </div>
  );
}

export const Erro = () => (
  <Aviso tipo="erro" acao={<button type="button" className="btn btn-secundaria" onClick={() => location.reload()}>Tentar de novo</button>}>
    Não foi possível carregar.
  </Aviso>
);

// Esqueleto durante o carregamento: tela vazia daria a impressão de que não há nada.
export const Esqueleto = () => (
  <div className="mx-auto w-full max-w-6xl animate-pulse space-y-4 pt-2" role="status" aria-label="Carregando">
    <div className="bg-borda h-7 w-48 rounded-lg" />
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{[1, 2, 3, 4].map((i) => <div key={i} className="cartao h-28" />)}</div>
    <div className="cartao h-64" />
  </div>
);
