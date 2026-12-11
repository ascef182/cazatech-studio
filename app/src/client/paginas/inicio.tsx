import { Check } from "lucide-react";
import { listarCarrosseis, useQuery } from "wasp/client/operations";
import { Link, routes } from "wasp/client/router";
import { Erro, Esqueleto, Pagina, Vazio } from "../pecas";
import { useImagens } from "../imagens";
import { useMarcas } from "../marcas";
import { ondeSaoUsadas } from "../../studio/uso";
import { CartaoCarrossel } from "./carrosseis";

export function InicioPage() {
  const { marcas, ativa, marcaDe, ...marca } = useMarcas();
  const lista = useQuery(listarCarrosseis);
  const imagens = useImagens([...ondeSaoUsadas((lista.data ?? []).slice(0, 8), marcas).keys()]);
  if (marca.error || lista.error) return <Erro />;
  if (marca.isLoading || lista.isLoading) return <Esqueleto />;
  const carrosseis = lista.data ?? [];
  const contar = (status: string) => carrosseis.filter((c) => c.status === status).length;
  const passos = [
    { feito: !!ativa, texto: "Definir sua marca", rota: routes.MarcasRoute.to },
    { feito: carrosseis.length > 0, texto: "Escolher um modelo", rota: routes.CriarRoute.to },
    { feito: contar("pronto") + contar("postado") > 0, texto: "Marcar um carrossel como pronto", rota: routes.CarrosseisRoute.to },
  ];

  return (
    <Pagina titulo={<>Olá{ativa && <span className="text-texto font-normal">, {ativa.name}</span>}</>} resumo="Seu conteúdo em um só lugar.">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[["Carrosséis", carrosseis.length], ["Rascunhos", contar("rascunho")], ["Prontos para postar", contar("pronto")], ["Publicados", contar("postado")]].map(([rotulo, valor]) => (
          <div key={rotulo} className="cartao">
            <p className="text-sm">{rotulo}</p>
            <p className="text-titulo mt-1 text-3xl font-bold">{valor}</p>
          </div>
        ))}
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <section aria-labelledby="recentes">
          <h2 id="recentes" className="mb-3 text-base">Editados por último</h2>
          {carrosseis.length ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              {carrosseis.slice(0, 6).map((c) => <CartaoCarrossel key={c.id} carrossel={c} marca={marcaDe(c.brandId)} imagens={imagens} />)}
            </div>
          ) : (
            <Vazio titulo="Nenhum carrossel ainda" texto="Escolha um modelo do seu ramo e troque os textos.">
              <Link to={routes.CriarRoute.to} className="btn btn-primaria">Ver modelos</Link>
            </Vazio>
          )}
        </section>
        <section className="cartao" aria-labelledby="passos">
          <h2 id="passos" className="text-base">Primeiros passos</h2>
          <ul className="mt-3 space-y-1">
            {passos.map((p) => (
              <li key={p.texto}>
                <Link to={p.rota} className="hover:bg-superficie -mx-2 flex items-center gap-3 rounded-xl p-2 text-sm">
                  <span className={`flex size-6 flex-none items-center justify-center rounded-md ${p.feito ? "bg-primaria text-sobre-primaria" : "border-borda-campo border"}`}>
                    {p.feito && <Check size={14} aria-label="Feito" />}
                  </span>
                  <span className={p.feito ? "line-through" : "text-titulo font-medium"}>{p.texto}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Pagina>
  );
}
