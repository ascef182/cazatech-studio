import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { criarCarrossel, getMinhaMarca, useQuery } from "wasp/client/operations";
import { routes } from "wasp/client/router";
import { ESTILOS } from "../../studio/estilos";
import { NICHOS, slidesDoModelo, TIPOS, type Modelo } from "../../studio/modelos";
import { useImagens } from "../imagens";
import { Erro, Esqueleto, MARCA_DE_EXEMPLO, Pagina, Tela } from "../pecas";

export function CriarPage() {
  const marca = useQuery(getMinhaMarca);
  const navegar = useNavigate();
  const [grupo, setGrupo] = useState("impacto");
  const { imagens } = useImagens();
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState("");
  // Os de alto impacto são montados uma vez; os demais saem dos textos.
  const prontos = useMemo(() => new Map(ESTILOS.map((e) => [e.nome, e.montar()])), []);
  const slidesDe = (m: Modelo) => prontos.get(m.nome) ?? slidesDoModelo(m);
  if (marca.error) return <Erro />;
  if (marca.isLoading) return <Esqueleto />;
  const modelos = grupo === "impacto" ? ESTILOS : grupo === "tipos" ? TIPOS : NICHOS.find((n) => n.id === grupo)!.modelos;

  async function usar(modelo: Modelo) {
    if (!marca.data) return navegar(routes.MarcaRoute.to);
    setOcupado(true);
    setAviso("");
    try {
      const c = await criarCarrossel({ brandId: marca.data.id, title: modelo.nome, format: "retrato", status: "rascunho", date: null, caption: "", slides: slidesDe(modelo) });
      navegar(routes.EditorRoute.build({ params: { id: c.id } }));
    } catch {
      setAviso("Não foi possível criar. Tente de novo.");
      setOcupado(false);
    }
  }

  return (
    <Pagina
      titulo="Modelos"
      resumo={marca.data ? "Já com o nome e a cor da sua marca." : "Antes de usar um modelo, vamos pedir o nome e a cor da sua marca."}
      acoes={
        <div className="segmentado" role="group" aria-label="Grupo de modelos">
          {[{ id: "impacto", nome: "Alto impacto" }, { id: "tipos", nome: "Por tipo" }, ...NICHOS].map((n) => <button key={n.id} type="button" aria-pressed={n.id === grupo} onClick={() => setGrupo(n.id)}>{n.nome}</button>)}
        </div>
      }
    >
      {aviso && <p className="text-erro text-sm" role="alert">{aviso}</p>}
      <div className="grid gap-4 xl:grid-cols-2">
        {modelos.map((m) => {
          const slides = slidesDe(m);
          return (
            <article key={m.nome} className="cartao min-w-0">
              <div className="bg-superficie flex gap-3 overflow-x-auto rounded-xl p-3" tabIndex={0} role="region" aria-label={`Slides de ${m.nome}`}>
                {slides.map((s, i) => (
                  <Tela key={i} slide={s} marca={marca.data ?? MARCA_DE_EXEMPLO} formato="retrato" indice={i} total={slides.length} imagens={imagens} largura={300} className="shadow-suave w-36 flex-none rounded-md" />
                ))}
              </div>
              <div className="mt-4 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base">{m.nome}</h2>
                  <p className="text-xs">{m.descricao ? `${m.descricao} ` : ""}{slides.length} slides.</p>
                </div>
                <button type="button" className="btn btn-primaria flex-none" disabled={ocupado} onClick={() => usar(m)}>Usar modelo</button>
              </div>
            </article>
          );
        })}
      </div>
    </Pagina>
  );
}
