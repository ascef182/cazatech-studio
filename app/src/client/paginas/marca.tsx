import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { type Brand } from "wasp/entities";
import { atualizarMarca, criarMarca, salvarMarca } from "wasp/client/operations";
import { Navigate, useNavigate, useParams } from "react-router";
import { Link, routes } from "wasp/client/router";
import { slidesDoModelo } from "../../studio/modelos";
import { FONTES, NOMES_DE_FONTE } from "../../studio/opcoes";
import { enviarImagem, useImagens } from "../imagens";
import { escolherMarca, useMarcas } from "../marcas";
import { Erro, Esqueleto, Pagina, Tela } from "../pecas";

const CORES = ["#6C3CFF", "#DB2777", "#0F766E", "#C2410C", "#1D4ED8"];
const TONS = ["Acolhedor e direto", "Técnico e preciso", "Descontraído"];
const EXEMPLO = slidesDoModelo({ slides: [
  ["Sua chamada", "Assim ficam os seus carrosséis", "Nome, cor e fundo entram sozinhos."],
  ["Fim", "Chame para a ação", "No último slide.", "Falar com a gente"],
] });

// O endereço antigo continua valendo.
export const MarcaAntigaPage = () => <Navigate to={routes.MarcasRoute.to} replace />;

export function MarcaPage() {
  const { marcas, ativa, isLoading, error } = useMarcas();
  const { id } = useParams();
  const navegar = useNavigate();
  const [nova, setNova] = useState(false);
  const daRota = marcas.find((m) => m.id === id);
  // Abrir o endereço de uma marca faz dela a última usada.
  useEffect(() => {
    if (daRota) escolherMarca(daRota.id);
  }, [daRota?.id]);
  if (error) return <Erro />;
  if (isLoading) return <Esqueleto />;
  if (id && !daRota) return <Navigate to={routes.MarcasRoute.to} replace />;
  const atual = nova ? null : (daRota ?? ativa);
  const abrir = (marcaId: string) => {
    setNova(false);
    escolherMarca(marcaId);
    navegar(routes.MarcaDetalheRoute.build({ params: { id: marcaId } }));
  };
  return (
    <Formulario
      key={atual?.id ?? "nova"}
      marca={atual}
      primeira={!marcas.length}
      aoCriar={(criada) => {
        escolherMarca(criada);
        setNova(false);
        // A lista ainda pode não ter a marca nova: fica em /marcas, que mostra a última usada.
        navegar(routes.MarcasRoute.to);
      }}
      seletor={
        !!marcas.length && (
          <div className="segmentado max-w-full overflow-x-auto" role="group" aria-label="Marca">
            {marcas.map((m) => <button key={m.id} type="button" aria-pressed={!nova && m.id === atual?.id} onClick={() => abrir(m.id)}>{m.name}</button>)}
            {nova && <button type="button" aria-pressed>Nova marca</button>}
          </div>
        )
      }
      acao={!!marcas.length && !nova && <button type="button" className="btn btn-secundaria" onClick={() => setNova(true)}>Nova marca</button>}
    />
  );
}

function Formulario({ marca, primeira, seletor, acao, aoCriar }: { marca: Brand | null; primeira: boolean; seletor: ReactNode; acao: ReactNode; aoCriar: (id: string) => void }) {
  const [dados, setDados] = useState({
    name: marca?.name ?? "",
    handle: marca?.handle ?? "",
    area: marca?.area ?? "",
    tone: marca?.tone || TONS[0],
    color: marca?.color ?? CORES[0],
    theme: (marca?.theme ?? "claro") as "claro" | "escuro",
    font: (marca?.font ?? "moderna") as keyof typeof FONTES,
    logoId: marca?.logoId ?? null,
  });
  const imagens = useImagens([dados.logoId]);
  const [aviso, setAviso] = useState("");
  const mudar = (parte: Partial<typeof dados>) => {
    setDados({ ...dados, ...parte });
    setAviso("");
  };

  async function salvar(e: FormEvent) {
    e.preventDefault();
    try {
      if (marca) await atualizarMarca({ id: marca.id, ...dados });
      else aoCriar((await (primeira ? salvarMarca : criarMarca)(dados)).id);
      setAviso("Marca salva.");
    } catch {
      setAviso("Não foi possível salvar. Confira os campos.");
    }
  }
  const previa = { ...dados, name: dados.name || "Sua marca" };

  async function trocarLogo(arquivo?: File) {
    if (!arquivo) return;
    setAviso("Enviando o logo…");
    try {
      const { id: logoId } = await enviarImagem(arquivo, "logo");
      setDados((d) => ({ ...d, logoId }));
      setAviso("Logo enviado. Falta salvar a marca.");
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "Não foi possível enviar.");
    }
  }

  return (
    <Pagina titulo="Marcas" resumo="A última marca usada vem escolhida na criação. Cada carrossel continua com a sua." filtros={seletor} acoes={acao}>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <form onSubmit={salvar} className="cartao space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block"><span className="rotulo">Nome da marca</span><input className="campo" name="name" required maxLength={40} value={dados.name} onChange={(e) => mudar({ name: e.target.value })} /></label>
            <label className="block"><span className="rotulo">Site ou @</span><input className="campo" name="handle" maxLength={60} value={dados.handle} onChange={(e) => mudar({ handle: e.target.value })} /></label>
          </div>
          <label className="block"><span className="rotulo">O que a marca faz</span><textarea className="campo" name="area" rows={3} maxLength={200} value={dados.area} onChange={(e) => mudar({ area: e.target.value })} /></label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block"><span className="rotulo">Tom de voz</span>
              <select className="campo" value={dados.tone} onChange={(e) => mudar({ tone: e.target.value })}>{TONS.map((t) => <option key={t}>{t}</option>)}</select>
            </label>
            <label className="block"><span className="rotulo">Fundo dos slides</span>
              <select className="campo" value={dados.theme} onChange={(e) => mudar({ theme: e.target.value as "claro" | "escuro" })}><option value="claro">Claro</option><option value="escuro">Escuro</option></select>
            </label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block"><span className="rotulo">Fonte dos slides</span>
              <select className="campo" value={dados.font} onChange={(e) => mudar({ font: e.target.value as keyof typeof FONTES })}>
                {Object.entries(NOMES_DE_FONTE).map(([valor, nome]) => <option key={valor} value={valor}>{nome}</option>)}
              </select>
            </label>
            <div>
              <span className="rotulo">Logo (opcional)</span>
              <div className="flex flex-wrap items-center gap-2">
                <label className="btn btn-secundaria focus-within:outline-foco cursor-pointer focus-within:outline-2">
                  {dados.logoId ? "Trocar logo" : "Enviar logo"}
                  <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => { trocarLogo(e.target.files?.[0]); e.target.value = ""; }} />
                </label>
                {dados.logoId && <button type="button" className="btn btn-texto" onClick={() => mudar({ logoId: null })}>Tirar</button>}
              </div>
            </div>
          </div>
          <div role="group" aria-label="Cor de destaque">
            <span className="rotulo">Cor de destaque</span>
            <div className="flex flex-wrap items-center gap-3">
              {CORES.map((cor) => (
                <button key={cor} type="button" className={`amostra ${dados.color === cor ? "outline-titulo outline-2" : ""}`} style={{ background: cor }} aria-label={`Cor ${cor}`} aria-pressed={dados.color === cor} onClick={() => mudar({ color: cor })} />
              ))}
              <label className="flex items-center gap-2 text-sm">
                <input type="color" className="size-8 cursor-pointer" value={dados.color} onChange={(e) => mudar({ color: e.target.value })} />
                Outra cor
              </label>
            </div>
          </div>
          <div className="border-borda flex flex-wrap items-center gap-3 border-t pt-4">
            <button className="btn btn-primaria">Salvar marca</button>
            <p className="text-sm" role="status">{aviso}</p>
            {aviso === "Marca salva." && <Link to={routes.CriarRoute.to} className="btn btn-secundaria">Escolher um modelo</Link>}
          </div>
        </form>
        <aside className="cartao" aria-label="Prévia da marca">
          <h2 className="mb-3 text-sm">Prévia</h2>
          <div className="grid grid-cols-2 gap-3">
            {EXEMPLO.map((s, i) => <Tela key={i} slide={s} marca={previa} formato="retrato" indice={i} total={2} imagens={imagens} largura={400} className="border-borda w-full rounded-lg border" />)}
          </div>
        </aside>
      </div>
    </Pagina>
  );
}
