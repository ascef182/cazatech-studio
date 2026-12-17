import { CalendarDays, Copy, Download, Ellipsis, FolderOpen, Pencil, Plus, Search, Tag, Trash2 } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { type Carousel } from "wasp/entities";
import { apagarCarrossel, criarCarrossel, editarFicha, listarCarrosseis, moverCarrossel, useQuery } from "wasp/client/operations";
import { Link, routes } from "wasp/client/router";
import { baixarPdf, baixarZip } from "../../studio/exportar";
import { type Geracao } from "../../studio/ia/geracao";
import { type DadosDaMarca, type Formato, type Imagens, type Slide } from "../../studio/opcoes";
import { ondeSaoUsadas } from "../../studio/uso";
import { useImagens } from "../imagens";
import { useMarcas } from "../marcas";
import { Erro, Esqueleto, Pagina, Tela, Vazio } from "../pecas";
import { Janela, Menu, MenuDeContexto, notificar, type ItemDeMenu } from "../ui";

export const NOMES_DE_STATUS: Record<string, string> = { rascunho: "Rascunho", pronto: "Pronto", postado: "Publicado" };

// As datas planejadas são só o dia, guardado em UTC.
const diaDe = (data: Date | null) => (data ? new Date(data).toISOString().slice(0, 10) : "");
const emDiaEMes = (dia: string) => `${dia.slice(8)}/${dia.slice(5, 7)}`;
const semAcento = (texto: string) => texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

function Cartao({ carrossel: c, marca, imagens }: { carrossel: Carousel; marca: DadosDaMarca; imagens: Imagens }) {
  const navegar = useNavigate();
  const [renomeando, setRenomeando] = useState(false);
  const [janela, setJanela] = useState<"data" | "excluir" | null>(null);
  const [dia, setDia] = useState("");
  const campo = useRef(false);
  const slides = c.slides as unknown as Slide[];
  const formato = c.format as Formato;
  const geracao = (c.geracao as unknown as Geracao | null)?.estado;
  const incompleta = geracao && geracao !== "concluida" && geracao !== "cancelada";
  const abrir = () => navegar(routes.EditorRoute.build({ params: { id: c.id } }));

  async function tentar(acao: () => Promise<unknown>, feito: string) {
    try {
      await acao();
      notificar(feito);
    } catch {
      notificar(`Não deu certo com “${c.title}”. Tente de novo.`);
    }
  }
  const duplicar = () =>
    tentar(() => criarCarrossel({ brandId: c.brandId, title: `${c.title} (cópia)`.slice(0, 80), format: formato, status: "rascunho", date: null, caption: c.caption, slides }), "Cópia criada.");
  function baixar() {
    const faltam = [...ondeSaoUsadas([c], [marca as DadosDaMarca]).keys()].filter((id) => !id.startsWith("exemplo:") && !imagens.has(id));
    if (faltam.length) return notificar("As imagens ainda estão carregando. Tente em instantes.");
    notificar("Gerando o arquivo…");
    const pedido = { slides, marca, formato, nome: c.title, imagens };
    return tentar(() => (formato === "linkedin" ? baixarPdf : baixarZip)(pedido), "Arquivo baixado.");
  }
  function renomear(titulo: string) {
    setRenomeando(false);
    campo.current = false;
    if (titulo.trim() && titulo.trim() !== c.title) tentar(() => editarFicha({ id: c.id, title: titulo.trim() }), "Nome alterado.");
  }

  const itens: ItemDeMenu[] = [
    { nome: "Abrir", Icone: FolderOpen, aoEscolher: abrir },
    { nome: "Renomear", Icone: Pencil, aoEscolher: () => void (campo.current = true) },
    { nome: "Duplicar", Icone: Copy, aoEscolher: duplicar },
    ...(["rascunho", "pronto", "postado"] as const)
      .filter((s) => s !== c.status)
      .map((s) => ({ nome: `Marcar como ${NOMES_DE_STATUS[s].toLowerCase()}`, Icone: Tag, aoEscolher: () => void tentar(() => editarFicha({ id: c.id, status: s }), `Marcado como ${NOMES_DE_STATUS[s].toLowerCase()}.`) })),
    {
      nome: "Planejar data",
      Icone: CalendarDays,
      aoEscolher: () => {
        setDia(diaDe(c.date));
        setJanela("data");
      },
    },
    { nome: "Baixar", Icone: Download, aoEscolher: () => void baixar() },
    { nome: "Excluir", Icone: Trash2, aoEscolher: () => setJanela("excluir") },
  ];
  // O campo só aparece depois que o menu fecha: antes disso o menu ainda segura o foco.
  const aoFechar = (e: Event) => {
    if (!campo.current) return;
    e.preventDefault();
    setRenomeando(true);
  };

  function salvarData(e: FormEvent) {
    e.preventDefault();
    setJanela(null);
    tentar(() => moverCarrossel({ id: c.id, date: dia || null }), dia ? `Planejado para ${emDiaEMes(dia)}.` : "Data retirada.");
  }

  return (
    <MenuDeContexto itens={itens} aoFechar={aoFechar}>
      <article className="group min-w-0" data-carrossel={c.title}>
        <Link to={routes.EditorRoute.to} params={{ id: c.id }} className="bg-superficie relative flex aspect-[4/5] items-center overflow-hidden rounded-lg" aria-label={`Abrir ${c.title}`}>
          <Tela slide={slides[0]} marca={marca} formato={formato} indice={0} total={slides.length} imagens={imagens} largura={440} className="h-auto max-h-full w-full object-contain transition-transform group-hover:scale-[1.03]" />
          {incompleta && <span className="etiqueta etiqueta-rascunho absolute top-2 left-2 shadow-md">{geracao === "roteiro" ? "Roteiro para revisar" : "Geração incompleta"}</span>}
        </Link>
        <div className="mt-2 flex items-center gap-1">
          {renomeando ? (
            <input
              className="campo !py-1 min-w-0 flex-1"
              aria-label="Novo nome"
              autoFocus
              maxLength={80}
              defaultValue={c.title}
              onFocus={(e) => e.currentTarget.select()}
              onBlur={(e) => campo.current && renomear(e.currentTarget.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") renomear(e.currentTarget.value);
                if (e.key === "Escape") renomear("");
              }}
            />
          ) : (
            <h2 className="min-w-0 flex-1 truncate text-sm">{c.title}</h2>
          )}
          <Menu itens={itens} aoFechar={aoFechar}>
            <button type="button" className="btn btn-texto btn-icone flex-none" aria-label={`Opções de ${c.title}`}><Ellipsis size={18} aria-hidden="true" /></button>
          </Menu>
        </div>
        <p className="line-clamp-2 text-xs">
          {marca.name}, {slides.length} slides{c.date ? `, ${emDiaEMes(diaDe(c.date))}` : ""}
        </p>
        <span className={`etiqueta etiqueta-${c.status} mt-1.5`}>{NOMES_DE_STATUS[c.status]}</span>

        <Janela aberta={janela === "data"} aoMudar={(v) => !v && setJanela(null)} titulo="Planejar data" descricao={`Quando “${c.title}” deve ser publicado. Isso não publica nada.`}>
          <form onSubmit={salvarData} className="mt-4 space-y-3">
            <input type="date" className="campo" aria-label="Data planejada" value={dia} onChange={(e) => setDia(e.target.value)} />
            <button className="btn btn-primaria w-full">{dia ? "Salvar data" : "Deixar sem data"}</button>
          </form>
        </Janela>
        <Janela aberta={janela === "excluir"} aoMudar={(v) => !v && setJanela(null)} titulo="Excluir carrossel" descricao={`“${c.title}” será excluído de vez. Não dá para desfazer.`}>
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" className="btn btn-secundaria" onClick={() => setJanela(null)}>Manter</button>
            <button type="button" className="btn btn-perigo" onClick={() => { setJanela(null); tentar(() => apagarCarrossel({ id: c.id }), "Carrossel excluído."); }}>Excluir de vez</button>
          </div>
        </Janela>
      </article>
    </MenuDeContexto>
  );
}

const SITUACOES = [["", "Todos"], ["rascunho", "Rascunhos"], ["pronto", "Prontos"], ["postado", "Publicados"]];
const ORDENS: Record<string, { nome: string; comparar: (a: Carousel, b: Carousel) => number }> = {
  editados: { nome: "Editados por último", comparar: (a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt) },
  criados: { nome: "Criados por último", comparar: (a, b) => +new Date(b.createdAt) - +new Date(a.createdAt) },
  nome: { nome: "Nome", comparar: (a, b) => a.title.localeCompare(b.title, "pt-BR") },
  // Sem data vai para o fim.
  data: { nome: "Data planejada", comparar: (a, b) => (diaDe(a.date) || "9999").localeCompare(diaDe(b.date) || "9999") },
};

export function CarrosseisPage() {
  const { marcas, marcaDe, ...marca } = useMarcas();
  const lista = useQuery(listarCarrosseis);
  // Os filtros ficam no endereço: voltar do editor mantém a lista como estava.
  const [busca, setBusca] = useSearchParams();
  const filtro = busca.get("situacao") ?? "";
  const termo = busca.get("q") ?? "";
  const daMarca = busca.get("marca") ?? "";
  const ordem = ORDENS[busca.get("ordem") ?? ""] ? busca.get("ordem")! : "editados";
  const mudar = (campo: string, valor: string) =>
    setBusca(
      (atual) => {
        const novo = new URLSearchParams(atual);
        if (valor) novo.set(campo, valor);
        else novo.delete(campo);
        return novo;
      },
      { replace: true },
    );
  const imagens = useImagens([...ondeSaoUsadas(lista.data ?? [], marcas).keys()]);
  if (lista.error || marca.error) return <Erro />;
  if (lista.isLoading || marca.isLoading) return <Esqueleto />;
  const todos = lista.data ?? [];
  const visiveis = todos
    .filter((c) => (!filtro || c.status === filtro) && (!daMarca || c.brandId === daMarca) && (!termo || semAcento(c.title).includes(semAcento(termo))))
    .sort(ORDENS[ordem].comparar);

  return (
    <Pagina
      titulo="Carrosséis"
      resumo={`${todos.length} no total`}
      acoes={<Link to={routes.CriarRoute.to} className="btn btn-primaria"><Plus size={16} aria-hidden="true" />Criar carrossel</Link>}
      filtros={
        !!todos.length && (
          <>
            <label className="relative w-full sm:w-56">
              <Search size={16} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2" />
              <input type="search" className="campo !pl-9" aria-label="Buscar pelo nome" placeholder="Buscar" value={termo} onChange={(e) => mudar("q", e.target.value)} />
            </label>
            {marcas.length > 1 && (
              <select className="campo !w-auto" aria-label="Mostrar a marca" value={daMarca} onChange={(e) => mudar("marca", e.target.value)}>
                <option value="">Todas as marcas</option>
                {marcas.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            )}
            <div className="segmentado" role="group" aria-label="Filtrar por situação">
              {SITUACOES.map(([valor, nome]) => <button key={nome} type="button" aria-pressed={filtro === valor} onClick={() => mudar("situacao", valor)}>{nome}</button>)}
            </div>
            <select className="campo !w-auto sm:ml-auto" aria-label="Ordenar" value={ordem} onChange={(e) => mudar("ordem", e.target.value === "editados" ? "" : e.target.value)}>
              {Object.entries(ORDENS).map(([valor, o]) => <option key={valor} value={valor}>{o.nome}</option>)}
            </select>
          </>
        )
      }
    >
      {visiveis.length ? (
        <div className="grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {visiveis.map((c) => <Cartao key={c.id} carrossel={c} marca={marcaDe(c.brandId)} imagens={imagens} />)}
        </div>
      ) : todos.length ? (
        <Vazio titulo="Nada encontrado" texto="Nenhum carrossel combina com estes filtros.">
          <button type="button" className="btn btn-secundaria" onClick={() => setBusca({}, { replace: true })}>Limpar filtros</button>
        </Vazio>
      ) : (
        <Vazio titulo="Nenhum carrossel ainda" texto="Comece por um modelo pronto ou escreva o assunto.">
          <Link to={routes.CriarRoute.to} className="btn btn-primaria">Criar carrossel</Link>
        </Vazio>
      )}
    </Pagina>
  );
}
