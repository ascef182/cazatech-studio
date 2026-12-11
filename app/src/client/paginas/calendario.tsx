import { DndContext, PointerSensor, TouchSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { ChevronLeft, ChevronRight, Download, Plus, Sparkles } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { type Carousel } from "wasp/entities";
import { gerarMes, listarCarrosseis, moverCarrossel, useQuery } from "wasp/client/operations";
import { Link, routes } from "wasp/client/router";
import { comporSlides } from "../../studio/compor";
import { aplicarEstilo, ESTILOS, variarCapa } from "../../studio/estilos";
import { baixarZipDoMes } from "../../studio/exportar";
import { type DadosDaMarca, type Formato, type Imagens, type Slide } from "../../studio/opcoes";
import { DIAS_DE_POSTAGEM, gerarPosts, RAMOS } from "../../studio/pautas";
import { useImagens } from "../imagens";
import { SeletorDeMarca, useMarcas } from "../marcas";
import { ondeSaoUsadas } from "../../studio/uso";
import { Erro, Esqueleto, MARCA_DE_EXEMPLO, Pagina, Tela, Vazio } from "../pecas";
import { Janela } from "../ui";
import { NOMES_DE_STATUS } from "./carrosseis";

const VISUAIS = ESTILOS.flatMap((estilo) => (estilo.paletas.length ? estilo.paletas : [undefined]).map((paleta) => ({ id: estilo.nome + (paleta?.nome ?? ""), nome: paleta ? `${estilo.nome}, ${paleta.nome.toLowerCase()}` : estilo.nome, estilo, paleta })));
const visualDoRamo = (id: string) => VISUAIS.find((v) => v.estilo.nome === RAMOS.find((r) => r.id === id)?.visual)?.id ?? "";

const SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const BOLINHA: Record<string, string> = { rascunho: "bg-borda-campo", pronto: "bg-controle", postado: "bg-sucesso" };

// Datas de calendário como texto AAAA-MM-DD, sem fuso: um post do dia 1 nunca vira dia 31.
const chave = (d: Date) => d.toISOString().slice(0, 10);
const diaUTC = (ano: number, mes: number, dia: number) => new Date(Date.UTC(ano, mes, dia));
const dataDe = (c: Carousel) => (c.date ? chave(new Date(c.date)) : null);
const porExtenso = (iso: string, opcoes: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("pt-BR", { ...opcoes, timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

type Visual = { marcaDe: (brandId: string) => DadosDaMarca; imagens: Imagens };

function Post({ c, marcaDe, imagens, compacto }: Visual & { c: Carousel; compacto?: boolean }) {
  const { listeners, setNodeRef, transform, isDragging } = useDraggable({ id: c.id });
  const navegar = useNavigate();
  const slides = c.slides as unknown as Slide[];
  return (
    <button
      ref={setNodeRef}
      type="button"
      {...listeners}
      data-post={c.title}
      onClick={() => navegar(routes.EditorRoute.build({ params: { id: c.id } }))}
      style={transform ? { transform: `translate(${transform.x}px, ${transform.y}px)` } : undefined}
      className={`bg-cartao border-borda relative flex w-full items-center gap-2 rounded-lg border p-1 text-left ${isDragging ? "shadow-suave z-20 opacity-90" : ""}`}
      aria-label={`${c.title}, ${NOMES_DE_STATUS[c.status]}`}
    >
      <Tela slide={slides[0]} marca={marcaDe(c.brandId)} imagens={imagens} formato={c.format as Formato} indice={0} total={slides.length} largura={140} className={`h-auto flex-none rounded ${compacto ? "w-9" : "w-12"}`} />
      <span className="text-titulo line-clamp-2 min-w-0 flex-1 text-[11px] leading-tight">{c.title}</span>
      <span aria-hidden="true" className={`absolute top-1 right-1 size-2 rounded-full ${BOLINHA[c.status]}`} />
    </button>
  );
}

function Alvo({ id, className, children, rotulo }: { id: string; className: string; children: ReactNode; rotulo: string }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div ref={setNodeRef} data-dia={id} role="group" aria-label={rotulo} className={`${className} ${isOver ? "bg-primaria/15" : ""}`}>
      {children}
    </div>
  );
}

export function CalendarioPage() {
  const lista = useQuery(listarCarrosseis);
  const { marcas, ativa, marcaDe, ...marca } = useMarcas();
  const [soDaMarca, setSoDaMarca] = useState("");
  const imagens = useImagens([...ondeSaoUsadas(lista.data ?? [], marcas).keys()]);
  const hoje = new Date();
  const hojeIso = chave(diaUTC(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()));
  const [mes, setMes] = useState({ ano: hoje.getFullYear(), mes: hoje.getMonth() });
  const [gerando, setGerando] = useState(false);
  const [progresso, setProgresso] = useState("");
  const [erro, setErro] = useState("");
  const [ramo, setRamo] = useState(RAMOS[0].id);
  const [porSemana, setPorSemana] = useState("3");
  const [visualEscolhido, setVisualEscolhido] = useState(() => visualDoRamo(RAMOS[0].id));
  // Distância mínima: um clique abre o post, só arrastar de verdade move.
  const sensores = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }));

  if (lista.isLoading || marca.isLoading) return <Esqueleto />;
  if (lista.error) return <Erro />;

  const visual: Visual = { marcaDe, imagens };
  const inicio = diaUTC(mes.ano, mes.mes, 1);
  const totalDeDias = diaUTC(mes.ano, mes.mes + 1, 0).getUTCDate();
  const dias = Array.from({ length: totalDeDias }, (_, i) => chave(diaUTC(mes.ano, mes.mes, i + 1)));
  const brancos = inicio.getUTCDay();
  const todos = (lista.data ?? []).filter((c) => !soDaMarca || c.brandId === soDaMarca);
  const doDia = (dia: string) => todos.filter((c) => dataDe(c) === dia);
  const semData = todos.filter((c) => !c.date);
  const doMes = dias.flatMap(doDia);
  const nomeDoMes = porExtenso(chave(inicio), { month: "long", year: "numeric" });
  const andar = (passo: number) => {
    const d = diaUTC(mes.ano, mes.mes + passo, 1);
    setMes({ ano: d.getUTCFullYear(), mes: d.getUTCMonth() });
  };

  const soltar = ({ active, over }: DragEndEvent) => {
    if (!over) return;
    const date = over.id === "sem-data" ? null : String(over.id);
    const post = todos.find((c) => c.id === active.id);
    if (!post || dataDe(post) === date) return;
    setErro("");
    moverCarrossel({ id: post.id, date }).catch(() => setErro("Não foi possível mover o post."));
  };

  const vagas = dias.filter((d) => d >= hojeIso && !(lista.data ?? []).some((c) => c.brandId === ativa?.id && dataDe(c) === d) && DIAS_DE_POSTAGEM[porSemana].includes(new Date(`${d}T00:00:00Z`).getUTCDay()));

  async function gerar() {
    setErro("");
    setProgresso("Criando os posts…");
    try {
      const escolhido = VISUAIS.find((v) => v.id === visualEscolhido);
      const posts = gerarPosts(ramo, vagas).map((p, i) => (escolhido ? { ...p, slides: variarCapa(aplicarEstilo(p.slides, escolhido.estilo, escolhido.paleta), p.title, i) } : p));
      for (const post of posts) post.slides = await comporSlides(post.slides, "retrato", ativa!);
      await gerarMes({ brandId: ativa!.id, posts });
      setGerando(false);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível gerar o mês.");
    }
    setProgresso("");
  }

  async function baixar() {
    setErro("");
    try {
      await baixarZipDoMes(
        doMes.map((c) => ({ marca: marcaDe(c.brandId), data: dataDe(c)!, nome: c.title, formato: c.format as Formato, legenda: c.caption, slides: c.slides as unknown as Slide[] })),
        { marca: ativa ?? MARCA_DE_EXEMPLO, imagens, nome: nomeDoMes },
        (feito, total) => setProgresso(`Gerando ${feito} de ${total}…`),
      );
    } catch {
      setErro("Não foi possível gerar o arquivo do mês.");
    }
    setProgresso("");
  }

  return (
    <Pagina
      titulo={nomeDoMes.charAt(0).toUpperCase() + nomeDoMes.slice(1)}
      resumo={`${doMes.length} ${doMes.length === 1 ? "post" : "posts"} no mês. Arraste para mudar o dia.`}
      filtros={
        <>
          <button type="button" className="btn btn-secundaria btn-icone" aria-label="Mês anterior" onClick={() => andar(-1)}><ChevronLeft size={16} aria-hidden="true" /></button>
          <button type="button" className="btn btn-secundaria btn-icone" aria-label="Próximo mês" onClick={() => andar(1)}><ChevronRight size={16} aria-hidden="true" /></button>
          {marcas.length > 1 && (
            <select className="campo !w-auto" aria-label="Mostrar a marca" value={soDaMarca} onChange={(e) => setSoDaMarca(e.target.value)}>
              <option value="">Todas as marcas</option>
              {marcas.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          )}
        </>
      }
      acoes={
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-secundaria" disabled={!doMes.length || !!progresso} onClick={baixar}>
            <Download size={16} aria-hidden="true" />{progresso && !gerando ? progresso : "Baixar mês"}
          </button>
          <button type="button" className="btn btn-primaria" onClick={() => { setErro(""); setGerando(true); }}>
            <Sparkles size={16} aria-hidden="true" />Gerar mês
          </button>
        </div>
      }
    >
      {erro && !gerando && <p className="text-erro text-sm" role="alert">{erro}</p>}

      <DndContext
        sensors={sensores}
        onDragEnd={soltar}
        accessibility={{
          screenReaderInstructions: { draggable: "Para mudar o dia pelo teclado, abra o post e altere a data na aba Post." },
          announcements: { onDragStart: () => "Arrastando o post.", onDragOver: () => "", onDragEnd: () => "Post solto.", onDragCancel: () => "Movimento cancelado." },
        }}
      >
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_14rem]">
          {/* No computador, grade do mês; no celular, lista por dia. */}
          <div className="cartao overflow-hidden !p-0">
            <div className="border-borda hidden grid-cols-7 border-b md:grid">
              {SEMANA.map((d) => <span key={d} className="px-2 py-2 text-xs font-bold">{d}</span>)}
            </div>
            <div className="md:grid md:grid-cols-7">
              {Array.from({ length: brancos }, (_, i) => <div key={i} className="border-borda bg-superficie/50 hidden border-r border-b md:block" />)}
              {dias.map((dia) => (
                <Alvo key={dia} id={dia} rotulo={porExtenso(dia, { weekday: "long", day: "numeric", month: "long" })} className={`border-borda gap-3 border-b p-2 md:flex md:min-h-28 md:flex-col md:gap-1 md:border-r md:p-1.5 ${dia < hojeIso && !doDia(dia).length ? "hidden" : "flex min-h-11"}`}>
                  <span className={`flex h-6 w-14 flex-none items-center gap-1 text-xs md:w-6 md:justify-center ${dia === hojeIso ? "text-sobre-primaria bg-primaria rounded-full px-2 font-bold md:px-0" : ""}`}>
                    <span className="md:hidden">{porExtenso(dia, { weekday: "short" })}</span>
                    {Number(dia.slice(8))}
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    {doDia(dia).map((c) => <Post key={c.id} c={c} {...visual} compacto />)}
                  </div>
                </Alvo>
              ))}
              {Array.from({ length: (7 - ((brancos + totalDeDias) % 7)) % 7 }, (_, i) => <div key={i} className="border-borda bg-superficie/50 hidden border-r border-b md:block" />)}
            </div>
          </div>

          <Alvo id="sem-data" rotulo="Posts sem data" className="cartao max-h-[34rem] space-y-2 overflow-y-auto !p-3">
            <h2 className="text-sm">Sem data</h2>
            {semData.length ? (
              semData.map((c) => <Post key={c.id} c={c} {...visual} />)
            ) : (
              <p className="text-xs">Arraste um post para cá para tirar do calendário.</p>
            )}
            <Link to={routes.CriarRoute.to} className="btn btn-texto w-full"><Plus size={16} aria-hidden="true" />Criar a partir de um modelo</Link>
          </Alvo>
        </div>
      </DndContext>

      <p className="flex flex-wrap gap-4 text-xs">
        {Object.entries(BOLINHA).map(([nome, cor]) => (
          <span key={nome} className="flex items-center gap-1.5"><span aria-hidden="true" className={`size-2 rounded-full ${cor}`} />{NOMES_DE_STATUS[nome]}</span>
        ))}
      </p>

      <Janela aberta={gerando} aoMudar={setGerando} titulo="Gerar mês" descricao={`Preenche os dias livres de ${nomeDoMes}, de hoje em diante, com pautas do seu ramo. Nada do que já existe é alterado.`}>
        {!ativa ? (
          <div className="mt-4"><Vazio titulo="Falta a sua marca" texto="Os posts saem com o seu nome e as suas cores."><Link to={routes.MarcasRoute.to} className="btn btn-primaria">Configurar marca</Link></Vazio></div>
        ) : (
          <div className="mt-4 space-y-4">
            <SeletorDeMarca />
            <label className="block">
              <span className="rotulo">Ramo</span>
              <select className="campo" value={ramo} onChange={(e) => { setRamo(e.target.value); setVisualEscolhido(visualDoRamo(e.target.value)); }}>
                {RAMOS.map((r) => <option key={r.id} value={r.id}>{r.nome}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="rotulo">Posts por semana</span>
              <select className="campo" value={porSemana} onChange={(e) => setPorSemana(e.target.value)}>
                <option value="3">3 (segunda, quarta e sexta)</option>
                <option value="5">5 (de segunda a sexta)</option>
                <option value="7">7 (todos os dias)</option>
              </select>
            </label>
            <label className="block">
              <span className="rotulo">Visual</span>
              <select className="campo" value={visualEscolhido} onChange={(e) => setVisualEscolhido(e.target.value)}>
                <option value="">Simples, com a cor da marca</option>
                {VISUAIS.map((v) => <option key={v.id} value={v.id}>{v.nome}</option>)}
              </select>
            </label>
            {erro && <p className="text-erro text-sm" role="alert">{erro}</p>}
            <button type="button" className="btn btn-primaria w-full" disabled={!vagas.length || !!progresso} onClick={gerar}>
              {progresso || (vagas.length ? `Criar ${vagas.length} ${vagas.length === 1 ? "post" : "posts"}` : "Não há dias livres neste mês")}
            </button>
            <p className="text-xs">Os textos são um ponto de partida: revise cada post antes de publicar.</p>
          </div>
        )}
      </Janela>
    </Pagina>
  );
}
