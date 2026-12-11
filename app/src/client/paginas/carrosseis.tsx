import { Copy, Trash2 } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router";
import { type Carousel } from "wasp/entities";
import { apagarCarrossel, criarCarrossel, listarCarrosseis, useQuery } from "wasp/client/operations";
import { Link, routes } from "wasp/client/router";
import { type DadosDaMarca, type Formato, type Imagens, type Slide } from "../../studio/opcoes";
import { useImagens } from "../imagens";
import { useMarcas } from "../marcas";
import { type Geracao } from "../../studio/ia/geracao";
import { ondeSaoUsadas } from "../../studio/uso";
import { Erro, Esqueleto, Pagina, Tela, Vazio } from "../pecas";
import { notificar } from "../ui";

export const NOMES_DE_STATUS: Record<string, string> = { rascunho: "Rascunho", pronto: "Pronto", postado: "Publicado" };

export function CartaoCarrossel({ carrossel: c, marca, imagens, comAcoes, detalhe }: { carrossel: Carousel; marca: DadosDaMarca; imagens: Imagens; comAcoes?: boolean; detalhe?: string }) {
  const [confirmar, setConfirmar] = useState(false);
  const [aviso, setAviso] = useState("");
  const slides = c.slides as unknown as Slide[];
  const geracao = (c.geracao as unknown as Geracao | null)?.estado;
  const incompleta = geracao && geracao !== "concluida" && geracao !== "cancelada";

  async function tentar(acao: () => Promise<unknown>, feito: string) {
    setAviso("");
    try {
      await acao();
      notificar(feito);
    } catch {
      setAviso("Não deu certo. Tente de novo.");
    }
  }
  const duplicar = () =>
    tentar(() =>
      criarCarrossel({
        brandId: c.brandId,
        title: `${c.title} (cópia)`.slice(0, 80),
        format: c.format as Formato,
        status: "rascunho",
        date: null,
        caption: c.caption,
        slides,
      }),
      "Cópia criada.",
    );

  return (
    <article className="cartao !p-3">
      <Link to={routes.EditorRoute.to} params={{ id: c.id }} className="bg-superficie flex aspect-[4/5] items-center justify-center overflow-hidden rounded-xl p-3" aria-label={`Abrir ${c.title}`}>
        <Tela slide={slides[0]} marca={marca} formato={c.format as Formato} indice={0} total={slides.length} imagens={imagens} className="shadow-suave max-h-full max-w-full rounded-md" />
      </Link>
      <h3 className="mt-3 truncate text-sm">{c.title}</h3>
      {detalhe && <p className="truncate text-xs">{detalhe}</p>}
      {incompleta && <p className="text-titulo mt-1 text-xs font-bold">Geração incompleta. Abra para continuar.</p>}
      <div className="mt-1.5 flex items-center justify-between gap-2">
        <span className={`etiqueta etiqueta-${c.status}`}>{NOMES_DE_STATUS[c.status]}</span>
        <span className="text-xs">{slides.length} slides</span>
      </div>
      {comAcoes && (
        <div className="border-borda mt-3 flex justify-end gap-1 border-t pt-2">
          {confirmar ? (
            <>
              <button type="button" className="btn btn-texto" onClick={() => setConfirmar(false)}>Manter</button>
              <button type="button" className="btn btn-perigo" onClick={() => tentar(() => apagarCarrossel({ id: c.id }), "Carrossel excluído.")}>Excluir de vez</button>
            </>
          ) : (
            <>
              <button type="button" className="btn btn-texto btn-icone" aria-label={`Duplicar ${c.title}`} onClick={duplicar}><Copy size={16} aria-hidden="true" /></button>
              <button type="button" className="btn btn-texto btn-icone" aria-label={`Excluir ${c.title}`} onClick={() => setConfirmar(true)}><Trash2 size={16} aria-hidden="true" /></button>
            </>
          )}
        </div>
      )}
      {aviso && <p className="text-erro mt-2 text-xs" role="alert">{aviso}</p>}
    </article>
  );
}

const FILTROS = [["", "Todos"], ["rascunho", "Rascunhos"], ["pronto", "Prontos"], ["postado", "Publicados"]];

export function CarrosseisPage() {
  const { marcas, marcaDe, ...marca } = useMarcas();
  const lista = useQuery(listarCarrosseis);
  // O filtro fica no endereço, para os números do Início abrirem a lista já filtrada.
  const [busca, setBusca] = useSearchParams();
  const filtro = busca.get("situacao") ?? "";
  const imagens = useImagens([...ondeSaoUsadas(lista.data ?? [], marcas).keys()]);
  if (lista.error || marca.error) return <Erro />;
  if (lista.isLoading || marca.isLoading) return <Esqueleto />;
  const visiveis = (lista.data ?? []).filter((c) => !filtro || c.status === filtro);

  return (
    <Pagina
      titulo="Meus carrosséis"
      resumo={`${lista.data?.length ?? 0} no total`}
      filtros={
        <div className="segmentado" role="group" aria-label="Filtrar por situação">
          {FILTROS.map(([valor, nome]) => (
            <button key={nome} type="button" aria-pressed={filtro === valor} onClick={() => setBusca(valor ? { situacao: valor } : {}, { replace: true })}>{nome}</button>
          ))}
        </div>
      }
    >
      {visiveis.length ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {visiveis.map((c) => <CartaoCarrossel key={c.id} carrossel={c} marca={marcaDe(c.brandId)} imagens={imagens} comAcoes />)}
        </div>
      ) : (
        <Vazio titulo={filtro ? "Nada nesta situação" : "Nenhum carrossel ainda"} texto={filtro ? "Troque o filtro para ver os outros." : "Comece por um modelo pronto."}>
          {!filtro && <Link to={routes.CriarRoute.to} className="btn btn-primaria">Ver modelos</Link>}
        </Vazio>
      )}
    </Pagina>
  );
}
