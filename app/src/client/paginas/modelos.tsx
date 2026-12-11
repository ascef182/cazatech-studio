import { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { criarCarrossel } from "wasp/client/operations";
import { routes } from "wasp/client/router";
import { comporSlides } from "../../studio/compor";
import { ESTILOS, type Estilo } from "../../studio/estilos";
import { NICHOS, slidesDoModelo, TIPOS, type Modelo } from "../../studio/modelos";
import { CriarComIa } from "../ia";
import { useImagens } from "../imagens";
import { SeletorDeMarca, useMarcas } from "../marcas";
import { Erro, Esqueleto, MARCA_DE_EXEMPLO, Pagina, Tela } from "../pecas";

export function CriarPage() {
  const { ativa, isLoading, error } = useMarcas();
  const navegar = useNavigate();
  // A mesma galeria serve às duas entradas; "Criar carrossel" traz também a IA.
  const { pathname, state } = useLocation();
  const criando = pathname === routes.CriarRoute.to;
  // O Início manda o assunto digitado ou o grupo do modelo em destaque.
  const chegada = state as { assunto?: string; grupo?: string; visual?: string } | null;
  const assunto = criando ? (chegada?.assunto ?? "") : "";
  const [grupo, setGrupo] = useState(chegada?.grupo ?? "criadores");
  const [paletas, setPaletas] = useState<Record<string, number>>({});
  const imagens = useImagens([ativa?.logoId]);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState("");
  // Os estilos são montados uma vez por paleta; os demais saem dos textos.
  const prontos = useMemo(() => new Map(ESTILOS.map((e) => [e.nome, (e.paletas.length ? e.paletas : [undefined]).map((p) => e.montar(p))])), []);
  const slidesDe = (m: Modelo) => prontos.get(m.nome)?.[paletas[m.nome] ?? 0] ?? slidesDoModelo(m);
  if (error) return <Erro />;
  if (isLoading) return <Esqueleto />;
  const modelos = ESTILOS.some((e) => e.grupo === grupo) ? ESTILOS.filter((e) => e.grupo === grupo) : grupo === "tipos" ? TIPOS : NICHOS.find((n) => n.id === grupo)!.modelos;

  const grupos = (
    <div className="segmentado max-w-full overflow-x-auto" role="group" aria-label="Grupo de modelos">
          {[{ id: "criadores", nome: "Criadores" }, { id: "nichos", nome: "Clínica e imóveis" }, { id: "estilo", nome: "Estilos" }, { id: "impacto", nome: "Alto impacto" }, { id: "tipos", nome: "Por tipo" }, ...NICHOS].map((n) => <button key={n.id} type="button" aria-pressed={n.id === grupo} onClick={() => setGrupo(n.id)}>{n.nome}</button>)}
        </div>
  );

  async function usar(modelo: Modelo) {
    if (!ativa) return navegar(routes.MarcasRoute.to);
    setOcupado(true);
    setAviso("");
    try {
      // O assunto digitado vira o título da capa.
      const slides = slidesDe(modelo).map((s, i) => (i === 0 && assunto ? { ...s, titulo: assunto.slice(0, 140) } : s));
      const c = await criarCarrossel({ brandId: ativa.id, title: assunto.slice(0, 80) || modelo.nome, format: "retrato", status: "rascunho", date: null, caption: "", slides: await comporSlides(slides, "retrato", ativa) });
      navegar(routes.EditorRoute.build({ params: { id: c.id } }));
    } catch {
      setAviso("Não foi possível criar. Tente de novo.");
      setOcupado(false);
    }
  }

  return (
    <Pagina
      titulo={criando ? "Criar carrossel" : "Modelos"}
      resumo={ativa ? `Já com o nome e a cor da marca ${ativa.name}.` : "Antes de usar um modelo, vamos pedir o nome e a cor da sua marca."}
      acoes={<SeletorDeMarca />}
      filtros={criando ? undefined : grupos}
    >
      {aviso && <p className="text-erro text-sm" role="alert">{aviso}</p>}
      {criando && <CriarComIa brandId={ativa?.id} temaInicial={assunto} visualInicial={chegada?.visual} />}
      {assunto && <p className="text-titulo text-sm" role="status">Ao usar um modelo, a capa recebe o título “{assunto.slice(0, 140)}”.</p>}
      {criando && grupos}
      <div className="grid gap-4 xl:grid-cols-2">
        {modelos.map((m) => {
          const slides = slidesDe(m);
          return (
            <article key={m.nome} className="cartao min-w-0">
              <div className="bg-superficie flex gap-3 overflow-x-auto rounded-xl p-3" tabIndex={0} role="region" aria-label={`Slides de ${m.nome}`}>
                {slides.map((s, i) => (
                  <Tela key={i} slide={s} marca={ativa ?? MARCA_DE_EXEMPLO} formato="retrato" indice={i} total={slides.length} imagens={imagens} largura={300} className="shadow-suave w-36 flex-none rounded-md" />
                ))}
              </div>
              <div className="mt-4 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base">{m.nome}</h2>
                  <p className="text-xs">{m.descricao ? `${m.descricao} ` : ""}{slides.length} slides.</p>
                </div>
                <div className="flex flex-none items-center gap-2">
                  {(m as Partial<Estilo>).paletas?.map((paleta, i) => (
                    <button key={paleta.nome} type="button" aria-label={`Paleta ${paleta.nome}`} title={paleta.nome} aria-pressed={(paletas[m.nome] ?? 0) === i} onClick={() => setPaletas((x) => ({ ...x, [m.nome]: i }))} className={`size-7 overflow-hidden rounded-full border-2 ${(paletas[m.nome] ?? 0) === i ? "border-controle" : "border-borda"}`} style={{ background: `linear-gradient(135deg, ${paleta.claro} 50%, ${paleta.escuro} 50%)` }} />
                  ))}
                  <button type="button" className="btn btn-primaria" disabled={ocupado} onClick={() => usar(m)}>Usar modelo</button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </Pagina>
  );
}
