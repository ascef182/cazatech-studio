import { useState } from "react";
import { useNavigate } from "react-router";
import { criarCarrossel, getMinhaMarca, useQuery } from "wasp/client/operations";
import { routes } from "wasp/client/router";
import { NICHOS, slidesDoModelo } from "../../studio/modelos";
import { Erro, MARCA_DE_EXEMPLO, Pagina, Tela } from "../pecas";

export function CriarPage() {
  const marca = useQuery(getMinhaMarca);
  const navegar = useNavigate();
  const [nicho, setNicho] = useState(NICHOS[0].id);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState("");
  if (marca.error) return <Erro />;
  if (marca.isLoading) return null;
  const escolhido = NICHOS.find((n) => n.id === nicho)!;

  async function usar(nome: string, slides: string[][]) {
    if (!marca.data) return navegar(routes.MarcaRoute.to);
    setOcupado(true);
    setAviso("");
    try {
      const c = await criarCarrossel({ brandId: marca.data.id, title: nome, format: "retrato", status: "rascunho", date: null, slides: slidesDoModelo(slides) });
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
        <div className="segmentado" role="group" aria-label="Ramo">
          {NICHOS.map((n) => <button key={n.id} type="button" aria-pressed={n.id === nicho} onClick={() => setNicho(n.id)}>{n.nome}</button>)}
        </div>
      }
    >
      {aviso && <p className="text-erro text-sm" role="alert">{aviso}</p>}
      <div className="grid gap-4 xl:grid-cols-2">
        {escolhido.modelos.map((m) => {
          const slides = slidesDoModelo(m.slides);
          return (
            <article key={m.nome} className="cartao">
              <div className="bg-superficie flex gap-3 overflow-x-auto rounded-xl p-3" tabIndex={0} role="region" aria-label={`Slides de ${m.nome}`}>
                {slides.map((s, i) => (
                  <Tela key={i} slide={s} marca={marca.data ?? MARCA_DE_EXEMPLO} formato="retrato" indice={i} total={slides.length} largura={300} className="shadow-suave w-36 flex-none rounded-md" />
                ))}
              </div>
              <div className="mt-4 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base">{m.nome}</h2>
                  <p className="text-xs">{slides.length} slides</p>
                </div>
                <button type="button" className="btn btn-primaria" disabled={ocupado} onClick={() => usar(m.nome, m.slides)}>Usar modelo</button>
              </div>
            </article>
          );
        })}
      </div>
    </Pagina>
  );
}
