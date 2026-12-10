// Prévia grande com as camadas livres: arrastar, redimensionar e mover pelo teclado.
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as Ponteiro } from "react";
import { alturaDoTexto, type Opcoes } from "../studio/desenho";
import { FORMATOS, type Camada, type Slide } from "../studio/opcoes";
import { Tela } from "./pecas";

const IMA = 14;
const NOMES = { texto: "Texto", foto: "Foto", forma: "Forma", elemento: "Elemento 3D", peca: "Peça" };

type Props = Opcoes & {
  slide: Slide;
  selecionada: string | null;
  aoSelecionar: (id: string | null) => void;
  aoMudar: (id: string, parte: Partial<Camada>) => void;
  aoRemover: (id: string) => void;
  // Foto solta no slide ou escolhida com dois cliques: `id` é a moldura que a recebe (ou nenhuma).
  aoReceberFoto: (arquivo: File, id: string | null) => void;
};

export function Palco({ slide, selecionada, aoSelecionar, aoMudar, aoRemover, aoReceberFoto, ...opcoes }: Props) {
  const area = useRef<HTMLDivElement>(null);
  const escolha = useRef<HTMLInputElement>(null);
  const destino = useRef<string | null>(null);
  const [soltando, setSoltando] = useState(false);
  const abrirEscolha = (id: string | null) => {
    destino.current = id;
    escolha.current?.click();
  };
  const altura = FORMATOS[opcoes.formato].altura;
  const [tamanho, setTamanho] = useState({ w: 0, h: 0 });
  const [guias, setGuias] = useState({ x: false, y: false });

  useEffect(() => {
    const el = area.current!;
    const ajustar = () => {
      const k = Math.min(el.clientWidth / 1080, el.clientHeight / altura);
      setTamanho({ w: 1080 * k, h: altura * k });
    };
    const observador = new ResizeObserver(ajustar);
    observador.observe(el);
    ajustar();
    return () => observador.disconnect();
  }, [altura]);

  const alturaDe = (c: Camada) => (c.tipo === "texto" ? alturaDoTexto(c) : c.h);

  function arrastar(e: Ponteiro, c: Camada, modo: "mover" | "tamanho") {
    e.preventDefault();
    e.stopPropagation();
    aoSelecionar(c.id);
    (e.currentTarget.closest("[data-camada]") as HTMLElement).focus();
    const k = 1080 / tamanho.w;
    const de = { x: e.clientX, y: e.clientY };
    const h = alturaDe(c);
    const mexer = (m: PointerEvent) => {
      const dx = (m.clientX - de.x) * k;
      const dy = (m.clientY - de.y) * k;
      if (modo === "tamanho") {
        const w = Math.round(Math.min(2160, Math.max(40, c.w + dx)));
        // Foto e elemento mantêm a proporção; texto muda só a largura.
        aoMudar(c.id, c.tipo === "texto" ? { w } : { w, h: Math.round(Math.min(3840, Math.max(40, c.tipo === "foto" || c.tipo === "elemento" ? (c.h * w) / c.w : c.h + dy))) });
        return;
      }
      let x = c.x + dx;
      let y = c.y + dy;
      const noMeioX = Math.abs(x + c.w / 2 - 540) < IMA;
      const noMeioY = Math.abs(y + h / 2 - altura / 2) < IMA;
      if (noMeioX) x = 540 - c.w / 2;
      if (noMeioY) y = altura / 2 - h / 2;
      setGuias({ x: noMeioX, y: noMeioY });
      aoMudar(c.id, { x: Math.round(Math.min(1060, Math.max(20 - c.w, x))), y: Math.round(Math.min(altura - 20, Math.max(20 - h, y))) });
    };
    const soltar = () => {
      setGuias({ x: false, y: false });
      removeEventListener("pointermove", mexer);
      removeEventListener("pointerup", soltar);
    };
    addEventListener("pointermove", mexer);
    addEventListener("pointerup", soltar);
  }

  function teclado(e: KeyboardEvent, c: Camada) {
    const passo = e.shiftKey ? 20 : 4;
    const mover: Record<string, Partial<Camada>> = { ArrowLeft: { x: c.x - passo }, ArrowRight: { x: c.x + passo }, ArrowUp: { y: c.y - passo }, ArrowDown: { y: c.y + passo } };
    if (mover[e.key]) aoMudar(c.id, mover[e.key]);
    else if (e.key === "Delete" || e.key === "Backspace") aoRemover(c.id);
    else if (e.key === "Escape") aoSelecionar(null);
    else return;
    e.preventDefault();
  }

  return (
    <div
      ref={area}
      className={`relative flex size-full items-center justify-center rounded-lg ${soltando ? "outline-controle outline-2 outline-dashed" : ""}`}
      onPointerDown={() => aoSelecionar(null)}
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        setSoltando(true);
      }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setSoltando(false)}
      onDrop={(e) => {
        e.preventDefault();
        setSoltando(false);
        const arquivo = e.dataTransfer.files[0];
        if (!arquivo) return;
        const moldura = document.elementsFromPoint(e.clientX, e.clientY).find((el) => el.matches('[data-camada="foto"]'));
        aoReceberFoto(arquivo, moldura?.getAttribute("data-id") ?? null);
      }}
      onDoubleClick={() => slide.fundo === "imagem" && abrirEscolha(null)}
    >
      <input
        ref={escolha}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        data-escolha-de-foto
        onChange={(e) => {
          const arquivo = e.target.files?.[0];
          e.target.value = "";
          if (arquivo) aoReceberFoto(arquivo, destino.current);
        }}
      />
      <div className="shadow-suave absolute overflow-hidden rounded-lg" style={{ width: tamanho.w, height: tamanho.h }}>
        <Tela slide={slide} {...opcoes} largura={1080} className="size-full" />
        {(slide.camadas ?? []).map((c) => (
          <div
            key={c.id}
            data-camada={c.tipo}
            data-id={c.id}
            onDoubleClick={(e) => {
              e.stopPropagation();
              if (c.tipo === "foto") abrirEscolha(c.id);
            }}
            tabIndex={0}
            role="button"
            aria-label={`${NOMES[c.tipo]}. Setas movem, Delete apaga.${c.tipo === "foto" ? " Dois cliques trocam a foto." : ""}`}
            aria-pressed={selecionada === c.id}
            onFocus={() => aoSelecionar(c.id)}
            onKeyDown={(e) => teclado(e, c)}
            onPointerDown={(e) => arrastar(e, c, "mover")}
            className={`absolute cursor-move touch-none border-2 ${selecionada === c.id ? "border-controle" : "hover:border-controle/50 border-transparent"}`}
            style={{ left: `${(c.x / 1080) * 100}%`, top: `${(c.y / altura) * 100}%`, width: `${(c.w / 1080) * 100}%`, height: `${(alturaDe(c) / altura) * 100}%`, transform: `rotate(${c.giro}deg)` }}
          >
            {selecionada === c.id && (
              <span onPointerDown={(e) => arrastar(e, c, "tamanho")} aria-hidden="true" className="border-controle absolute -right-2 -bottom-2 size-4 cursor-nwse-resize rounded-full border-2 bg-white" />
            )}
          </div>
        ))}
        {guias.x && <span aria-hidden="true" className="bg-controle absolute inset-y-0 left-1/2 w-px" />}
        {guias.y && <span aria-hidden="true" className="bg-controle absolute inset-x-0 top-1/2 h-px" />}
      </div>
    </div>
  );
}
