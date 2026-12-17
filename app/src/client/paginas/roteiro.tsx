// Entre escrever e gastar: a pessoa aprova o texto e depois escolhe o desenho.
import { ArrowDown, ArrowUp, Copy, Plus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router";
import { type Carousel } from "wasp/entities";
import { atualizarRoteiro, obterCarrossel, useQuery } from "wasp/client/operations";
import { Link, routes } from "wasp/client/router";
import { ESTILOS } from "../../studio/estilos";
import { type Geracao, type Roteiro } from "../../studio/ia/geracao";
import { type DadosDaMarca, type Slide } from "../../studio/opcoes";
import { motivo, vestir } from "../ia";
import { useMarcas } from "../marcas";
import { Esqueleto, Tela, Vazio } from "../pecas";

type Pagina = { slide: Slide; da: Roteiro };

// As duas telas partem da versão do servidor e só valem enquanto o roteiro não virou desenho.
function Passo({ children }: { children: (carrossel: Carousel, geracao: Geracao) => React.ReactNode }) {
  const { id = "" } = useParams();
  const consulta = useQuery(obterCarrossel, { id }, { refetchOnMount: "always" });
  const marcas = useMarcas();
  // Só a primeira carga: as gravações daqui recarregam a consulta e não podem desmontar a tela.
  const [inicial, setInicial] = useState<Carousel | null>(null);
  useEffect(() => {
    if (consulta.isFetchedAfterMount && consulta.data) setInicial((antes) => antes ?? (consulta.data as Carousel));
  }, [consulta.isFetchedAfterMount, consulta.data]);
  if (consulta.isFetchedAfterMount && !consulta.data) {
    return (
      <Vazio titulo="Carrossel não encontrado" texto="Ele pode ter sido excluído.">
        <Link to={routes.CarrosseisRoute.to} className="btn btn-primaria">Ver meus carrosséis</Link>
      </Vazio>
    );
  }
  if (!inicial || marcas.isLoading) return <Esqueleto />;
  const geracao = inicial.geracao as unknown as Geracao | null;
  if (geracao?.estado !== "roteiro") return <Navigate to={routes.EditorRoute.build({ params: { id } })} replace />;
  return children(inicial, geracao);
}

function Cabecalho({ passo, titulo, estado }: { passo: 2 | 3; titulo: string; estado: string }) {
  return (
    <header className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ol className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm" aria-label="Passos">
          {["Assunto", "Roteiro", "Direção visual", "Editor"].map((nome, i) => (
            <li key={nome} aria-current={i + 1 === passo ? "step" : undefined} className={i + 1 === passo ? "text-selecao-texto font-semibold" : ""}>
              {i + 1}. {nome}
            </li>
          ))}
        </ol>
        <div className="flex items-center gap-3">
          <span className="text-xs" role="status">{estado}</span>
          <Link to={routes.CarrosseisRoute.to} className="btn btn-texto">Sair</Link>
        </div>
      </div>
      <h1 className="text-[1.75rem] leading-tight">{titulo}</h1>
    </header>
  );
}

const VAZIO: Slide = { chamada: "", titulo: "Novo *slide*", sub: "", cta: "", fundo: "liso", layout: "base" };
const novaChave = (slide: Slide): Slide => ({ ...slide, chave: crypto.randomUUID() });

function Revisao({ carrossel, geracao }: { carrossel: Carousel; geracao: Geracao }) {
  const navegar = useNavigate();
  const [paginas, setPaginas] = useState<Pagina[]>(() =>
    (carrossel.slides as unknown as Slide[]).map((slide, i) => ({ slide: slide.chave ? slide : novaChave(slide), da: geracao.roteiro[i] ?? { foto: "", objeto: "", destaque: "" } })),
  );
  const [legenda, setLegenda] = useState(carrossel.caption);
  const [estado, setEstado] = useState("Salvo");
  const texto = JSON.stringify({ id: carrossel.id, caption: legenda, slides: paginas.map((p) => p.slide), roteiro: paginas.map((p) => p.da) });
  const salvo = useRef(texto);
  const atual = useRef(texto);
  atual.current = texto;
  const fila = useRef(Promise.resolve(true));

  // Um pedido por vez; devolve se o último estado ficou gravado.
  function salvar() {
    const agora = atual.current;
    if (agora === salvo.current) return fila.current;
    salvo.current = agora;
    setEstado("Salvando…");
    fila.current = fila.current.then(() =>
      atualizarRoteiro(JSON.parse(agora)).then(
        () => (setEstado("Salvo"), true),
        (x) => {
          salvo.current = "";
          setEstado(`Não salvou: ${motivo(x)}`);
          return false;
        },
      ),
    );
    return fila.current;
  }
  useEffect(() => {
    const espera = setTimeout(salvar, 700);
    return () => clearTimeout(espera);
  }, [texto]);
  // Sair antes do prazo não perde a última frase.
  useEffect(() => () => void salvar(), []);

  const mudar = (i: number, slide: Partial<Slide>, da?: Partial<Roteiro>) =>
    setPaginas((todas) => todas.map((p, n) => (n === i ? { slide: { ...p.slide, ...slide }, da: { ...p.da, ...da } } : p)));
  const mover = (i: number, passo: number) =>
    setPaginas((todas) => {
      const novas = [...todas];
      [novas[i], novas[i + passo]] = [novas[i + passo], novas[i]];
      return novas;
    });

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <Cabecalho passo={2} titulo="Revise o texto" estado={estado} />
      <p className="text-sm">Escreva *assim* para destacar uma palavra. Nenhuma imagem é pedida antes de você terminar.</p>
      <ol className="space-y-3">
        {paginas.map(({ slide, da }, i) => (
          <li key={slide.chave} className="cartao space-y-2" aria-label={`Slide ${i + 1}`}>
            <div className="flex items-center justify-between">
              <h2 className="text-base">Slide {i + 1}</h2>
              <div className="flex">
                <button type="button" className="btn btn-texto btn-icone" aria-label={`Subir o slide ${i + 1}`} disabled={!i} onClick={() => mover(i, -1)}><ArrowUp size={16} aria-hidden="true" /></button>
                <button type="button" className="btn btn-texto btn-icone" aria-label={`Descer o slide ${i + 1}`} disabled={i === paginas.length - 1} onClick={() => mover(i, 1)}><ArrowDown size={16} aria-hidden="true" /></button>
                <button type="button" className="btn btn-texto btn-icone" aria-label={`Duplicar o slide ${i + 1}`} disabled={paginas.length >= 10} onClick={() => setPaginas((t) => t.toSpliced(i + 1, 0, { slide: novaChave(slide), da }))}><Copy size={16} aria-hidden="true" /></button>
                <button type="button" className="btn btn-texto btn-icone" aria-label={`Remover o slide ${i + 1}`} disabled={paginas.length <= 3} onClick={() => setPaginas((t) => t.toSpliced(i, 1))}><Trash2 size={16} aria-hidden="true" /></button>
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-[10rem_1fr]">
              <label><span className="rotulo">Chamada</span><input className="campo" maxLength={60} value={slide.chamada} onChange={(e) => mudar(i, { chamada: e.target.value })} /></label>
              <label><span className="rotulo">Título</span><input className="campo" maxLength={140} value={slide.titulo} onChange={(e) => mudar(i, { titulo: e.target.value })} /></label>
            </div>
            <label className="block"><span className="rotulo">Texto de apoio</span><textarea className="campo" rows={2} maxLength={280} value={slide.sub} onChange={(e) => mudar(i, { sub: e.target.value })} /></label>
            {(i === paginas.length - 1 || slide.cta) && <label className="block"><span className="rotulo">Botão</span><input className="campo" maxLength={40} value={slide.cta} onChange={(e) => mudar(i, { cta: e.target.value })} /></label>}
            <label className="block"><span className="rotulo">Imagem que combina</span><input className="campo" maxLength={300} value={da.foto} onChange={(e) => mudar(i, {}, { foto: e.target.value })} /></label>
          </li>
        ))}
      </ol>
      <button type="button" className="btn btn-secundaria" disabled={paginas.length >= 10} onClick={() => setPaginas((t) => [...t, { slide: novaChave(VAZIO), da: { foto: "", objeto: "", destaque: "" } }])}>
        <Plus size={16} aria-hidden="true" />Adicionar slide
      </button>
      <label className="block"><span className="rotulo">Legenda da publicação</span><textarea className="campo" rows={4} maxLength={2200} value={legenda} onChange={(e) => setLegenda(e.target.value)} /></label>
      <div className="flex justify-end">
        <button type="button" className="btn btn-primaria" onClick={async () => (await salvar()) && navegar(routes.DirecaoRoute.build({ params: { id: carrossel.id } }))}>Escolher o visual</button>
      </div>
    </div>
  );
}

function Direcao({ carrossel, geracao }: { carrossel: Carousel; geracao: Geracao }) {
  const navegar = useNavigate();
  const marca: DadosDaMarca = useMarcas().marcaDe(carrossel.brandId);
  const [visual, setVisual] = useState(ESTILOS.some((e) => e.nome === geracao.briefing.visual) ? geracao.briefing.visual : ESTILOS[0].nome);
  const [paleta, setPaleta] = useState(geracao.briefing.paleta ?? 0);
  const [comFotos, setComFotos] = useState(geracao.briefing.comFotos);
  const [direcao, setDirecao] = useState(geracao.briefing.direcao ?? "");
  const [aviso, setAviso] = useState("");
  const [enviando, setEnviando] = useState(false);
  const slides = carrossel.slides as unknown as Slide[];
  const estilo = ESTILOS.find((e) => e.nome === visual)!;
  const capas = useMemo(() => ESTILOS.map((e) => ({ nome: e.nome, slide: e.montar()[0] })), []);
  const previa = useMemo(() => vestir(slides, geracao.roteiro, estilo, marca.name, paleta), [estilo, paleta, marca.name]);

  async function criar() {
    setEnviando(true);
    setAviso("");
    try {
      await atualizarRoteiro({ id: carrossel.id, caption: carrossel.caption, slides, roteiro: geracao.roteiro, visual, paleta, comFotos, direcao: direcao.trim() });
      navegar(routes.EditorRoute.build({ params: { id: carrossel.id } }), { state: { gerar: true } });
    } catch (x) {
      setAviso(motivo(x));
      setEnviando(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <Cabecalho passo={3} titulo="Escolha o visual" estado="" />
      <div className="flex gap-3 overflow-x-auto pb-2" role="group" aria-label="Visual">
        {capas.map((c) => (
          <button key={c.nome} type="button" aria-pressed={c.nome === visual} onClick={() => { setVisual(c.nome); setPaleta(0); }} className="w-28 flex-none cursor-pointer text-left">
            <span className={`block overflow-hidden rounded-lg border-2 ${c.nome === visual ? "border-selecao-texto" : "border-transparent"}`}>
              <Tela slide={c.slide} marca={marca} formato="retrato" indice={0} total={7} imagens={new Map()} largura={224} className="h-auto w-full" />
            </span>
            <span className={`mt-1 block truncate text-xs ${c.nome === visual ? "text-titulo font-semibold" : ""}`}>{c.nome}</span>
          </button>
        ))}
      </div>

      <section className="cartao space-y-3" aria-label="Prévia com os seus textos">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base">Com os seus textos</h2>
          <div className="flex gap-1.5">
            {estilo.paletas.map((p, i) => (
              <button key={p.nome} type="button" aria-label={`Paleta ${p.nome}`} title={p.nome} aria-pressed={i === paleta} onClick={() => setPaleta(i)} className={`size-7 rounded-full border-2 ${i === paleta ? "border-controle" : "border-borda"}`} style={{ background: `linear-gradient(135deg, ${p.claro} 50%, ${p.escuro} 50%)` }} />
            ))}
          </div>
        </div>
        <div className="flex gap-3 overflow-x-auto pb-2">
          {previa.map((s, i) => <Tela key={i} slide={s} marca={marca} formato="retrato" indice={i} total={previa.length} imagens={new Map()} largura={440} className="h-auto w-52 flex-none rounded-lg" />)}
        </div>
      </section>

      <section className="cartao space-y-3" aria-label="Imagens">
        <label className="text-titulo flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" checked={comFotos} onChange={(e) => setComFotos(e.target.checked)} />
          Uma imagem criada por IA em cada slide
        </label>
        {comFotos && (
          <label className="block">
            <span className="rotulo">Direção das imagens (vale para todas)</span>
            <input className="campo" maxLength={300} placeholder="Ex.: luz natural, tons quentes, ambiente de escritório" value={direcao} onChange={(e) => setDirecao(e.target.value)} />
          </label>
        )}
        <p className="text-sm">{comFotos ? `${slides.length} imagens, cobradas pelo seu provedor de IA. As fotos da prévia são de exemplo.` : "Ficam as imagens de exemplo do visual, sem custo de imagem."}</p>
      </section>

      {aviso && <p className="text-erro text-sm" role="alert">{aviso}</p>}
      <div className="flex flex-wrap justify-between gap-2">
        <Link to={routes.RoteiroRoute.to} params={{ id: carrossel.id }} className="btn btn-secundaria">Voltar ao texto</Link>
        <button type="button" className="btn btn-primaria" disabled={enviando} onClick={criar}>
          {comFotos ? `Criar carrossel com ${slides.length} imagens` : "Criar carrossel"}
        </button>
      </div>
    </div>
  );
}

export const RoteiroPage = () => <Passo>{(c, g) => <Revisao carrossel={c} geracao={g} />}</Passo>;
export const DirecaoPage = () => <Passo>{(c, g) => <Direcao carrossel={c} geracao={g} />}</Passo>;
