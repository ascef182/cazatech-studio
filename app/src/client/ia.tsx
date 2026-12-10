// A parte da IA no navegador. Opcional: sem chave guardada, o app funciona igual.
import { Sparkles } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { api, handleApiError } from "wasp/client/api";
import { apagarChaveIa, criarCarrossel, getIa, salvarChaveIa, useQuery } from "wasp/client/operations";
import { Link, routes } from "wasp/client/router";
import { aplicarEstilo, ESTILOS, type Estilo } from "../studio/estilos";
import { type CarrosselDaIA } from "../studio/ia/carrossel";
import { PROVEDORES, SOBRE_O_PROVEDOR, type Provedor } from "../studio/ia/opcoes";
import { PROMPTS } from "../studio/ia/prompts";
import { type Formato, type Slide } from "../studio/opcoes";
import { enviarImagem } from "./imagens";
import { removerFundo } from "./recorte";
import { Chave } from "./ui";

const motivo = (x: unknown) =>
  x instanceof Error && x.name === "TimeoutError" ? "A IA demorou demais para responder. Tente de novo." : x instanceof Error ? x.message : "Algo deu errado. Tente de novo.";

// As ações do Wasp desistem em 10 segundos; gerar com IA demora mais, então estas duas
// são chamadas direto, com prazo um pouco maior que o do servidor.
async function gerar<T>(acao: "gerar-carrossel-ia" | "gerar-imagem-ia", dados: object, segundos: number): Promise<T> {
  try {
    const resposta = await api.post(`operations/${acao}`, { json: { json: dados }, timeout: segundos * 1000, retry: 0 }).json<{ json: T }>();
    return resposta.json;
  } catch (x) {
    throw x instanceof Error && x.name === "TimeoutError" ? x : handleApiError(x);
  }
}

/** Pede uma imagem ao servidor e devolve como arquivo, igual a uma foto enviada. */
async function fotoDaIa(descricao: string, formato: Formato, recorte: boolean): Promise<File> {
  const { dataUrl } = await gerar<{ dataUrl: string }>("gerar-imagem-ia", { descricao, formato, recorte }, 200);
  const [cabecalho, base64] = dataUrl.split(",");
  const tipo = cabecalho.slice("data:".length, -";base64".length);
  return new File([Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))], "ia", { type: tipo });
}

// Os textos vêm da IA; o desenho vem do estilo escolhido.
function vestir(textos: { chamada: string; titulo: string; sub: string; cta: string }[], estilo: Estilo): Slide[] {
  const slides = textos.map(({ chamada, titulo, sub, cta }): Slide => ({ chamada, titulo, sub, cta, fundo: "liso", layout: "base" }));
  // Peças com frases de exemplo (notificação, balão, bilhete) não combinam com outro assunto.
  return aplicarEstilo(slides, estilo).map((s) => ({ ...s, camadas: s.camadas?.filter((c) => c.tipo !== "peca" || c.peca === "barra" || c.peca === "arraste" || c.peca === "codigo") }));
}

export function CriarComIa({ brandId }: { brandId?: string }) {
  const chave = useQuery(getIa);
  const navegar = useNavigate();
  const [tema, setTema] = useState("");
  const [nomeDoEstilo, setNomeDoEstilo] = useState(ESTILOS[0].nome);
  const [comFotos, setComFotos] = useState(false);
  const [andamento, setAndamento] = useState("");
  const [aviso, setAviso] = useState("");
  const [pronto, setPronto] = useState("");
  const [nicho, setNicho] = useState(PROMPTS[0].nicho);
  const campo = useRef<HTMLTextAreaElement>(null);

  // Preenche o pedido, escolhe o visual e já seleciona a primeira lacuna para completar.
  function usarPrompt({ tema, visual }: { tema: string; visual: string }) {
    setTema(tema);
    setNomeDoEstilo(visual);
    setAviso("");
    setTimeout(() => {
      const lacuna = /\[[^\]]*\]/.exec(tema);
      campo.current?.focus();
      if (lacuna) campo.current?.setSelectionRange(lacuna.index, lacuna.index + lacuna[0].length);
    });
  }

  if (chave.isLoading) return null;
  if (!chave.data) {
    return (
      <p className="cartao text-sm">
        Quer escrever e ilustrar com inteligência artificial, usando a sua própria chave? <Link to={routes.ContaRoute.to} className="text-titulo font-bold underline">Ligar a IA</Link>. É opcional.
      </p>
    );
  }

  async function criar(evento: FormEvent) {
    evento.preventDefault();
    if (!brandId) return navegar(routes.MarcaRoute.to);
    setAviso("");
    setPronto("");
    const falta = /\[[^\]]*\]/.exec(tema);
    if (falta) {
      campo.current?.focus();
      campo.current?.setSelectionRange(falta.index, falta.index + falta[0].length);
      return setAviso(`Complete o trecho ${falta[0]} antes de criar.`);
    }
    try {
      const estilo = ESTILOS.find((e) => e.nome === nomeDoEstilo)!;
      setAndamento("Escrevendo (até 2 minutos)…");
      const resposta = await gerar<CarrosselDaIA>("gerar-carrossel-ia", { tema, quantos: Math.min(10, estilo.montar().length) }, 130);
      const slides = vestir(resposta.slides, estilo);
      let falha = "";
      if (comFotos) {
        const comMoldura = slides.flatMap((s, i) => (s.camadas?.some((c) => c.tipo === "foto") ? [i] : []));
        for (const [n, i] of comMoldura.entries()) {
          setAndamento(`Criando a foto ${n + 1} de ${comMoldura.length}…`);
          const moldura = slides[i].camadas!.find((c) => c.tipo === "foto")!;
          if (moldura.tipo !== "foto") continue;
          try {
            let arquivo = await fotoDaIa(resposta.slides[i].foto || resposta.slides[i].titulo, "retrato", !!moldura.recorte);
            let recorte = !!moldura.recorte;
            if (recorte) arquivo = await removerFundo(arquivo).catch(() => ((recorte = false), arquivo));
            Object.assign(moldura, { imagem: (await enviarImagem(arquivo, "foto")).id, recorte, zoom: undefined, foco: undefined });
          } catch (x) {
            // Quase sempre é falta de acesso a imagens: não insiste, para não gastar à toa.
            falha = motivo(x);
            break;
          }
        }
      }
      setAndamento("Montando o carrossel…");
      const novo = await criarCarrossel({ brandId, title: resposta.nome || "Carrossel com IA", format: "retrato", status: "rascunho", date: null, caption: resposta.legenda, slides });
      if (!falha) return navegar(routes.EditorRoute.build({ params: { id: novo.id } }));
      setAviso(`Os textos ficaram prontos, mas as fotos pararam: ${falha}`);
      setPronto(novo.id);
    } catch (x) {
      setAviso(motivo(x));
    }
    setAndamento("");
  }

  return (
    <form onSubmit={criar} className="cartao space-y-3" aria-label="Criar com IA">
      <h2 className="flex items-center gap-2 text-base"><Sparkles size={16} aria-hidden="true" />Criar com IA</h2>
      <fieldset className="space-y-2">
        <legend className="rotulo">Comece por um modelo de pedido</legend>
        <div className="segmentado max-w-full overflow-x-auto" role="group" aria-label="Nicho do pedido">
          {PROMPTS.map((n) => <button key={n.nicho} type="button" aria-pressed={n.nicho === nicho} onClick={() => setNicho(n.nicho)}>{n.nicho}</button>)}
        </div>
        <div className="flex flex-wrap gap-2">
          {PROMPTS.find((n) => n.nicho === nicho)!.prompts.map((m) => <button key={m.nome} type="button" className="btn btn-secundaria" onClick={() => usarPrompt(m)}>{m.nome}</button>)}
        </div>
      </fieldset>
      <label className="block">
        <span className="rotulo">Sobre o que é o carrossel?</span>
        <textarea ref={campo} className="campo" name="tema" rows={4} minLength={3} maxLength={600} required value={tema} onChange={(e) => setTema(e.target.value)} placeholder="Ex.: 5 erros de quem está começando a gravar vídeos" />
      </label>
      <div className="flex flex-wrap items-end gap-3">
        <label className="block min-w-48">
          <span className="rotulo">Visual</span>
          <select className="campo" value={nomeDoEstilo} onChange={(e) => setNomeDoEstilo(e.target.value)}>
            {ESTILOS.map((e) => <option key={e.nome}>{e.nome}</option>)}
          </select>
        </label>
        <div className="min-w-60"><Chave rotulo="Gerar também as fotos" ligada={comFotos} aoMudar={setComFotos} /></div>
        <button className="btn btn-primaria ml-auto" disabled={!!andamento}>{andamento || "Criar carrossel"}</button>
      </div>
      <p className="text-xs">
        Usa a sua chave do {SOBRE_O_PROVEDOR[chave.data.provedor].nome}: o tema, o nome, o ramo e o tom da marca são enviados a ele, e o uso pode ser cobrado. Revise tudo antes de publicar.
      </p>
      {aviso && <p className="text-erro text-sm" role="alert">{aviso}</p>}
      {pronto && <Link to={routes.EditorRoute.to} params={{ id: pronto }} className="btn btn-secundaria">Abrir o carrossel</Link>}
    </form>
  );
}

/** No editor: descreve e recebe uma foto, que segue o mesmo caminho de uma foto enviada. */
export function FotoComIa({ formato, recorte, rotulo, aoReceber, aoErrar }: { formato: Formato; recorte: boolean; rotulo: string; aoReceber: (arquivo: File) => void; aoErrar: (m: string) => void }) {
  const chave = useQuery(getIa);
  const [descricao, setDescricao] = useState("");
  const [gerando, setGerando] = useState(false);
  if (!chave.data) return null;
  return (
    <div className="space-y-2">
      <label className="block">
        <span className="rotulo">{rotulo}</span>
        <textarea className="campo" name="pedidoDeFoto" rows={2} maxLength={600} value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Ex.: mulher sorrindo segurando um celular" />
      </label>
      <button
        type="button"
        className="btn btn-secundaria w-full"
        disabled={gerando || descricao.trim().length < 3}
        onClick={async () => {
          setGerando(true);
          aoErrar("");
          try {
            aoReceber(await fotoDaIa(descricao.trim(), formato, recorte));
          } catch (x) {
            aoErrar(motivo(x));
          }
          setGerando(false);
        }}
      >
        <Sparkles size={16} aria-hidden="true" />{gerando ? "Criando a foto…" : "Gerar foto com IA"}
      </button>
    </div>
  );
}

export function ConfigurarIa() {
  const atual = useQuery(getIa);
  const [provedor, setProvedor] = useState<Provedor>("gemini");
  const [aviso, setAviso] = useState("");
  const [enviando, setEnviando] = useState(false);
  const sobre = SOBRE_O_PROVEDOR[provedor];

  async function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const d = Object.fromEntries(new FormData(formulario)) as Record<string, string>;
    setEnviando(true);
    setAviso("");
    try {
      await salvarChaveIa({ provedor, chave: d.chave.trim(), modeloTexto: d.modeloTexto.trim(), modeloImagem: d.modeloImagem.trim() });
      formulario.reset();
      setAviso("Chave conferida e guardada.");
    } catch (x) {
      setAviso(motivo(x) === "Dados inválidos." ? "Confira a chave: copie inteira, sem espaços." : motivo(x));
    }
    setEnviando(false);
  }

  return (
    <section className="cartao max-w-2xl space-y-4" aria-label="Inteligência artificial">
      <div>
        <h2 className="text-base">Inteligência artificial (opcional)</h2>
        <p className="mt-1 text-sm">Com a sua própria chave, o app escreve os slides a partir de um tema e cria fotos. Você paga direto ao provedor, se houver cobrança.</p>
      </div>
      {atual.data && (
        <div className="bg-superficie flex flex-wrap items-center justify-between gap-3 rounded-xl p-3">
          <p className="text-sm">Ligada com <strong>{SOBRE_O_PROVEDOR[atual.data.provedor].nome}</strong>, chave terminada em <code>{atual.data.final}</code>.</p>
          <button type="button" className="btn btn-secundaria" onClick={() => apagarChaveIa().then(() => setAviso("Chave apagada."), (x) => setAviso(motivo(x)))}>Apagar chave</button>
        </div>
      )}
      <form onSubmit={salvar} className="space-y-3">
        <div className="segmentado" role="group" aria-label="Provedor">
          {PROVEDORES.map((p) => <button key={p} type="button" aria-pressed={p === provedor} onClick={() => setProvedor(p)}>{SOBRE_O_PROVEDOR[p].nome}</button>)}
        </div>
        <div className="text-sm">
          <p className="rotulo">Como conseguir a chave</p>
          <ol className="list-decimal space-y-1 pl-5">{sobre.passos.map((p) => <li key={p}>{p}</li>)}</ol>
          <a href={sobre.link} target="_blank" rel="noreferrer noopener" className="text-titulo mt-2 inline-block font-bold underline">Abrir a página das chaves</a>
          <p className="mt-2 text-xs">{sobre.custo} Preços e limites mudam: confira no provedor.</p>
        </div>
        <label className="block">
          <span className="rotulo">Sua chave</span>
          <input className="campo" name="chave" type="password" autoComplete="off" spellCheck={false} required maxLength={300} />
        </label>
        <details>
          <summary className="text-titulo cursor-pointer text-sm font-medium">Escolher os modelos (avançado)</summary>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            <label className="block"><span className="rotulo">Modelo de texto</span><input key={`t${provedor}`} className="campo" name="modeloTexto" maxLength={80} placeholder={sobre.texto} /></label>
            <label className="block"><span className="rotulo">Modelo de imagem</span><input key={`i${provedor}`} className="campo" name="modeloImagem" maxLength={80} placeholder={sobre.imagem} /></label>
          </div>
        </details>
        <button className="btn btn-primaria" disabled={enviando}>{enviando ? "Conferindo…" : "Conferir e guardar"}</button>
        {aviso && <p className="text-sm" role="status">{aviso}</p>}
      </form>
      <p className="text-xs">A chave é guardada cifrada, usada só pelo servidor e nunca volta para o navegador.</p>
    </section>
  );
}
