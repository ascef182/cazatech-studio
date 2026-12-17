import { ArrowLeft, ArrowRight, ChevronDown, Copy, Download, Plus, Redo2, Trash2, Undo2 } from "lucide-react";
import { ContextMenu } from "radix-ui";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as TeclaDoReact } from "react";
import { Navigate, useLocation, useNavigate, useParams } from "react-router";
import { type Carousel } from "wasp/entities";
import { atualizarCarrossel, listarImagens, obterCarrossel, useQuery } from "wasp/client/operations";
import { Link, routes } from "wasp/client/router";
import { AVISOS, comporSlides, problemasDoSlide } from "../../studio/compor";
import { carregarFontes } from "../../studio/desenho";
import { adaptarAoFormato } from "../../studio/estilos";
import { baixarPdf, baixarSlide, baixarZip } from "../../studio/exportar";
import { MAXIMO_DE_CAMADAS, FORMATOS, VERSAO_ABERTA, type Camada, type DadosDaMarca, type Formato, type Slide, type TextoDoSlide } from "../../studio/opcoes";
import { TrocarEstilo } from "../estilo";
import { AndamentoDaGeracao } from "../geracao";
import { enviarImagem, useImagens } from "../imagens";
import { useMarcas } from "../marcas";
import { ondeSaoUsadas } from "../../studio/uso";
import { removerFundo } from "../recorte";
import { Palco } from "../palco";
import { AbaCamadas, AbaEstilo, AbaTexto } from "../painel";
import { Esqueleto, Tela, Vazio } from "../pecas";
import { Abas, Menu } from "../ui";
import { NOMES_DE_STATUS } from "./carrosseis";

const MAXIMO_DE_SLIDES = 12;

export function EditorPage() {
  const { id = "" } = useParams();
  // Sempre a versão do servidor: abrir com cópia antiga em memória gravaria por cima.
  const carrossel = useQuery(obterCarrossel, { id }, { refetchOnMount: "always" });
  const marcas = useMarcas();
  const chegada = useLocation().state as { gerar?: boolean } | null;
  // O editor é escuro; o resto do app, claro.
  useEffect(() => {
    document.documentElement.dataset.tema = "escuro";
    return () => void delete document.documentElement.dataset.tema;
  }, []);
  if (!carrossel.isFetchedAfterMount || marcas.isLoading) return <Esqueleto />;
  if (!carrossel.data) {
    return (
      <Vazio titulo="Carrossel não encontrado" texto="Ele pode ter sido excluído.">
        <Link to={routes.CarrosseisRoute.to} className="btn btn-primaria">Ver meus carrosséis</Link>
      </Vazio>
    );
  }
  // Texto ainda não aprovado: o lugar dele é a revisão do roteiro.
  if ((carrossel.data.geracao as { estado?: string } | null)?.estado === "roteiro" && !chegada?.gerar) {
    return <Navigate to={routes.RoteiroRoute.build({ params: { id } })} replace />;
  }
  return <Editor key={carrossel.data.id} inicial={carrossel.data} />;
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

function Editor({ inicial }: { inicial: Carousel }) {
  const { marcas, marcaDe } = useMarcas();
  const [brandId, setBrandId] = useState(inicial.brandId);
  const marca: DadosDaMarca = marcaDe(brandId);
  const navegar = useNavigate();
  // Volta para a tela de onde a pessoa veio; aberto direto, vai para a lista.
  const voltar = () => (window.history.state?.idx > 0 ? navegar(-1) : navegar(routes.CarrosseisRoute.to));
  const chegada = useLocation().state as { gerar?: boolean } | null;
  // A versão mais recente do carrossel, com o andamento da geração.
  const atualizado = useQuery(obterCarrossel, { id: inicial.id });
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
  const [camadasNoCelular, setCamadasNoCelular] = useState(false);
  const [aba, setAba] = useState("texto");
  const ativo = Math.min(ativoPedido, slides.length - 1);
  const slide = slides[ativo];
  const biblioteca = useQuery(listarImagens);
  const recentes = (biblioteca.data ?? []).filter((i) => i.kind !== "logo").slice(0, 24);
  const imagens = useImagens([...ondeSaoUsadas([{ title: "", slides }], [marca as DadosDaMarca]).keys(), ...recentes.map((i) => i.id)]);
  const agora = useRef(slides);
  agora.current = slides;

  const estado = useSalvarSozinho({
    id: inicial.id,
    brandId,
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
    // A cópia não herda a identidade usada pela geração com IA.
    mudarSlides((s) => s.toSpliced(ativo + 1, 0, { ...structuredClone(s[ativo]), chave: undefined }));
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
  // Os avisos medem o texto com as fontes carregadas; antes disso a conta sairia errada.
  const [comFontes, setComFontes] = useState(false);
  useEffect(() => {
    carregarFontes().then(() => setComFontes(true));
  }, []);
  const problemas = useMemo(() => (comFontes ? slides.map((s, i) => problemasDoSlide(s, formato, marca, i, slides.length)) : []), [comFontes, slides, formato, marca]);
  const comProblema = problemas.flatMap((p, i) => (p.length ? [i + 1] : []));
  async function organizar() {
    const [novo] = await comporSlides([slide], formato, marca);
    mudar(novo);
  }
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
  const fotos = recentes.flatMap((i) => (imagens.has(i.id) ? [{ id: i.id, kind: i.kind, dataUrl: imagens.get(i.id)!.src }] : []));

  const cheioDeSlides = slides.length >= MAXIMO_DE_SLIDES;
  const downloads = [
    { nome: formato === "linkedin" ? "PDF para o LinkedIn" : "Todas as imagens (ZIP)", Icone: Download, aoEscolher: () => void baixar(() => (formato === "linkedin" ? baixarPdf : baixarZip)(pedido)) },
    { nome: "Só este slide", Icone: Download, aoEscolher: () => void baixar(() => baixarSlide({ ...pedido, apenas: ativo })) },
  ];
  // Botão direito na miniatura: as mesmas ações do painel.
  const acoesDoSlide = [
    { nome: "Mover para antes", desligado: ativo === 0, fazer: () => mover(-1) },
    { nome: "Mover para depois", desligado: ativo === slides.length - 1, fazer: () => mover(1) },
    { nome: "Duplicar slide", desligado: cheioDeSlides, fazer: duplicar },
    { nome: "Remover slide", desligado: slides.length === 1, fazer: remover },
  ];

  // Na tira de miniaturas as setas trocam de slide; o Tab passa por ela uma vez só.
  function tecladoNaTira(e: TeclaDoReact<HTMLDivElement>) {
    const passo = ({ ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 } as Record<string, number>)[e.key];
    if (!passo || !(e.target as HTMLElement).dataset.miniatura) return;
    e.preventDefault();
    const novo = Math.max(0, Math.min(slides.length - 1, ativo + passo));
    ir(novo);
    e.currentTarget.querySelector<HTMLElement>(`[data-miniatura="${novo + 1}"]`)?.focus();
  }
  const outrosComAviso = comProblema.filter((n) => n !== ativo + 1);

  return (
    <div className="flex min-h-full flex-col gap-3 p-3 lg:h-full">
      <h1 className="sr-only">Editor de carrossel</h1>
      <header className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-secundaria btn-icone" aria-label="Voltar" onClick={voltar}><ArrowLeft size={16} aria-hidden="true" /></button>
        <input className="text-titulo hover:bg-superficie min-w-40 flex-1 rounded-lg bg-transparent px-2 py-1 text-base font-semibold" aria-label="Nome do carrossel" maxLength={80} value={titulo} onChange={(e) => setTitulo(e.target.value)} />
        <p className="text-xs" role="status" data-salvamento>{estado}</p>
        <button type="button" className="btn btn-secundaria btn-icone" aria-label="Desfazer" disabled={!temAntes} onClick={desfazer}><Undo2 size={16} aria-hidden="true" /></button>
        <button type="button" className="btn btn-secundaria btn-icone" aria-label="Refazer" disabled={!temDepois} onClick={refazer}><Redo2 size={16} aria-hidden="true" /></button>
        <select className="campo !w-auto" aria-label="Formato" value={formato} onChange={(e) => mudarFormato(e.target.value as Formato)}>
          {(Object.keys(FORMATOS) as Formato[]).map((f) => <option key={f} value={f}>{FORMATOS[f].nome}</option>)}
        </select>
        <select className="campo !w-auto" aria-label="Situação" value={status} onChange={(e) => setStatus(e.target.value)}>
          {Object.entries(NOMES_DE_STATUS).map(([valor, nome]) => <option key={valor} value={valor}>{nome}</option>)}
        </select>
        <Menu itens={downloads}>
          <button type="button" className="btn btn-primaria" disabled={baixando}>
            <Download size={16} aria-hidden="true" />
            {baixando ? "Gerando…" : "Baixar"}
            <ChevronDown size={14} aria-hidden="true" />
          </button>
        </Menu>
      </header>
      <AndamentoDaGeracao carrossel={atualizado.data ?? inicial} marca={marca} slides={() => agora.current} aplicar={mudarSlides} recarregar={atualizado.refetch} comecarJa={!!chegada?.gerar && (inicial.geracao as { estado?: string } | null)?.estado === "roteiro"} />
      {erro && <p className="text-erro text-sm" role="alert">{erro}</p>}
      {preparando && <p className="text-titulo text-sm font-medium" role="status" data-preparando>{preparando}</p>}

      <div className="editor-grade">
        <section className="bg-superficie flex min-h-0 min-w-0 flex-col gap-2 rounded-xl p-3 lg:[grid-area:palco]" aria-label="Pré-visualização">
          <div className="h-[56vh] min-h-0 max-md:h-[44vh] lg:h-auto lg:flex-1">
            <Palco slide={slide} {...opcoes} indice={ativo} selecionada={selecionada} aoSelecionar={setSelecionada} aoMudar={mudarCamada} aoMudarSlide={mudar} aoReceberFoto={receberFoto} aoEditarTexto={editarTexto} />
          </div>
          {!!problemas[ativo]?.length && (
            <div className="bg-cartao border-borda mx-auto flex max-w-full flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-xl border px-3 py-2" role="alert" aria-label="Avisos de leitura">
              <ul className="text-alerta text-xs">{problemas[ativo].map((p) => <li key={p.tipo}>{AVISOS[p.tipo]}</li>)}</ul>
              <button type="button" className="btn btn-secundaria !min-h-8" title="Move imagens e objetos; o texto não é alterado. Dá para desfazer." onClick={organizar}>Organizar este slide</button>
            </div>
          )}
          {!!outrosComAviso.length && (
            <p className="text-alerta text-center text-xs" role="status">
              Confira antes de baixar: {outrosComAviso.length === 1 ? "o slide" : "os slides"} {outrosComAviso.join(", ")} {outrosComAviso.length === 1 ? "tem" : "têm"} aviso de leitura.
            </p>
          )}
        </section>

        <div className="flex min-h-0 min-w-0 items-center gap-2 overflow-auto p-1 min-[1200px]:flex-col lg:[grid-area:tira]" role="group" aria-label="Slides" onKeyDown={tecladoNaTira}>
          {slides.map((s, i) => (
            <ContextMenu.Root key={i}>
              <ContextMenu.Trigger asChild>
                <button type="button" data-miniatura={i + 1} tabIndex={i === ativo ? 0 : -1} aria-label={`Slide ${i + 1}`} aria-current={i === ativo} onClick={() => ir(i)} onContextMenu={() => ir(i)} className={`flex-none rounded-md border-2 p-0.5 ${i === ativo ? "border-controle" : "border-transparent"}`}>
                  <Tela slide={s} marca={marca} formato={formato} imagens={imagens} total={slides.length} indice={i} largura={200} className="h-20 w-auto rounded min-[1200px]:h-auto min-[1200px]:w-20" />
                </button>
              </ContextMenu.Trigger>
              <ContextMenu.Portal>
                <ContextMenu.Content className="cartao text-texto z-50 min-w-48 !p-1 shadow-xl">
                  {acoesDoSlide.map((a) => <ContextMenu.Item key={a.nome} className="item-menu" disabled={a.desligado} onSelect={a.fazer}>{a.nome}</ContextMenu.Item>)}
                </ContextMenu.Content>
              </ContextMenu.Portal>
            </ContextMenu.Root>
          ))}
          <button type="button" className="btn btn-secundaria btn-icone sticky right-0 bottom-0 flex-none" aria-label="Adicionar slide" disabled={cheioDeSlides} onClick={adicionar}><Plus size={16} aria-hidden="true" /></button>
        </div>

        <aside className="cartao min-h-0 space-y-3 overflow-y-auto !p-4 lg:[grid-area:painel]">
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
              {
                id: "camadas",
                nome: "Camadas",
                conteudo: (
                  <>
                    {!camadasNoCelular && (
                      <div className="space-y-3 md:hidden">
                        <p className="text-sm">Mover e ajustar camadas fica melhor em uma tela maior.</p>
                        <button type="button" className="btn btn-secundaria w-full" onClick={() => setCamadasNoCelular(true)}>Editar assim mesmo</button>
                      </div>
                    )}
                    <div className={camadasNoCelular ? "space-y-4" : "space-y-4 max-md:hidden"}>
                      <AbaCamadas slide={slide} marca={marca} fotos={fotos} selecionada={selecionada} selecionar={setSelecionada} mudar={mudar} aoErrar={setErro} receberFoto={receberFoto} imagens={imagens} formato={formato} />
                    </div>
                  </>
                ),
              },
              {
                id: "post",
                nome: "Publicação",
                conteudo: (
                  <>
                    {marcas.length > 1 && (
                      <label className="block">
                        <span className="rotulo">Marca</span>
                        <select className="campo" value={brandId} onChange={(e) => setBrandId(e.target.value)}>
                          {marcas.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                        </select>
                      </label>
                    )}
                    <label className="block"><span className="rotulo">Data de publicação</span><input type="date" className="campo" value={data} onChange={(e) => setData(e.target.value)} /></label>
                    <label className="block"><span className="rotulo">Legenda</span><textarea className="campo" name="legenda" rows={7} maxLength={2200} value={legenda} onChange={(e) => { setLegenda(e.target.value); setCopiada(false); }} /></label>
                    <button type="button" className="btn btn-secundaria w-full" disabled={!legenda} onClick={() => navigator.clipboard.writeText(legenda).then(() => setCopiada(true), () => setErro("Não foi possível copiar."))}>
                      <Copy size={16} aria-hidden="true" />{copiada ? "Legenda copiada" : "Copiar legenda"}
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
