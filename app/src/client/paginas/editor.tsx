import { ArrowLeft, ArrowRight, Copy, Download, Plus, Redo2, Trash2, Undo2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "react-router";
import { type Carousel } from "wasp/entities";
import { atualizarCarrossel, getMinhaMarca, obterCarrossel, useQuery } from "wasp/client/operations";
import { Link, routes } from "wasp/client/router";
import { adaptarAoFormato } from "../../studio/estilos";
import { baixarPdf, baixarSlide, baixarZip } from "../../studio/exportar";
import { MAXIMO_DE_CAMADAS, FORMATOS, VERSAO_ABERTA, type Camada, type DadosDaMarca, type Formato, type Slide, type TextoDoSlide } from "../../studio/opcoes";
import { TrocarEstilo } from "../estilo";
import { enviarImagem, useImagens } from "../imagens";
import { removerFundo } from "../recorte";
import { Palco } from "../palco";
import { AbaCamadas, AbaEstilo, AbaTexto } from "../painel";
import { Esqueleto, MARCA_DE_EXEMPLO, Tela, Vazio } from "../pecas";
import { Abas } from "../ui";
import { NOMES_DE_STATUS } from "./carrosseis";

const MAXIMO_DE_SLIDES = 12;

export function EditorPage() {
  const { id = "" } = useParams();
  // Sempre a versão do servidor: abrir com cópia antiga em memória gravaria por cima.
  const carrossel = useQuery(obterCarrossel, { id }, { refetchOnMount: "always" });
  const marca = useQuery(getMinhaMarca);
  if (!carrossel.isFetchedAfterMount || marca.isLoading) return <Esqueleto />;
  if (!carrossel.data) {
    return (
      <Vazio titulo="Carrossel não encontrado" texto="Ele pode ter sido excluído.">
        <Link to={routes.CarrosseisRoute.to} className="btn btn-primaria">Ver meus carrosséis</Link>
      </Vazio>
    );
  }
  return <Editor key={carrossel.data.id} inicial={carrossel.data} marca={marca.data ?? MARCA_DE_EXEMPLO} />;
}

// Salva sozinho, um pedido por vez: o último estado sempre vence.
function useSalvarSozinho(dados: Parameters<typeof atualizarCarrossel>[0]) {
  const [estado, setEstado] = useState("Salvo");
  const texto = JSON.stringify(dados);
  const salvo = useRef(texto);
  const fila = useRef(Promise.resolve());
  const pendente = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (texto === salvo.current) return;
    setEstado("Salvando…");
    pendente.current = () => {
      pendente.current = null;
      salvo.current = texto;
      fila.current = fila.current.then(() =>
        atualizarCarrossel(JSON.parse(texto)).then(
          () => setEstado("Salvo"),
          () => {
            salvo.current = "";
            setEstado("Não salvou. Confira a conexão.");
          },
        ),
      );
    };
    const espera = setTimeout(() => pendente.current?.(), 700);
    return () => clearTimeout(espera);
  }, [texto]);

  // Ao sair do editor, grava o que ficou pendente.
  useEffect(() => () => pendente.current?.(), []);
  return estado;
}

// Desfazer e refazer: mudanças seguidas (digitar, arrastar) contam como um passo só.
function useHistorico(inicial: Slide[]) {
  const [h, setH] = useState({ antes: [] as Slide[][], agora: inicial, depois: [] as Slide[][] });
  const ultima = useRef(0);
  const mudar = useCallback((fn: (atual: Slide[]) => Slide[]) => {
    const junta = Date.now() - ultima.current < 600;
    ultima.current = Date.now();
    setH((x) => ({ antes: junta && x.antes.length ? x.antes : [...x.antes.slice(-49), x.agora], agora: fn(x.agora), depois: [] }));
  }, []);
  const desfazer = useCallback(() => {
    ultima.current = 0;
    setH((x) => (x.antes.length ? { antes: x.antes.slice(0, -1), agora: x.antes.at(-1)!, depois: [x.agora, ...x.depois] } : x));
  }, []);
  const refazer = useCallback(() => {
    ultima.current = 0;
    setH((x) => (x.depois.length ? { antes: [...x.antes, x.agora], agora: x.depois[0], depois: x.depois.slice(1) } : x));
  }, []);
  return { slides: h.agora, mudar, desfazer, refazer, temAntes: !!h.antes.length, temDepois: !!h.depois.length };
}

function Editor({ inicial, marca }: { inicial: Carousel; marca: DadosDaMarca }) {
  const [titulo, setTitulo] = useState(inicial.title);
  const [formato, setFormato] = useState(inicial.format as Formato);
  const [status, setStatus] = useState(inicial.status);
  const [legenda, setLegenda] = useState(inicial.caption);
  const [data, setData] = useState(inicial.date ? new Date(inicial.date).toISOString().slice(0, 10) : "");
  const { slides, mudar: mudarSlides, desfazer, refazer, temAntes, temDepois } = useHistorico(inicial.slides as unknown as Slide[]);
  const [ativoPedido, setAtivo] = useState(0);
  const [selecionada, setSelecionada] = useState<string | null>(null);
  const [baixando, setBaixando] = useState(false);
  const [erro, setErro] = useState("");
  const [preparando, setPreparando] = useState("");
  const [copiada, setCopiada] = useState(false);
  const [trocandoEstilo, setTrocandoEstilo] = useState(false);
  const [aba, setAba] = useState("texto");
  const ativo = Math.min(ativoPedido, slides.length - 1);
  const slide = slides[ativo];
  const { lista, imagens } = useImagens();

  const estado = useSalvarSozinho({
    id: inicial.id,
    title: titulo.trim() || "Sem título",
    format: formato,
    status: status as "rascunho" | "pronto" | "postado",
    date: data || null,
    caption: legenda,
    slides,
  });

  useEffect(() => {
    const atalho = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z" || (e.target as HTMLElement).matches("input, textarea")) return;
      e.preventDefault();
      if (e.shiftKey) refazer();
      else desfazer();
    };
    addEventListener("keydown", atalho);
    return () => removeEventListener("keydown", atalho);
  }, [desfazer, refazer]);

  const mudar = (parte: Partial<Slide>) => mudarSlides((atuais) => atuais.map((s, i) => (i === ativo ? { ...s, ...parte } : s)));
  const mudarCamada = (id: string, parte: Partial<Camada>) =>
    mudarSlides((atuais) => atuais.map((s, i) => (i === ativo ? { ...s, camadas: s.camadas?.map((c) => (c.id === id ? ({ ...c, ...parte } as Camada) : c)) } : s)));
  const ir = (i: number) => {
    setAtivo(i);
    setSelecionada(null);
  };
  function adicionar() {
    const novo: Slide = { chamada: "", titulo: "Novo slide", sub: "", cta: "", fundo: "liso", layout: "base" };
    mudarSlides((s) => s.toSpliced(ativo + 1, 0, novo));
    ir(ativo + 1);
  }
  function duplicar() {
    mudarSlides((s) => s.toSpliced(ativo + 1, 0, structuredClone(s[ativo])));
    ir(ativo + 1);
  }
  function remover() {
    mudarSlides((s) => s.toSpliced(ativo, 1));
    ir(Math.max(0, ativo - 1));
  }
  function mover(passo: number) {
    mudarSlides((s) => {
      const copia = [...s];
      [copia[ativo], copia[ativo + passo]] = [copia[ativo + passo], copia[ativo]];
      return copia;
    });
    ir(ativo + passo);
  }
  function editarTexto(campo: TextoDoSlide) {
    setAba("texto");
    setTimeout(() => document.querySelector<HTMLTextAreaElement>(`textarea[name="${campo}"]`)?.focus(), 60);
  }
  // Recebe uma foto da pessoa. Em moldura de recorte, o fundo sai antes de guardar.
  async function receberFoto(arquivo: Blob | HTMLImageElement, alvo: string | null, cortar = false) {
    const indice = ativo;
    const moldura = slide.camadas?.find((c) => c.id === alvo && c.tipo === "foto");
    const noFundo = !alvo && !cortar && slide.fundo === "imagem";
    const recortar = cortar || (moldura?.tipo === "foto" && !!moldura.recorte);
    const noSlide = (fn: (s: Slide) => Slide) => mudarSlides((todos) => todos.map((s, i) => (i === indice ? fn(s) : s)));
    setErro("");
    try {
      let final = arquivo instanceof File ? arquivo : null;
      if (recortar) {
        setPreparando("Tirando o fundo da foto…");
        // Se o recorte falhar numa foto enviada, ela entra inteira e a pessoa é avisada.
        final = await removerFundo(arquivo).catch((x: Error) => {
          if (!final) throw x;
          setErro(`${x.message} A foto entrou com o fundo.`);
          return final;
        });
      }
      if (!final) return;
      setPreparando("Guardando a foto…");
      const nova = await enviarImagem(final, noFundo ? "fundo" : "foto");
      if (noFundo) noSlide((s) => ({ ...s, imagem: nova.id }));
      else if (moldura) noSlide((s) => ({ ...s, camadas: s.camadas?.map((c) => (c.id === moldura.id && c.tipo === "foto" ? { ...c, imagem: nova.id, recorte: recortar, zoom: undefined, foco: undefined } : c)) }));
      else {
        const k = Math.min(720 / nova.largura, 760 / nova.altura);
        const w = Math.round(nova.largura * k);
        const h = Math.round(nova.altura * k);
        const camada: Camada = { id: crypto.randomUUID(), tipo: "foto", imagem: nova.id, raio: 0, recorte: recortar, x: Math.round((1080 - w) / 2), y: FORMATOS[formato].altura - 130 - h, w, h, giro: 0, opacidade: 100, sombra: 0, atras: false };
        noSlide((s) => ({ ...s, camadas: [...(s.camadas ?? []), camada].slice(0, MAXIMO_DE_CAMADAS) }));
        setSelecionada(camada.id);
      }
    } catch (x) {
      setErro(x instanceof Error ? x.message : "Não foi possível usar esta foto.");
    } finally {
      setPreparando("");
    }
  }

  const aplicarATodos = () =>
    mudarSlides((s) => s.map(({ ...x }) => ({ ...x, fundo: slide.fundo, imagem: slide.imagem, veu: slide.veu, fonteTitulo: slide.fonteTitulo, corTexto: slide.corTexto, sombraTexto: slide.sombraTexto, caixaAlta: slide.caixaAlta, granulado: slide.granulado, cabecalho: slide.cabecalho, rodape: slide.rodape, corFundo: slide.corFundo, fonteTexto: slide.fonteTexto, pesoTitulo: slide.pesoTitulo, italico: slide.italico, marcaTexto: slide.marcaTexto, botao: slide.botao, moldura: slide.moldura, fonteDestaque: slide.fonteDestaque, textura: slide.textura })));
  function mudarFormato(novo: Formato) {
    mudarSlides((s) => adaptarAoFormato(s, formato, novo));
    setFormato(novo);
  }

  const pedido = { slides, marca, formato, nome: titulo, imagens };
  async function baixar(fn: () => Promise<unknown>) {
    setBaixando(true);
    setErro("");
    try {
      await fn();
    } catch {
      setErro("Não foi possível gerar o arquivo.");
    }
    setBaixando(false);
  }
  const opcoes = { marca, formato, imagens, total: slides.length };
  const fotos = lista.filter((i) => i.kind !== "logo");

  return (
    <div className="flex flex-col gap-4 lg:h-full">
      <div className="flex flex-wrap items-center gap-2">
        <Link to={routes.CarrosseisRoute.to} className="btn btn-secundaria btn-icone" aria-label="Voltar aos carrosséis"><ArrowLeft size={16} aria-hidden="true" /></Link>
        <input className="text-titulo hover:bg-superficie min-w-40 flex-1 rounded-xl bg-transparent px-2 py-1 text-lg font-bold" aria-label="Nome do carrossel" maxLength={80} value={titulo} onChange={(e) => setTitulo(e.target.value)} />
        <p className="text-xs" role="status" data-salvamento>{estado}</p>
        <button type="button" className="btn btn-secundaria btn-icone" aria-label="Desfazer" disabled={!temAntes} onClick={desfazer}><Undo2 size={16} aria-hidden="true" /></button>
        <button type="button" className="btn btn-secundaria btn-icone" aria-label="Refazer" disabled={!temDepois} onClick={refazer}><Redo2 size={16} aria-hidden="true" /></button>
        <div className="segmentado" role="group" aria-label="Formato">
          {(Object.keys(FORMATOS) as Formato[]).map((f) => <button key={f} type="button" aria-pressed={f === formato} onClick={() => mudarFormato(f)}>{FORMATOS[f].nome}</button>)}
        </div>
        <button type="button" className="btn btn-primaria" disabled={baixando} onClick={() => baixar(() => (formato === "linkedin" ? baixarPdf : baixarZip)(pedido))}>
          <Download size={16} aria-hidden="true" />
          {baixando ? "Gerando…" : formato === "linkedin" ? "Baixar PDF" : "Baixar imagens"}
        </button>
      </div>
      {erro && <p className="text-erro text-sm" role="alert">{erro}</p>}
      {preparando && <p className="text-titulo text-sm font-medium" role="status" data-preparando>{preparando}</p>}

      <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <section className="cartao flex min-h-0 min-w-0 flex-col gap-3 !p-3" aria-label="Pré-visualização">
          <div className="bg-superficie h-[56vh] min-h-0 rounded-xl p-4 lg:h-auto lg:flex-1">
            <Palco slide={slide} {...opcoes} indice={ativo} selecionada={selecionada} aoSelecionar={setSelecionada} aoMudar={mudarCamada} aoMudarSlide={mudar} aoReceberFoto={receberFoto} aoEditarTexto={editarTexto} />
          </div>
          <div className="flex flex-none items-center gap-2 overflow-x-auto p-1">
            {slides.map((s, i) => (
              <button key={i} type="button" aria-label={`Slide ${i + 1}`} aria-current={i === ativo} onClick={() => ir(i)} className={`flex-none rounded-md border-2 p-0.5 ${i === ativo ? "border-controle" : "border-transparent"}`}>
                <Tela slide={s} marca={marca} formato={formato} imagens={imagens} total={slides.length} indice={i} largura={200} className="border-borda h-20 w-auto rounded border" />
              </button>
            ))}
            <button type="button" className="btn btn-secundaria btn-icone flex-none" aria-label="Adicionar slide" disabled={slides.length >= MAXIMO_DE_SLIDES} onClick={adicionar}><Plus size={16} aria-hidden="true" /></button>
          </div>
        </section>

        <aside className="cartao min-h-0 space-y-3 overflow-y-auto !p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm">Slide {ativo + 1} de {slides.length}</h2>
            <div className="flex">
              <button type="button" className="btn btn-texto btn-icone" aria-label="Mover para antes" disabled={ativo === 0} onClick={() => mover(-1)}><ArrowLeft size={16} aria-hidden="true" /></button>
              <button type="button" className="btn btn-texto btn-icone" aria-label="Mover para depois" disabled={ativo === slides.length - 1} onClick={() => mover(1)}><ArrowRight size={16} aria-hidden="true" /></button>
              <button type="button" className="btn btn-texto btn-icone" aria-label="Duplicar slide" disabled={slides.length >= MAXIMO_DE_SLIDES} onClick={duplicar}><Copy size={16} aria-hidden="true" /></button>
              <button type="button" className="btn btn-texto btn-icone" aria-label="Remover slide" disabled={slides.length === 1} onClick={remover}><Trash2 size={16} aria-hidden="true" /></button>
            </div>
          </div>
          <Abas
            ativa={aba}
            aoMudar={setAba}
            abas={[
              { id: "texto", nome: "Texto", conteudo: <AbaTexto slide={slide} mudar={mudar} /> },
              { id: "estilo", nome: "Estilo", conteudo: <AbaEstilo slide={slide} marca={marca} fotos={fotos} mudar={mudar} aoErrar={setErro} aplicarATodos={aplicarATodos} trocarEstilo={() => setTrocandoEstilo(true)} /> },
              { id: "camadas", nome: "Camadas", conteudo: <AbaCamadas slide={slide} marca={marca} fotos={fotos} selecionada={selecionada} selecionar={setSelecionada} mudar={mudar} aoErrar={setErro} receberFoto={receberFoto} imagens={imagens} formato={formato} /> },
              {
                id: "post",
                nome: "Post",
                conteudo: (
                  <>
                    <label className="block"><span className="rotulo">Data de publicação</span><input type="date" className="campo" value={data} onChange={(e) => setData(e.target.value)} /></label>
                    <label className="block">
                      <span className="rotulo">Situação</span>
                      <select className="campo" value={status} onChange={(e) => setStatus(e.target.value)}>
                        {Object.entries(NOMES_DE_STATUS).map(([valor, nome]) => <option key={valor} value={valor}>{nome}</option>)}
                      </select>
                    </label>
                    <label className="block"><span className="rotulo">Legenda</span><textarea className="campo" name="legenda" rows={7} maxLength={2200} value={legenda} onChange={(e) => { setLegenda(e.target.value); setCopiada(false); }} /></label>
                    <button type="button" className="btn btn-secundaria w-full" disabled={!legenda} onClick={() => navigator.clipboard.writeText(legenda).then(() => setCopiada(true), () => setErro("Não foi possível copiar."))}>
                      <Copy size={16} aria-hidden="true" />{copiada ? "Legenda copiada" : "Copiar legenda"}
                    </button>
                    <button type="button" className="btn btn-secundaria w-full" disabled={baixando} onClick={() => baixar(() => baixarSlide({ ...pedido, apenas: ativo }))}>
                      <Download size={16} aria-hidden="true" />Baixar só este slide
                    </button>
                    {!VERSAO_ABERTA && <p className="text-xs">No teste grátis as imagens saem com a marca d'água CazaTech.</p>}
                  </>
                ),
              },
            ]}
          />
        </aside>
      </div>
      <TrocarEstilo aberta={trocandoEstilo} aoFechar={() => setTrocandoEstilo(false)} aoAplicar={(novos) => mudarSlides(() => novos)} slides={slides} marca={marca} formato={formato} imagens={imagens} />
    </div>
  );
}
