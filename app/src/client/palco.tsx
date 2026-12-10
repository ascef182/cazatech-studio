// Prévia grande: arrastar, girar e redimensionar camadas e textos, com menu no botão direito.
import { ContextMenu } from "radix-ui";
import { Lock } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as Ponteiro } from "react";
import { alturaDoTexto, type Caixas, type Opcoes } from "../studio/desenho";
import { FORMATOS, MAXIMO_DE_CAMADAS, TEXTOS_DO_SLIDE, type Ajuste, type Camada, type Slide, type TextoDoSlide } from "../studio/opcoes";
import { emOrdem, ordenarTexto, reordenar, type Ordem } from "../studio/ordem";
import { Tela } from "./pecas";

const IMA = 14;
const NOMES = { texto: "Texto", foto: "Foto", forma: "Forma", elemento: "Elemento 3D", peca: "Peça" };
const NOMES_DE_TEXTO: Record<TextoDoSlide, string> = { chamada: "Chamada", titulo: "Título", sub: "Texto de apoio", cta: "Botão" };
const CMD = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl+";
const limitar = (v: number, min: number, max: number) => Math.round(Math.min(max, Math.max(min, v)));

// Camada copiada: vale entre slides e entre carrosséis, enquanto a aba estiver aberta.
let copiada: Camada | null = null;

type Alvo = { camada: string } | { texto: TextoDoSlide } | { gigante: true } | null;

type Props = Opcoes & {
  slide: Slide;
  selecionada: string | null;
  aoSelecionar: (id: string | null) => void;
  aoMudar: (id: string, parte: Partial<Camada>) => void;
  aoMudarSlide: (parte: Partial<Slide>) => void;
  aoEditarTexto: (campo: TextoDoSlide) => void;
  // Foto solta no slide ou escolhida com dois cliques: `id` é a moldura que a recebe (ou nenhuma).
  aoReceberFoto: (arquivo: File, id: string | null) => void;
};

export function Palco({ slide, selecionada, aoSelecionar, aoMudar, aoMudarSlide, aoEditarTexto, aoReceberFoto, ...opcoes }: Props) {
  const area = useRef<HTMLDivElement>(null);
  const escolha = useRef<HTMLInputElement>(null);
  const destino = useRef<string | null>(null);
  const [soltando, setSoltando] = useState(false);
  const [textoAtivo, setTextoAtivo] = useState<TextoDoSlide | null>(null);
  const [alvo, setAlvo] = useState<Alvo>(null);
  const [caixas, setCaixas] = useState<Caixas>({});
  const medir = useCallback((novas: Caixas) => setCaixas((antes) => (JSON.stringify(antes) === JSON.stringify(novas) ? antes : novas)), []);
  const abrirEscolha = (id: string | null) => {
    destino.current = id;
    escolha.current?.click();
  };
  const altura = FORMATOS[opcoes.formato].altura;
  const [tamanho, setTamanho] = useState({ w: 0, h: 0 });
  const [guias, setGuias] = useState({ x: false, y: false });
  const camadas = slide.camadas ?? [];
  const cheio = camadas.length >= MAXIMO_DE_CAMADAS;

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
  const selecionarCamada = (id: string | null) => {
    aoSelecionar(id);
    setTextoAtivo(null);
  };
  const selecionarTexto = (campo: TextoDoSlide) => {
    aoSelecionar(null);
    setTextoAtivo(campo);
  };

  // Segue o ponteiro até soltar, entregando o deslocamento em medidas do slide.
  function puxar(e: Ponteiro, mexer: (dx: number, dy: number, m: PointerEvent) => void) {
    // Botão direito e Control+clique (Mac) abrem o menu, não arrastam.
    if (e.button !== 0 || e.ctrlKey) return;
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget.closest("[tabindex]") as HTMLElement | null)?.focus();
    const k = 1080 / tamanho.w;
    const de = { x: e.clientX, y: e.clientY };
    const mover = (m: PointerEvent) => mexer((m.clientX - de.x) * k, (m.clientY - de.y) * k, m);
    const soltar = () => {
      setGuias({ x: false, y: false });
      removeEventListener("pointermove", mover);
      removeEventListener("pointerup", soltar);
    };
    addEventListener("pointermove", mover);
    addEventListener("pointerup", soltar);
  }

  // Encaixa no meio do slide e mostra a linha-guia.
  function imantar(x: number, y: number, w: number, h: number) {
    const noMeio = { x: Math.abs(x + w / 2 - 540) < IMA, y: Math.abs(y + h / 2 - altura / 2) < IMA };
    setGuias(noMeio);
    return { x: noMeio.x ? 540 - w / 2 : x, y: noMeio.y ? altura / 2 - h / 2 : y };
  }

  function arrastarCamada(e: Ponteiro, c: Camada) {
    if (e.button !== 0 || e.ctrlKey) return;
    selecionarCamada(c.id);
    const h = alturaDe(c);
    if (c.travada) return e.stopPropagation();
    puxar(e, (dx, dy) => {
      const p = imantar(c.x + dx, c.y + dy, c.w, h);
      aoMudar(c.id, { x: limitar(p.x, 20 - c.w, 1060), y: limitar(p.y, 20 - h, altura - 20) });
    });
  }

  function redimensionar(e: Ponteiro, c: Camada) {
    puxar(e, (dx, dy) => {
      const w = limitar(c.w + dx, 40, 2160);
      // Foto e elemento mantêm a proporção; texto muda só a largura.
      aoMudar(c.id, c.tipo === "texto" ? { w } : { w, h: limitar(c.tipo === "foto" || c.tipo === "elemento" ? (c.h * w) / c.w : c.h + dy, 40, 3840) });
    });
  }

  function girar(e: Ponteiro, c: Camada) {
    const caixa = (e.currentTarget.parentElement as HTMLElement).getBoundingClientRect();
    const centro = { x: caixa.left + caixa.width / 2, y: caixa.top + caixa.height / 2 };
    puxar(e, (_dx, _dy, m) => {
      let graus = (Math.atan2(m.clientY - centro.y, m.clientX - centro.x) * 180) / Math.PI + 90;
      if (graus > 180) graus -= 360;
      const reto = Math.round(graus / 90) * 90;
      aoMudar(c.id, { giro: Math.round(Math.abs(graus - reto) < 4 ? reto : graus) });
    });
  }

  const ajusteDe = (campo: TextoDoSlide): Ajuste => slide.ajustes?.[campo] ?? { x: 0, y: 0 };
  const ajustar = (campo: TextoDoSlide, parte: Partial<Ajuste> | undefined) => {
    const novo = parte && { ...ajusteDe(campo), ...parte };
    aoMudarSlide({ ajustes: { ...slide.ajustes, [campo]: novo && { x: limitar(novo.x, -2160, 2160), y: limitar(novo.y, -3840, 3840), escala: novo.escala } } });
  };
  const escalar = (campo: TextoDoSlide, escala: number) => ajustar(campo, { escala: limitar(escala, 40, 250) });

  function arrastarTexto(e: Ponteiro, campo: TextoDoSlide) {
    if (e.button !== 0 || e.ctrlKey) return;
    selecionarTexto(campo);
    const caixa = caixas[campo]!;
    const de = ajusteDe(campo);
    puxar(e, (dx, dy) => {
      const p = imantar(caixa.x + dx, caixa.y + dy, caixa.w, caixa.h);
      ajustar(campo, { x: de.x + p.x - caixa.x, y: de.y + p.y - caixa.y });
    });
  }

  function arrastarGigante(e: Ponteiro) {
    const caixa = caixas.gigante!;
    const centro = ((caixa.y + caixa.h / 2) / altura) * 100;
    puxar(e, (_dx, dy) => aoMudarSlide({ gigante: { ...slide.gigante!, y: limitar(centro + (dy / altura) * 100, 0, 100) } }));
  }

  const camadaPorId = (id: string | null) => camadas.find((c) => c.id === id);
  const remover = (c: Camada) => {
    if (c.travada) return;
    aoMudarSlide({ camadas: camadas.filter((x) => x.id !== c.id) });
    aoSelecionar(null);
  };
  const ordenar = (c: Camada, ordem: Ordem) => aoMudarSlide({ camadas: reordenar(camadas, c.id, ordem) });
  // O que se cola vai por cima de tudo; a cópia (duplicar) fica no mesmo andar do original.
  function colar(modelo = copiada, naFrente = true) {
    if (!modelo || cheio) return;
    const nova = { ...structuredClone(modelo), id: crypto.randomUUID(), x: modelo.x + 30, y: modelo.y + 30, travada: false, atras: naFrente ? false : modelo.atras };
    aoMudarSlide({ camadas: [...camadas, nova] });
    selecionarCamada(nova.id);
  }

  // Atalhos de teclado, fora dos campos de texto.
  useEffect(() => {
    const atalho = (e: globalThis.KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || (e.target as HTMLElement).matches("input, textarea, select")) return;
      const c = camadaPorId(selecionada);
      const tecla = e.key.toLowerCase();
      if (tecla === "v" && copiada) colar();
      else if (!c || getSelection()?.toString()) return;
      else if (tecla === "c") copiada = structuredClone(c);
      else if (tecla === "d") colar(c, false);
      else if (tecla === "]") ordenar(c, "avancar");
      else if (tecla === "[") ordenar(c, "recuar");
      else return;
      e.preventDefault();
    };
    addEventListener("keydown", atalho);
    return () => removeEventListener("keydown", atalho);
  });

  const setas = (e: KeyboardEvent): [number, number] | undefined => {
    const passo = e.shiftKey ? 20 : 4;
    return ({ ArrowLeft: [-passo, 0], ArrowRight: [passo, 0], ArrowUp: [0, -passo], ArrowDown: [0, passo] } as Record<string, [number, number]>)[e.key];
  };

  function teclado(e: KeyboardEvent, c: Camada) {
    const mover = setas(e);
    if (mover && !c.travada) aoMudar(c.id, { x: c.x + mover[0], y: c.y + mover[1] });
    else if (e.key === "Delete" || e.key === "Backspace") remover(c);
    else if (e.key === "Escape") selecionarCamada(null);
    else return;
    e.preventDefault();
  }

  function tecladoNoTexto(e: KeyboardEvent, campo: TextoDoSlide) {
    const mover = setas(e);
    if (mover) ajustar(campo, { x: ajusteDe(campo).x + mover[0], y: ajusteDe(campo).y + mover[1] });
    else if (e.key === "Enter") aoEditarTexto(campo);
    else if (e.key === "Delete" || e.key === "Backspace") aoMudarSlide({ [campo]: "" });
    else if (e.key === "Escape") setTextoAtivo(null);
    else return;
    e.preventDefault();
  }

  const lugar = (x: number, y: number, w: number, h: number, giro = 0) => ({ left: `${(x / 1080) * 100}%`, top: `${(y / altura) * 100}%`, width: `${(w / 1080) * 100}%`, height: `${(h / altura) * 100}%`, transform: giro ? `rotate(${giro}deg)` : undefined });
  const borda = (ativa: boolean) => `absolute touch-none border-2 ${ativa ? "border-controle" : "hover:border-controle/50 border-transparent"}`;
  const alca = "border-controle absolute size-4 rounded-full border-2 bg-white";

  const camadaNoPalco = (c: Camada) => (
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
      aria-label={`${NOMES[c.tipo]}. Setas movem, Delete apaga, botão direito mostra mais opções.${c.tipo === "foto" ? " Dois cliques trocam a foto." : ""}`}
      aria-pressed={selecionada === c.id}
      onFocus={() => selecionarCamada(c.id)}
      onKeyDown={(e) => teclado(e, c)}
      onPointerDown={(e) => arrastarCamada(e, c)}
      className={`${borda(selecionada === c.id)} ${c.travada ? "cursor-default" : "cursor-move"}`}
      style={lugar(c.x, c.y, c.w, alturaDe(c), c.giro)}
    >
      {selecionada === c.id && c.travada && <Lock size={16} aria-label="Travada" className="text-controle absolute -top-2 -left-2 rounded bg-white p-0.5" />}
      {selecionada === c.id && !c.travada && (
        <>
          <span onPointerDown={(e) => girar(e, c)} aria-hidden="true" data-girar className={`${alca} -top-7 left-1/2 -translate-x-1/2 cursor-grab`} />
          <span onPointerDown={(e) => redimensionar(e, c)} aria-hidden="true" data-tamanho className={`${alca} -right-2 -bottom-2 cursor-nwse-resize`} />
        </>
      )}
    </div>
  );

  const item = "text-titulo data-[highlighted]:bg-superficie flex cursor-default items-center justify-between gap-6 rounded-lg px-3 py-1.5 text-sm outline-none data-[disabled]:opacity-40";
  const opcao = (nome: string, aoEscolher: () => void, extra: { atalho?: string; desligada?: boolean } = {}) => (
    <ContextMenu.Item key={nome} className={item} disabled={extra.desligada} onSelect={aoEscolher}>
      {nome}
      {extra.atalho && <span className="text-texto text-xs">{extra.atalho}</span>}
    </ContextMenu.Item>
  );
  const risco = <ContextMenu.Separator className="bg-borda my-1 h-px" />;

  function menu() {
    const c = alvo && "camada" in alvo ? camadaPorId(alvo.camada) : undefined;
    if (c) {
      return (
        <>
          {opcao("Trazer para frente", () => ordenar(c, "frente"))}
          {opcao("Avançar uma camada", () => ordenar(c, "avancar"), { atalho: `${CMD}]` })}
          {opcao("Recuar uma camada", () => ordenar(c, "recuar"), { atalho: `${CMD}[` })}
          {opcao("Enviar para trás", () => ordenar(c, "fundo"))}
          {risco}
          {opcao("Duplicar", () => colar(c, false), { atalho: `${CMD}D`, desligada: cheio })}
          {opcao("Copiar", () => (copiada = structuredClone(c)), { atalho: `${CMD}C` })}
          {opcao("Colar", () => colar(), { atalho: `${CMD}V`, desligada: cheio || !copiada })}
          {risco}
          {opcao("Centralizar na horizontal", () => aoMudar(c.id, { x: Math.round(540 - c.w / 2) }), { desligada: c.travada })}
          {opcao("Centralizar na vertical", () => aoMudar(c.id, { y: Math.round((altura - alturaDe(c)) / 2) }), { desligada: c.travada })}
          {opcao(c.travada ? "Destravar" : "Travar no lugar", () => aoMudar(c.id, { travada: !c.travada }))}
          {c.tipo === "foto" && opcao("Trocar a foto", () => abrirEscolha(c.id))}
          {risco}
          {opcao("Apagar", () => remover(c), { atalho: "Del", desligada: c.travada })}
        </>
      );
    }
    if (alvo && "texto" in alvo) {
      const campo = alvo.texto;
      const caixa = caixas[campo];
      const escala = ajusteDe(campo).escala ?? 100;
      return (
        <>
          {opcao("Editar o texto", () => aoEditarTexto(campo))}
          {opcao("Letra maior", () => escalar(campo, escala + 10))}
          {opcao("Letra menor", () => escalar(campo, escala - 10))}
          {risco}
          {opcao("Trazer para a frente dos objetos", () => caixa && aoMudarSlide({ camadas: ordenarTexto(camadas, caixa, true) }))}
          {opcao("Enviar para trás dos objetos", () => caixa && aoMudarSlide({ camadas: ordenarTexto(camadas, caixa, false) }))}
          {risco}
          {opcao("Centralizar na horizontal", () => caixa && ajustar(campo, { x: ajusteDe(campo).x + 540 - (caixa.x + caixa.w / 2) }))}
          {opcao("Voltar ao lugar original", () => ajustar(campo, undefined), { desligada: !slide.ajustes?.[campo] })}
          {opcao("Apagar o texto", () => aoMudarSlide({ [campo]: "" }), { atalho: "Del" })}
        </>
      );
    }
    if (alvo && "gigante" in alvo && slide.gigante) {
      return (
        <>
          {opcao(slide.gigante.contorno ? "Preencher as letras" : "Só o contorno", () => aoMudarSlide({ gigante: { ...slide.gigante!, contorno: !slide.gigante!.contorno } }))}
          {opcao("Apagar a palavra gigante", () => aoMudarSlide({ gigante: undefined }))}
        </>
      );
    }
    return (
      <>
        {opcao("Colar", () => colar(), { atalho: `${CMD}V`, desligada: cheio || !copiada })}
        {slide.fundo === "imagem" && opcao("Trocar a foto de fundo", () => abrirEscolha(null))}
        {opcao(slide.rodape?.mostrar === false ? "Mostrar o rodapé" : "Ocultar o rodapé", () => aoMudarSlide({ rodape: { texto: slide.rodape?.texto ?? "", mostrar: slide.rodape?.mostrar === false } }))}
        {camadas.some((x) => x.travada) && opcao("Destravar tudo", () => aoMudarSlide({ camadas: camadas.map((x) => ({ ...x, travada: false })) }))}
      </>
    );
  }

  return (
    <ContextMenu.Root modal={false}>
      <ContextMenu.Trigger asChild>
        <div
          ref={area}
          className={`relative flex size-full items-center justify-center rounded-lg ${soltando ? "outline-controle outline-2 outline-dashed" : ""}`}
          onPointerDown={(e) => e.button === 0 && !e.ctrlKey && selecionarCamada(null)}
          onContextMenu={(e) => {
            const el = (e.target as HTMLElement).closest<HTMLElement>("[data-id], [data-texto], [data-gigante]");
            if (el?.dataset.id) {
              selecionarCamada(el.dataset.id);
              setAlvo({ camada: el.dataset.id });
            } else if (el?.dataset.texto) {
              selecionarTexto(el.dataset.texto as TextoDoSlide);
              setAlvo({ texto: el.dataset.texto as TextoDoSlide });
            } else setAlvo(el ? { gigante: true } : null);
          }}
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
            <Tela slide={slide} {...opcoes} largura={1080} className="size-full" aoDesenhar={medir} />
            {/* A ordem aqui é a mesma do desenho: o clique pega o que está por cima. */}
            {slide.gigante && caixas.gigante && (
              <div data-gigante onPointerDown={arrastarGigante} aria-hidden="true" className={`${borda(false)} cursor-ns-resize`} style={lugar(caixas.gigante.x, caixas.gigante.y, caixas.gigante.w, caixas.gigante.h)} />
            )}
            {emOrdem(camadas).filter((c) => c.atras).map(camadaNoPalco)}
            {TEXTOS_DO_SLIDE.map((campo) => {
              const caixa = caixas[campo];
              if (!caixa || !slide[campo].trim()) return null;
              const ativo = textoAtivo === campo && !selecionada;
              return (
                <div
                  key={campo}
                  data-texto={campo}
                  tabIndex={0}
                  role="button"
                  aria-label={`${NOMES_DE_TEXTO[campo]}. Setas movem, Enter edita, botão direito mostra mais opções.`}
                  aria-pressed={ativo}
                  onFocus={() => selecionarTexto(campo)}
                  onKeyDown={(e) => tecladoNoTexto(e, campo)}
                  onPointerDown={(e) => arrastarTexto(e, campo)}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    aoEditarTexto(campo);
                  }}
                  className={`${borda(ativo)} cursor-move`}
                  style={lugar(caixa.x, caixa.y, caixa.w, caixa.h)}
                >
                  {ativo && (
                    <span
                      aria-hidden="true"
                      data-tamanho
                      className={`${alca} -right-2 -bottom-2 cursor-nwse-resize`}
                      onPointerDown={(e) => {
                        const de = ajusteDe(campo).escala ?? 100;
                        puxar(e, (dx) => escalar(campo, de * ((caixa.w + dx * 2) / caixa.w)));
                      }}
                    />
                  )}
                </div>
              );
            })}
            {emOrdem(camadas).filter((c) => !c.atras).map(camadaNoPalco)}
            {guias.x && <span aria-hidden="true" className="bg-controle absolute inset-y-0 left-1/2 w-px" />}
            {guias.y && <span aria-hidden="true" className="bg-controle absolute inset-x-0 top-1/2 h-px" />}
          </div>
        </div>
      </ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Content className="cartao z-50 min-w-60 !p-1" onCloseAutoFocus={(e) => e.preventDefault()}>
          {menu()}
        </ContextMenu.Content>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  );
}
