import { BookOpen, Building2, HeartPulse, Newspaper, Palette, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { criarCarrossel, getIa, listarCarrosseis, listarImagens, useQuery } from "wasp/client/operations";
import { Link, routes } from "wasp/client/router";
import { PromptComposer } from "../../components/ui/prompt-composer";
import { comporSlides } from "../../studio/compor";
import { ESTILOS } from "../../studio/estilos";
import { type Geracao } from "../../studio/ia/geracao";
import { MAXIMO_DE_BYTES_NA_CONTA, type DadosDaMarca, type Formato, type Imagens, type Slide } from "../../studio/opcoes";
import { ondeSaoUsadas } from "../../studio/uso";
import { useImagens } from "../imagens";
import { escolherMarca, useMarcas } from "../marcas";
import { Aviso, Erro, Esqueleto, MARCA_DE_EXEMPLO, Tela } from "../pecas";
import { NOMES_DE_STATUS } from "./carrosseis";

const DESTAQUES = ["Colagem criador", "Clínica", "Editorial", "Imobiliária", "Brutalismo", "Impacto"];

const tempo = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" });
function haQuanto(data: Date) {
  const minutos = Math.round((new Date(data).getTime() - Date.now()) / 60_000);
  if (minutos > -1) return "agora";
  if (minutos > -60) return tempo.format(minutos, "minute");
  if (minutos > -24 * 60) return tempo.format(Math.round(minutos / 60), "hour");
  return tempo.format(Math.round(minutos / (24 * 60)), "day");
}

const VISUAIS = [
  { valor: "Manchete", nome: "Manchete", Icone: Newspaper },
  { valor: "Clínica", nome: "Clínica", Icone: HeartPulse },
  { valor: "Editorial", nome: "Editorial", Icone: BookOpen },
  { valor: "Imobiliária", nome: "Imobiliária", Icone: Building2 },
];
const EXEMPLOS = [
  "5 erros de quem está começando a gravar vídeos...",
  "O que saber antes de fazer uma limpeza de pele...",
  "Como escolher o primeiro apartamento sem se arrepender...",
  "3 trocas práticas no café da manhã de quem tem pressa...",
];

// O palco: o assunto, o visual e a marca aparecem na hora num carrossel de verdade.
function Palco({ marca, marcas, imagens }: { marca: (DadosDaMarca & { id: string }) | null; marcas: { id: string; name: string }[]; imagens: Imagens }) {
  const ia = useQuery(getIa);
  const navegar = useNavigate();
  const [assunto, setAssunto] = useState("");
  const [visual, setVisual] = useState(VISUAIS[0].valor);
  const [criando, setCriando] = useState(false);
  const [aviso, setAviso] = useState("");
  const comIa = !!ia.data;
  const slides = useMemo(() => {
    const estilo = ESTILOS.find((e) => e.nome === visual)!;
    return estilo.montar(estilo.paletas[0]);
  }, [visual]);
  const capa = useMemo(() => (assunto.trim() ? { ...slides[0], titulo: assunto.trim().slice(0, 70) } : slides[0]), [slides, assunto]);

  // Com IA, o pedido segue para "Criar carrossel", onde a pessoa vê o custo antes de confirmar.
  // Sem IA, o carrossel nasce do modelo escolhido, com o assunto na capa.
  async function enviar() {
    if (comIa) return navegar(routes.CriarRoute.to, { state: { assunto: assunto.trim(), visual } });
    setCriando(true);
    setAviso("");
    try {
      const titulo = assunto.trim();
      const novos = slides.map((s, i) => (i === 0 ? { ...s, titulo: titulo.slice(0, 140) } : s));
      const c = await criarCarrossel({ brandId: marca!.id, title: titulo.slice(0, 80), format: "retrato", status: "rascunho", date: null, caption: "", slides: await comporSlides(novos, "retrato", marca!) });
      navegar(routes.EditorRoute.build({ params: { id: c.id } }));
    } catch (x) {
      setAviso(x instanceof Error ? x.message : "Não foi possível criar. Tente de novo.");
      setCriando(false);
    }
  }

  return (
    <section data-tema="escuro" className="palco-ia text-texto overflow-hidden rounded-3xl pt-8 md:pt-12" aria-labelledby="chamada">
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 px-4 text-center">
        <h1 id="chamada" className="text-3xl leading-tight text-balance md:text-5xl">{marca ? "O que vamos criar hoje?" : "Primeiro, a sua marca"}</h1>
        {marca ? (
          <>
            <PromptComposer
              valor={assunto}
              aoMudar={setAssunto}
              aoEnviar={enviar}
              exemplos={EXEMPLOS}
              rotulo="Assunto do carrossel"
              rotuloDoEnvio={comIa ? "Continuar" : "Criar carrossel"}
              maximo={comIa ? 600 : 140}
              andamento={criando ? "Montando o carrossel…" : undefined}
              escolhas={{ rotulo: "Visual", opcoes: VISUAIS, valor: visual, aoMudar: setVisual }}
              menu={marcas.length > 1 ? { rotulo: "Marca", Icone: Palette, opcoes: marcas.map((m) => ({ valor: m.id, nome: m.name })), valor: marca.id, aoMudar: escolherMarca } : undefined}
            />
            {aviso && <p className="text-erro text-sm" role="alert">{aviso}</p>}
            <p className="text-xs">
              {comIa ? (
                <>Na próxima tela você confere o pedido antes de a IA escrever. <Link to={routes.ModelosRoute.to} className="text-selecao-texto font-medium underline">Usar um modelo</Link></>
              ) : (
                <>Sem chave de IA, os textos vêm do modelo e o assunto vai para a capa. <Link to={routes.ConfiguracoesRoute.to} params={{ secao: "ia" }} className="text-selecao-texto font-medium underline">Ligar a IA</Link></>
              )}
            </p>
          </>
        ) : (
          <>
            <p className="text-base">O nome e a cor da marca entram sozinhos em cada carrossel.</p>
            <Link to={routes.MarcasRoute.to} className="btn btn-primaria !min-h-11 !px-5">Definir minha marca</Link>
          </>
        )}
      </div>
      {/* Os slides saem pela borda direita, como quem arrasta para ver os próximos. */}
      <div className="mt-8 flex gap-3 overflow-hidden pb-8 pl-4 md:pl-8" aria-hidden="true">
        {slides.slice(0, 5).map((s, i) => (
          <Tela key={`${visual}-${i}`} slide={i === 0 ? capa : s} marca={marca ?? MARCA_DE_EXEMPLO} formato="retrato" indice={i} total={slides.length} imagens={imagens} largura={440} className="h-56 w-auto flex-none rounded-lg md:h-72" />
        ))}
      </div>
    </section>
  );
}

const capaEmPe = "h-auto w-full rounded-lg";

export function InicioPage() {
  const { marcas, ativa, marcaDe, ...marca } = useMarcas();
  const lista = useQuery(listarCarrosseis);
  const biblioteca = useQuery(listarImagens);
  const navegar = useNavigate();
  const imagens = useImagens([...ondeSaoUsadas((lista.data ?? []).slice(0, 6), marcas).keys(), ativa?.logoId]);
  const destaques = useMemo(() => DESTAQUES.flatMap((nome) => ESTILOS.filter((e) => e.nome === nome)).map((e) => ({ nome: e.nome, grupo: e.grupo, slides: e.montar(e.paletas[0]) })), []);
  if (marca.error || lista.error) return <Erro />;
  if (marca.isLoading || lista.isLoading) return <Esqueleto />;

  const carrosseis = lista.data ?? [];
  const contar = (status: string) => carrosseis.filter((c) => c.status === status).length;
  const incompletas = carrosseis.filter((c) => {
    const estado = (c.geracao as unknown as Geracao | null)?.estado;
    return estado && estado !== "concluida" && estado !== "cancelada";
  });
  const hoje = new Date().toLocaleDateString("sv-SE");
  const atrasados = carrosseis.filter((c) => c.date && c.status !== "postado" && new Date(c.date).toISOString().slice(0, 10) < hoje);
  const cheio = (biblioteca.data ?? []).reduce((soma, i) => soma + i.tamanho, 0) / MAXIMO_DE_BYTES_NA_CONTA;
  const filtros = [
    { nome: "Todos", valor: carrosseis.length, situacao: "" },
    { nome: "Rascunhos", valor: contar("rascunho"), situacao: "rascunho" },
    { nome: "Prontos", valor: contar("pronto"), situacao: "pronto" },
    { nome: "Publicados", valor: contar("postado"), situacao: "postado" },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8">
      <div className="space-y-3">
        <Palco marca={ativa ?? null} marcas={marcas} imagens={imagens} />
        {!!incompletas.length && (
          <Aviso tipo="alerta" acao={<Link to={routes.EditorRoute.to} params={{ id: incompletas[0].id }} className="btn btn-secundaria">Continuar</Link>}>
            {incompletas.length === 1 ? "1 carrossel com IA por terminar" : `${incompletas.length} carrosséis com IA por terminar`}: {incompletas[0].title}
          </Aviso>
        )}
        {!!atrasados.length && (
          <Aviso tipo="alerta" acao={<Link to={routes.CalendarioRoute.to} className="btn btn-secundaria">Ver calendário</Link>}>
            {atrasados.length === 1 ? "1 post com a data vencida" : `${atrasados.length} posts com a data vencida`} e ainda sem “Publicado”.
          </Aviso>
        )}
        {cheio > 0.8 && (
          <Aviso tipo="alerta" acao={<Link to={routes.ImagensRoute.to} className="btn btn-secundaria">Liberar espaço</Link>}>
            O espaço de imagens está {Math.min(100, Math.round(cheio * 100))}% usado.
          </Aviso>
        )}
      </div>

      {!!carrosseis.length && (
        <section aria-labelledby="recentes">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
            <h2 id="recentes" className="text-xl">Continue trabalhando</h2>
            <ul className="flex flex-wrap gap-x-5 text-sm" aria-label="Resumo">
              {filtros.map((f) => (
                <li key={f.nome}>
                  <Link to={routes.CarrosseisRoute.to} search={f.situacao ? { situacao: f.situacao } : {}} className="hover:text-selecao-texto">
                    {f.nome} <span className="text-titulo font-semibold">{f.valor}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
            {carrosseis.slice(0, 5).map((c, i) => {
              const slides = c.slides as unknown as Slide[];
              return (
                <Link key={c.id} to={routes.EditorRoute.to} params={{ id: c.id }} className={`group block min-w-0 ${i === 4 ? "max-md:hidden" : ""}`}>
                  <span className="bg-superficie flex aspect-[4/5] items-center overflow-hidden rounded-lg">
                    <Tela slide={slides[0]} marca={marcaDe(c.brandId)} formato={c.format as Formato} indice={0} total={slides.length} imagens={imagens} largura={440} className={`${capaEmPe} transition-transform group-hover:scale-[1.03]`} />
                  </span>
                  <span className="text-titulo mt-2 block truncate text-sm font-semibold">{c.title}</span>
                  <span className="block truncate text-xs">{marcaDe(c.brandId).name}, {haQuanto(c.updatedAt)}</span>
                  {incompletas.includes(c) && <span className="text-alerta block text-xs font-semibold">{(c.geracao as unknown as Geracao).estado === "roteiro" ? "Roteiro para revisar" : "Geração incompleta"}</span>}
                  <span className={`etiqueta etiqueta-${c.status} mt-1.5`}>{NOMES_DE_STATUS[c.status]}</span>
                </Link>
              );
            })}
            {carrosseis.length < 5 && (
              <Link to={routes.CriarRoute.to} className="border-borda-campo text-titulo hover:border-primaria hover:text-selecao-texto flex aspect-[4/5] flex-col items-center justify-center gap-2 rounded-lg border border-dashed text-sm font-medium">
                <Plus size={22} strokeWidth={1.75} aria-hidden="true" />
                Novo carrossel
              </Link>
            )}
          </div>
        </section>
      )}

      <section aria-labelledby="destaques">
        <div className="mb-4 flex items-baseline justify-between gap-3">
          <h2 id="destaques" className="text-xl">Comece por um modelo</h2>
          <Link to={routes.ModelosRoute.to} className="text-selecao-texto text-sm font-medium">Ver todos</Link>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {destaques.map((d) => (
            <button key={d.nome} type="button" className="group min-w-0 text-left" onClick={() => navegar(routes.ModelosRoute.to, { state: { grupo: d.grupo } })}>
              <span className="bg-superficie block aspect-[4/5] overflow-hidden rounded-lg" aria-hidden="true">
                <Tela slide={d.slides[0]} marca={ativa ?? MARCA_DE_EXEMPLO} formato="retrato" indice={0} total={d.slides.length} imagens={imagens} largura={360} className={`${capaEmPe} transition-transform group-hover:scale-[1.03]`} />
              </span>
              <span className="text-titulo mt-2 block truncate text-sm font-semibold">{d.nome}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
