// A parte da IA no navegador. Opcional: sem chave guardada, o app funciona igual.
import { PromptComposer } from "../components/ui/prompt-composer";
import { LayoutTemplate, Sparkles } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { api, handleApiError } from "wasp/client/api";
import { apagarChaveIa, getIa, salvarChaveIa, useQuery } from "wasp/client/operations";
import { Link, routes } from "wasp/client/router";
import { aplicarEstilo, ESTILOS, type Estilo } from "../studio/estilos";
import { ELEMENTOS, type Elemento } from "../studio/elementos";
import { OBJETIVOS, type Intencao } from "../studio/ia/carrossel";
import { type Roteiro } from "../studio/ia/geracao";
import { PROVEDORES, SOBRE_O_PROVEDOR, type Provedor } from "../studio/ia/opcoes";
import { PROMPTS } from "../studio/ia/prompts";
import { type Camada, type Formato, type Slide } from "../studio/opcoes";
import { enviarImagem } from "./imagens";
import { removerFundo } from "./recorte";

export const motivo = (x: unknown) =>
  x instanceof Error && x.name === "TimeoutError" ? "A IA demorou demais para responder. Tente de novo." : x instanceof Error ? x.message : "Algo deu errado. Tente de novo.";

// As ações do Wasp desistem em 10 segundos; gerar com IA demora mais, então estas
// são chamadas direto, com prazo um pouco maior que o do servidor.
async function gerar<T>(acao: "iniciar-geracao" | "gerar-imagem-do-slide" | "gerar-imagem-ia", dados: object, segundos: number): Promise<T> {
  try {
    const resposta = await api.post(`operations/${acao}`, { json: { json: dados }, timeout: segundos * 1000, retry: 0 }).json<{ json: T }>();
    return resposta.json;
  } catch (x) {
    throw x instanceof Error && x.name === "TimeoutError" ? x : handleApiError(x);
  }
}

function emArquivo(dataUrl: string): File {
  const [cabecalho, base64] = dataUrl.split(",");
  const tipo = cabecalho.slice("data:".length, -";base64".length);
  return new File([Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))], "ia", { type: tipo });
}

/** Pede uma imagem ao servidor e devolve como arquivo, igual a uma foto enviada. */
const fotoDaIa = async (descricao: string, formato: Formato, recorte: boolean) =>
  emArquivo((await gerar<{ dataUrl: string }>("gerar-imagem-ia", { descricao, formato, recorte }, 200)).dataUrl);

/** A imagem de um slide da geração: o servidor guarda antes de responder e não cobra duas vezes. */
export const fotoDoSlide = async (id: string, chave: string, recorte: boolean) =>
  emArquivo((await gerar<{ dataUrl: string }>("gerar-imagem-do-slide", { id, chave, recorte }, 200)).dataUrl);

// O texto das peças do modelo (balão, bilhete…) passa a falar do assunto.
function escrever(peca: string, atual: string, destaque: string, marca: string): string {
  if (peca === "barra") return [marca, ...atual.split("\n").slice(1)].join("\n");
  if (!destaque) return atual;
  if (peca === "balao") return `Mensagem\n${destaque}`;
  if (peca === "notificacao") return `${destaque}\nagora`;
  if (peca === "nota") return destaque.replace(" ", "\n");
  return atual;
}

// Os textos e a escolha dos objetos vêm da IA; o desenho vem do estilo.
export function vestir(textos: Slide[], da: Roteiro[], estilo: Estilo, marca: string, paleta = 0): Slide[] {
  return aplicarEstilo(textos, estilo, estilo.paletas[paleta]).map((s, i) => {
    let trocou = false;
    let escrito = false;
    const { objeto = "", destaque = "" } = da[i] ?? {};
    return {
      ...s,
      camadas: s.camadas?.map((c) => {
        if (c.tipo === "peca") {
          // Com várias peças no mesmo slide, só a primeira recebe a frase, para não repetir.
          const texto = escrever(c.peca, c.texto, c.peca === "barra" || !escrito ? destaque : "", marca).slice(0, 160);
          if (c.peca !== "barra" && texto !== c.texto) escrito = true;
          return { ...c, texto };
        }
        // O primeiro objeto 3D do slide é o assunto; os outros são enfeite do estilo.
        if (c.tipo !== "elemento" || trocou || !Object.hasOwn(ELEMENTOS, objeto)) return c;
        trocou = true;
        return { ...c, elemento: objeto as Elemento };
      }),
    };
  });
}

// Uma imagem nova no slide: na moldura de foto, no lugar do objeto 3D ou, sem os dois, ao fundo.
export async function ilustrar(slide: Slide, pedir: (recorte: boolean) => Promise<File>): Promise<Slide> {
  const camadas = slide.camadas ?? [];
  const alvo = slide.fundo === "imagem" ? undefined : (camadas.find((c) => c.tipo === "foto") ?? camadas.find((c) => c.tipo === "elemento"));
  if (!alvo) {
    const { id } = await enviarImagem(await pedir(false), "fundo");
    return { ...slide, fundo: "imagem", imagem: id, veu: Math.max(slide.veu ?? 0, 60), corFundo: undefined, corTexto: undefined };
  }
  let recorte = alvo.tipo === "elemento" || !!alvo.recorte;
  let arquivo = await pedir(recorte);
  if (recorte) arquivo = await removerFundo(arquivo).catch(() => ((recorte = false), arquivo));
  const { id: imagem } = await enviarImagem(arquivo, "foto");
  const { id, x, y, w, h, giro, opacidade, sombra, atras, textoSobre } = alvo;
  const foto: Camada =
    alvo.tipo === "foto"
      ? { ...alvo, imagem, recorte, zoom: undefined, foco: undefined }
      : { id, x, y, w, h, giro, opacidade, sombra, atras, textoSobre, tipo: "foto", imagem, recorte, raio: recorte ? 0 : 36 };
  return { ...slide, camadas: camadas.map((c) => (c === alvo ? foto : c)) };
}

export function CriarComIa({ brandId, temaInicial = "", visualInicial }: { brandId?: string; temaInicial?: string; visualInicial?: string }) {
  const chave = useQuery(getIa);
  const navegar = useNavigate();
  const [tema, setTema] = useState(temaInicial);
  const [nomeDoEstilo, setNomeDoEstilo] = useState(visualInicial ?? ESTILOS[0].nome);
  const [quantos, setQuantos] = useState(7);
  const [objetivo, setObjetivo] = useState<Intencao["objetivo"]>();
  const [publico, setPublico] = useState("");
  const [andamento, setAndamento] = useState("");
  const [aviso, setAviso] = useState("");
  const pedido = useRef({ assinatura: "", id: "" });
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
        Quer escrever e ilustrar com inteligência artificial, usando a sua própria chave? <Link to={routes.ConfiguracoesRoute.to} params={{ secao: "ia" }} className="text-titulo font-bold underline">Ligar a IA</Link>. É opcional.
      </p>
    );
  }

  async function criar() {
    if (!brandId) return navegar(routes.MarcasRoute.to);
    setAviso("");
    if (tema.trim().length < 3) return setAviso("Escreva um pouco mais sobre o assunto.");
    const falta = /\[[^\]]*\]/.exec(tema);
    if (falta) {
      campo.current?.focus();
      campo.current?.setSelectionRange(falta.index, falta.index + falta[0].length);
      return setAviso(`Complete o trecho ${falta[0]} antes de criar.`);
    }
    setAndamento("Escrevendo o roteiro (até 2 minutos)…");
    try {
      const dados = { brandId, tema, visual: nomeDoEstilo, quantos, comFotos: true, objetivo, publico: publico.trim() || undefined };
      // O mesmo número vale para novas tentativas deste pedido: o servidor não escreve duas vezes.
      const assinatura = JSON.stringify(dados);
      if (pedido.current.assinatura !== assinatura) pedido.current = { assinatura, id: crypto.randomUUID() };
      const { id } = await gerar<{ id: string }>("iniciar-geracao", { pedidoId: pedido.current.id, ...dados }, 130);
      return navegar(routes.RoteiroRoute.build({ params: { id } }));
    } catch (x) {
      setAviso(motivo(x));
    }
    setAndamento("");
  }

  return (
    <section data-tema="escuro" className="palco-ia text-texto space-y-4 rounded-3xl px-4 py-6 md:px-8 md:py-8" aria-labelledby="com-ia">
      <div className="mx-auto max-w-2xl space-y-4">
        <h2 id="com-ia" className="flex items-center justify-center gap-2 text-lg"><Sparkles size={18} aria-hidden="true" />Criar com IA</h2>
        <PromptComposer
          ref={campo}
          valor={tema}
          aoMudar={setTema}
          aoEnviar={criar}
          exemplos={["5 erros de quem está começando a gravar vídeos...", "O que saber antes de fazer uma limpeza de pele..."]}
          rotulo="Sobre o que é o carrossel?"
          rotuloDoEnvio="Escrever o roteiro"
          maximo={600}
          andamento={andamento || undefined}
          menu={{ rotulo: "Visual", Icone: LayoutTemplate, opcoes: ESTILOS.map((e) => ({ valor: e.nome, nome: e.nome })), valor: nomeDoEstilo, aoMudar: setNomeDoEstilo }}
        />
        {aviso && <p className="text-erro text-center text-sm" role="alert">{aviso}</p>}
        <div className="flex flex-wrap justify-center gap-2">
          <select className="campo !w-auto" aria-label="Quantos slides" value={quantos} onChange={(e) => setQuantos(Number(e.target.value))}>
            {[3, 4, 5, 6, 7, 8, 9, 10].map((n) => <option key={n} value={n}>{n} slides</option>)}
          </select>
          <select className="campo !w-auto" aria-label="Objetivo" value={objetivo ?? ""} onChange={(e) => setObjetivo((e.target.value || undefined) as Intencao["objetivo"])}>
            <option value="">Objetivo livre</option>
            {OBJETIVOS.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
          <input className="campo !w-full sm:!w-56" aria-label="Para quem é (opcional)" placeholder="Para quem é (opcional)" maxLength={120} value={publico} onChange={(e) => setPublico(e.target.value)} />
        </div>
        <p className="text-titulo text-center text-sm">Você revisa o texto antes. Nenhuma imagem é pedida agora.</p>
        <fieldset className="min-w-0 space-y-2 text-center">
          <legend className="mx-auto mb-2 text-sm">Ou comece por um modelo de pedido</legend>
          <div className="segmentado max-w-full overflow-x-auto" role="group" aria-label="Nicho do pedido">
            {PROMPTS.map((n) => <button key={n.nicho} type="button" aria-pressed={n.nicho === nicho} onClick={() => setNicho(n.nicho)}>{n.nicho}</button>)}
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {PROMPTS.find((n) => n.nicho === nicho)!.prompts.map((m) => <button key={m.nome} type="button" className="vidro-botao" onClick={() => usarPrompt(m)}>{m.nome}</button>)}
          </div>
        </fieldset>
        <p className="text-center text-xs">
          Usa a sua chave do {SOBRE_O_PROVEDOR[chave.data.provedor].nome}: o tema, o nome, o ramo e o tom da marca são enviados a ele, e o uso pode ser cobrado. Revise tudo antes de publicar.
        </p>
      </div>
    </section>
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
