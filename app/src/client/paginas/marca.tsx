import { useState, type FormEvent } from "react";
import { type Brand } from "wasp/entities";
import { getMinhaMarca, salvarMarca, useQuery } from "wasp/client/operations";
import { Link, routes } from "wasp/client/router";
import { slidesDoModelo } from "../../studio/modelos";
import { Erro, Pagina, Tela } from "../pecas";

const CORES = ["#DB2777", "#6C3CFF", "#0F766E", "#C2410C", "#1D4ED8"];
const TONS = ["Acolhedor e direto", "Técnico e preciso", "Descontraído"];
const EXEMPLO = slidesDoModelo([
  ["Sua chamada", "Assim ficam os seus carrosséis", "Nome, cor e fundo entram sozinhos."],
  ["Fim", "Chame para a ação", "No último slide.", "Falar com a gente"],
]);

export function MarcaPage() {
  const { data, isLoading, error } = useQuery(getMinhaMarca);
  if (error) return <Erro />;
  if (isLoading) return null;
  return <Formulario marca={data ?? null} />;
}

function Formulario({ marca }: { marca: Brand | null }) {
  const [dados, setDados] = useState({
    name: marca?.name ?? "",
    handle: marca?.handle ?? "",
    area: marca?.area ?? "",
    tone: marca?.tone || TONS[0],
    color: marca?.color ?? CORES[0],
    theme: (marca?.theme ?? "claro") as "claro" | "escuro",
  });
  const [aviso, setAviso] = useState("");
  const mudar = (parte: Partial<typeof dados>) => {
    setDados({ ...dados, ...parte });
    setAviso("");
  };

  async function salvar(e: FormEvent) {
    e.preventDefault();
    try {
      await salvarMarca(dados);
      setAviso("Marca salva.");
    } catch {
      setAviso("Não foi possível salvar. Confira os campos.");
    }
  }
  const previa = { ...dados, name: dados.name || "Sua marca" };

  return (
    <Pagina titulo="Minha marca" resumo="Vale para todos os seus carrosséis.">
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
            {EXEMPLO.map((s, i) => <Tela key={i} slide={s} marca={previa} formato="retrato" indice={i} total={2} largura={400} className="border-borda w-full rounded-lg border" />)}
          </div>
        </aside>
      </div>
    </Pagina>
  );
}
