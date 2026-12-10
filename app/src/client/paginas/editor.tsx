import { ArrowLeft, ArrowRight, Download, Plus, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router";
import { type Carousel } from "wasp/entities";
import { apagarImagem, atualizarCarrossel, getMinhaMarca, obterCarrossel, useQuery } from "wasp/client/operations";
import { Link, routes } from "wasp/client/router";
import { baixarPdf, baixarSlide, baixarZip } from "../../studio/exportar";
import { enviarImagem, useImagens } from "../imagens";
import { FORMATOS, FUNDOS, LAYOUTS, type DadosDaMarca, type Formato, type Slide } from "../../studio/opcoes";
import { MARCA_DE_EXEMPLO, Tela, Vazio } from "../pecas";
import { NOMES_DE_STATUS } from "./carrosseis";

const NOMES_DE_FUNDO = { liso: "Liso", cor: "Cor da marca", gradiente: "Gradiente", manchas: "Manchas", aneis: "Anéis", imagem: "Minha imagem" };
const NOMES_DE_LAYOUT = { base: "Texto embaixo", centro: "Centralizado", destaque: "Título grande", numero: "Número em destaque", citacao: "Citação", dividido: "Dividido em dois" };
const CAMPOS = [
  { chave: "chamada", rotulo: "Chamada", max: 60, linhas: 1 },
  { chave: "titulo", rotulo: "Título", max: 140, linhas: 3 },
  { chave: "sub", rotulo: "Texto de apoio", max: 280, linhas: 3 },
  { chave: "cta", rotulo: "Botão (opcional)", max: 40, linhas: 1 },
] as const;
const MAXIMO_DE_SLIDES = 12;

export function EditorPage() {
  const { id = "" } = useParams();
  // Sempre a versão do servidor: abrir com cópia antiga em memória gravaria por cima.
  const carrossel = useQuery(obterCarrossel, { id }, { refetchOnMount: "always" });
  const marca = useQuery(getMinhaMarca);
  if (!carrossel.isFetchedAfterMount || marca.isLoading) return null;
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

function Editor({ inicial, marca }: { inicial: Carousel; marca: DadosDaMarca }) {
  const [titulo, setTitulo] = useState(inicial.title);
  const [formato, setFormato] = useState(inicial.format as Formato);
  const [status, setStatus] = useState(inicial.status);
  const [slides, setSlides] = useState(inicial.slides as unknown as Slide[]);
  const [ativo, setAtivo] = useState(0);
  const [baixando, setBaixando] = useState(false);
  const [erro, setErro] = useState("");
  const slide = slides[ativo];
  const { lista, imagens } = useImagens();
  const fotos = lista.filter((i) => i.kind === "fundo");

  const estado = useSalvarSozinho({
    id: inicial.id,
    title: titulo.trim() || "Sem título",
    format: formato,
    status: status as "rascunho" | "pronto" | "postado",
    date: inicial.date ? new Date(inicial.date).toISOString().slice(0, 10) : null,
    slides,
  });

  const mudar = (parte: Partial<Slide>) => setSlides(slides.map((s, i) => (i === ativo ? { ...s, ...parte } : s)));
  function adicionar() {
    const novo: Slide = { chamada: "", titulo: "Novo slide", sub: "", cta: "", fundo: "liso", layout: "base" };
    setSlides(slides.toSpliced(ativo + 1, 0, novo));
    setAtivo(ativo + 1);
  }
  function remover() {
    setSlides(slides.toSpliced(ativo, 1));
    setAtivo(Math.max(0, ativo - 1));
  }
  function mover(passo: number) {
    const outra = ativo + passo;
    const copia = [...slides];
    [copia[ativo], copia[outra]] = [copia[outra], copia[ativo]];
    setSlides(copia);
    setAtivo(outra);
  }
  async function baixar() {
    setBaixando(true);
    setErro("");
    try {
      await (formato === "linkedin" ? baixarPdf : baixarZip)({ slides, marca, formato, nome: titulo, imagens });
    } catch {
      setErro("Não foi possível gerar o arquivo.");
    }
    setBaixando(false);
  }
  const opcoes = { marca, formato, imagens, total: slides.length };

  async function enviarFundo(arquivo?: File) {
    if (!arquivo) return;
    setErro("");
    const alvo = ativo;
    try {
      const imagem = await enviarImagem(arquivo, "fundo");
      setSlides((atuais) => atuais.map((s, i) => (i === alvo ? { ...s, fundo: "imagem", imagem } : s)));
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível enviar.");
    }
  }
  async function apagarFundo(id: string) {
    try {
      await apagarImagem({ id });
    } catch {
      setErro("Não foi possível apagar a imagem.");
    }
  }

  return (
    <div className="flex flex-col gap-4 lg:h-full">
      <div className="flex flex-wrap items-center gap-3">
        <Link to={routes.CarrosseisRoute.to} className="btn btn-secundaria btn-icone" aria-label="Voltar aos carrosséis"><ArrowLeft size={16} aria-hidden="true" /></Link>
        <input className="text-titulo hover:bg-superficie min-w-40 flex-1 rounded-xl bg-transparent px-2 py-1 text-lg font-bold" aria-label="Nome do carrossel" maxLength={80} value={titulo} onChange={(e) => setTitulo(e.target.value)} />
        <p className="text-xs" role="status">{estado}</p>
        <div className="segmentado" role="group" aria-label="Formato">
          {(Object.keys(FORMATOS) as Formato[]).map((f) => <button key={f} type="button" aria-pressed={f === formato} onClick={() => setFormato(f)}>{FORMATOS[f].nome}</button>)}
        </div>
        <button type="button" className="btn btn-primaria" disabled={baixando} onClick={baixar}>
          <Download size={16} aria-hidden="true" />
          {baixando ? "Gerando…" : formato === "linkedin" ? "Baixar PDF" : "Baixar imagens"}
        </button>
      </div>
      {erro && <p className="text-erro text-sm" role="alert">{erro}</p>}

      <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section className="cartao flex min-h-0 min-w-0 flex-col gap-3 !p-3" aria-label="Pré-visualização">
          <div className="bg-superficie flex h-[48vh] min-h-0 items-center justify-center rounded-xl p-4 lg:h-auto lg:flex-1">
            <Tela slide={slide} {...opcoes} indice={ativo} largura={1080} className="shadow-suave max-h-full max-w-full rounded-lg" />
          </div>
          <div className="flex flex-none items-center gap-2 overflow-x-auto p-1">
            {slides.map((s, i) => (
              <button key={i} type="button" aria-label={`Slide ${i + 1}`} aria-current={i === ativo} onClick={() => setAtivo(i)} className={`flex-none rounded-md border-2 p-0.5 ${i === ativo ? "border-controle" : "border-transparent"}`}>
                <Tela slide={s} {...opcoes} indice={i} largura={200} className="border-borda h-20 w-auto rounded border" />
              </button>
            ))}
            <button type="button" className="btn btn-secundaria btn-icone flex-none" aria-label="Adicionar slide" disabled={slides.length >= MAXIMO_DE_SLIDES} onClick={adicionar}><Plus size={16} aria-hidden="true" /></button>
          </div>
        </section>

        <aside className="cartao min-h-0 space-y-4 overflow-y-auto">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm">Slide {ativo + 1} de {slides.length}</h2>
            <div className="flex gap-1">
              <button type="button" className="btn btn-texto btn-icone" aria-label="Mover para antes" disabled={ativo === 0} onClick={() => mover(-1)}><ArrowLeft size={16} aria-hidden="true" /></button>
              <button type="button" className="btn btn-texto btn-icone" aria-label="Mover para depois" disabled={ativo === slides.length - 1} onClick={() => mover(1)}><ArrowRight size={16} aria-hidden="true" /></button>
              <button type="button" className="btn btn-texto btn-icone" aria-label="Remover slide" disabled={slides.length === 1} onClick={remover}><Trash2 size={16} aria-hidden="true" /></button>
            </div>
          </div>
          {CAMPOS.map(({ chave, rotulo, max, linhas }) => (
            <label key={chave} className="block">
              <span className="rotulo">{rotulo}</span>
              <textarea className="campo" rows={linhas} maxLength={max} value={slide[chave]} onChange={(e) => mudar({ [chave]: e.target.value })} />
            </label>
          ))}
          <label className="block">
            <span className="rotulo">Layout deste slide</span>
            <select className="campo" value={slide.layout} onChange={(e) => mudar({ layout: e.target.value as Slide["layout"] })}>
              {LAYOUTS.map((l) => <option key={l} value={l}>{NOMES_DE_LAYOUT[l]}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="rotulo">Fundo deste slide</span>
            <select className="campo" value={slide.fundo} onChange={(e) => mudar({ fundo: e.target.value as Slide["fundo"] })}>
              {FUNDOS.map((f) => <option key={f} value={f}>{NOMES_DE_FUNDO[f]}</option>)}
            </select>
          </label>
          {slide.fundo === "imagem" && (
            <div className="space-y-2">
              <div className="grid grid-cols-4 gap-2">
                {fotos.map((i, n) => (
                  <button key={i.id} type="button" aria-label={`Usar imagem ${n + 1}`} aria-pressed={slide.imagem === i.id} onClick={() => mudar({ imagem: i.id })} className={`aspect-square overflow-hidden rounded-lg border-2 ${slide.imagem === i.id ? "border-controle" : "border-borda"}`}>
                    <img src={i.dataUrl} alt="" className="size-full object-cover" />
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                <label className="btn btn-secundaria focus-within:outline-foco cursor-pointer focus-within:outline-2">
                  Enviar imagem
                  <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => { enviarFundo(e.target.files?.[0]); e.target.value = ""; }} />
                </label>
                {fotos.some((i) => i.id === slide.imagem) && <button type="button" className="btn btn-texto" onClick={() => apagarFundo(slide.imagem!)}>Apagar imagem</button>}
              </div>
            </div>
          )}
          <button type="button" className="btn btn-secundaria w-full" onClick={() => baixarSlide({ slides, marca, formato, nome: titulo, imagens, apenas: ativo }).catch(() => setErro("Não foi possível gerar a imagem."))}>
            <Download size={16} aria-hidden="true" />Baixar só este slide
          </button>
          <label className="border-borda block border-t pt-4">
            <span className="rotulo">Situação do carrossel</span>
            <select className="campo" value={status} onChange={(e) => setStatus(e.target.value)}>
              {Object.entries(NOMES_DE_STATUS).map(([valor, nome]) => <option key={valor} value={valor}>{nome}</option>)}
            </select>
          </label>
          <p className="text-xs">No teste grátis as imagens saem com a marca d'água CazaTech.</p>
        </aside>
      </div>
    </div>
  );
}
