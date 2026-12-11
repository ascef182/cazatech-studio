import { ArrowRight } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { getIa, listarCarrosseis, listarImagens, useQuery } from "wasp/client/operations";
import { Link, routes } from "wasp/client/router";
import { ESTILOS } from "../../studio/estilos";
import { type Geracao } from "../../studio/ia/geracao";
import { MAXIMO_DE_BYTES_NA_CONTA } from "../../studio/opcoes";
import { ondeSaoUsadas } from "../../studio/uso";
import { useImagens } from "../imagens";
import { SeletorDeMarca, useMarcas } from "../marcas";
import { Aviso, Erro, Esqueleto, MARCA_DE_EXEMPLO, Tela } from "../pecas";
import { CartaoCarrossel } from "./carrosseis";

const DESTAQUES = ["Manchete", "Clínica", "Editorial", "Imobiliária"];

const tempo = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" });
function haQuanto(data: Date) {
  const minutos = Math.round((new Date(data).getTime() - Date.now()) / 60_000);
  if (minutos > -1) return "agora";
  if (minutos > -60) return tempo.format(minutos, "minute");
  if (minutos > -24 * 60) return tempo.format(Math.round(minutos / 60), "hour");
  return tempo.format(Math.round(minutos / (24 * 60)), "day");
}

const saudacao = () => {
  const hora = new Date().getHours();
  return hora < 12 ? "Bom dia." : hora < 18 ? "Boa tarde." : "Boa noite.";
};

// O assunto segue para "Criar carrossel"; nada é enviado à IA antes de a pessoa confirmar lá.
function CaixaDeCriacao() {
  const ia = useQuery(getIa);
  const navegar = useNavigate();
  const [assunto, setAssunto] = useState("");
  const comIa = !!ia.data;
  function comecar(e: FormEvent) {
    e.preventDefault();
    navegar(routes.CriarRoute.to, { state: { assunto: assunto.trim() } });
  }
  return (
    <>
      <form onSubmit={comecar} className="cartao space-y-3" aria-label="Começar um carrossel">
        <textarea className="text-titulo placeholder:text-texto w-full resize-none bg-transparent text-base" rows={2} maxLength={comIa ? 600 : 140} aria-label="Assunto do carrossel" placeholder="Ex.: 5 erros de quem está começando a gravar vídeos" value={assunto} onChange={(e) => setAssunto(e.target.value)} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SeletorDeMarca />
          <button className="btn btn-primaria ml-auto" disabled={ia.isLoading}>
            {comIa ? "Começar" : "Escolher modelo"}
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      </form>
      {/* Sem IA o botão da caixa já leva aos modelos: o atalho seria repetido. */}
      {comIa && <Link to={routes.ModelosRoute.to} className="text-selecao-texto inline-block text-sm font-medium underline-offset-4 hover:underline">Usar um modelo</Link>}
    </>
  );
}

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
  const numeros = [
    { valor: carrosseis.length, nome: carrosseis.length === 1 ? "carrossel" : "carrosséis", situacao: "" },
    { valor: contar("rascunho"), nome: contar("rascunho") === 1 ? "rascunho" : "rascunhos", situacao: "rascunho" },
    { valor: contar("pronto"), nome: contar("pronto") === 1 ? "pronto" : "prontos", situacao: "pronto" },
    { valor: contar("postado"), nome: contar("postado") === 1 ? "publicado" : "publicados", situacao: "postado" },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <div className="mx-auto w-full max-w-3xl space-y-3 pt-2 md:pt-6">
        <p className="text-sm">{saudacao()}</p>
        <h1 className="text-3xl leading-tight md:text-4xl">{ativa ? "O que vamos criar hoje?" : "Primeiro, a sua marca"}</h1>
        {ativa ? (
          <CaixaDeCriacao />
        ) : (
          <div className="cartao flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm">O nome e a cor da marca entram sozinhos em cada carrossel.</p>
            <Link to={routes.MarcasRoute.to} className="btn btn-primaria">Definir minha marca</Link>
          </div>
        )}
      </div>

      {!!incompletas.length && (
        <Aviso tipo="alerta" acao={<Link to={routes.EditorRoute.to} params={{ id: incompletas[0].id }} className="btn btn-secundaria">Continuar</Link>}>
          {incompletas.length === 1 ? "1 geração incompleta" : `${incompletas.length} gerações incompletas`}: {incompletas[0].title}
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

      {!!carrosseis.length && (
        <>
          <ul className="cartao grid grid-cols-2 gap-2 !p-2 md:grid-cols-4" aria-label="Resumo">
            {numeros.map((n) => (
              <li key={n.situacao}>
                <Link to={routes.CarrosseisRoute.to} search={n.situacao ? { situacao: n.situacao } : {}} className="hover:bg-superficie flex items-baseline gap-2 rounded-lg px-3 py-2">
                  <span className="text-titulo text-2xl font-semibold">{n.valor}</span>
                  <span className="text-sm">{n.nome}</span>
                </Link>
              </li>
            ))}
          </ul>
          <section aria-labelledby="recentes">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 id="recentes" className="text-base">Continue trabalhando</h2>
              <Link to={routes.CarrosseisRoute.to} className="text-selecao-texto text-sm font-medium">Ver todos</Link>
            </div>
            <div className="flex gap-4 overflow-x-auto pb-1 md:grid md:grid-cols-4 2xl:grid-cols-6">
              {carrosseis.slice(0, 6).map((c, i) => (
                <div key={c.id} className={`w-44 flex-none md:w-auto md:min-w-0 ${i >= 4 ? "md:max-2xl:hidden" : ""}`}>
                  <CartaoCarrossel carrossel={c} marca={marcaDe(c.brandId)} imagens={imagens} detalhe={`${marcaDe(c.brandId).name} · ${haQuanto(c.updatedAt)}`} />
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      <section aria-labelledby="destaques">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 id="destaques" className="text-base">Modelos em destaque</h2>
          <Link to={routes.ModelosRoute.to} className="text-selecao-texto text-sm font-medium">Ver modelos</Link>
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {destaques.map((d) => (
            <button key={d.nome} type="button" className="cartao group min-w-0 !p-3 text-left" onClick={() => navegar(routes.ModelosRoute.to, { state: { grupo: d.grupo } })}>
              {/* Três capas abertas em leque, a primeira na frente. */}
              <span className="bg-superficie relative block aspect-[5/4] overflow-hidden rounded-lg" aria-hidden="true">
                {[2, 1, 0].map((i) => d.slides[i] && (
                  <Tela key={i} slide={d.slides[i]} marca={ativa ?? MARCA_DE_EXEMPLO} formato="retrato" indice={i} total={d.slides.length} imagens={imagens} largura={240} className={`shadow-suave absolute top-[10%] w-[44%] rounded-md transition-transform ${["left-[28%] z-20 group-hover:-translate-y-1", "left-[48%] z-10 rotate-6", "left-[8%] -rotate-6"][i]}`} />
                ))}
              </span>
              <span className="text-titulo mt-2 block truncate text-sm font-semibold">{d.nome}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
