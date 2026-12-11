// Abas do editor: conteúdo, estilo e camadas livres.
import { ArrowDown, ArrowUp, Box, Circle, ImagePlus, Square, Trash2, Type, UserRound } from "lucide-react";
import { useState, type ReactNode } from "react";
import { ELEMENTOS, type Acabamento, type Elemento } from "../studio/elementos";
import { fotoPronta } from "../studio/fotos";
import { type ImagemSalva } from "../studio/operations";
import { BOTOES, FONTES, FORMAS, FUNDOS, LAYOUTS, MAXIMO_DE_CAMADAS, NOMES_DE_FONTE, PECAS, type Camada, type DadosDaMarca, type Fonte, type Formato, type Imagens, type Slide } from "../studio/opcoes";
import { emOrdem, reordenar, type Ordem } from "../studio/ordem";
import { Galeria } from "./galeria";
import { FotoComIa } from "./ia";
import { enviarImagem } from "./imagens";
import { Chave, Deslizante } from "./ui";

const NOMES_DE_FUNDO = { noite: "Noite com luz", papel: "Claro suave", liso: "Liso", cor: "Cor da marca", gradiente: "Gradiente", manchas: "Manchas", aneis: "Anéis", imagem: "Minha imagem" };
const NOMES_DE_LAYOUT = { capa: "Centralizado em cima", topo: "Texto em cima", base: "Texto embaixo", centro: "Centralizado", destaque: "Título grande", numero: "Número em destaque", citacao: "Citação", dividido: "Dividido em dois" };
const NOMES_DE_BOTAO = { pilula: "Pílula", bloco: "Bloco com sombra", linha: "Só contorno" };
const NOMES_DE_FORMA: Record<(typeof FORMAS)[number], string> = { retangulo: "Retângulo", elipse: "Círculo", brilho: "Estrela", anel: "Anel 3D", esfera: "Esfera 3D", arco: "Arco", fita: "Fita adesiva", rasgado: "Papel rasgado", seta: "Seta à mão", rabisco: "Rabisco", degrade: "Degradê" };
const NOMES_DE_PECA: Record<(typeof PECAS)[number], string> = { notificacao: "Notificação", balao: "Balão de mensagem", selo: "Selo redondo", barra: "Barra de vidro", arraste: "Botão arraste", nota: "Bilhete", codigo: "Código de barras", celular: "Celular", notebook: "Notebook" };
// Tamanho, texto e cor com que cada peça nasce.
const PECA_NOVA: Record<(typeof PECAS)[number], [number, number, string, string]> = {
  notificacao: [560, 110, "@cliente começou a seguir você\nagora", "marca"],
  balao: [440, 100, "Mensagem\nQuanto custa?", "#25a35a"],
  selo: [320, 320, "seu tempo de volta\nFEITO\nHOJE", "#c8f24e"],
  barra: [888, 96, "Seu nome\nLink na bio\nSalve o post", "marca"],
  arraste: [320, 62, "Arraste", "marca"],
  nota: [240, 190, "Anota\nisso", "#f6e58d"],
  codigo: [220, 100, "7 891234 567890", "#f4f2ec"],
  celular: [420, 860, "Escreva aqui o que aparece na tela", "marca"],
  notebook: [840, 560, "Escreva aqui o que aparece na tela", "marca"],
};
const CAMPOS = [
  { chave: "chamada", rotulo: "Chamada", max: 60, linhas: 1 },
  { chave: "titulo", rotulo: "Título", max: 140, linhas: 3 },
  { chave: "sub", rotulo: "Texto de apoio", max: 280, linhas: 3 },
  { chave: "cta", rotulo: "Botão (opcional)", max: 40, linhas: 1 },
] as const;

type Mudar = (parte: Partial<Slide>) => void;

function Escolha<T extends string>({ rotulo, valor, opcoes, aoMudar }: { rotulo: string; valor: T; opcoes: [T, string][]; aoMudar: (v: T) => void }) {
  return (
    <label className="block">
      <span className="rotulo">{rotulo}</span>
      <select className="campo" value={valor} onChange={(e) => aoMudar(e.target.value as T)}>
        {opcoes.map(([v, nome]) => <option key={v} value={v}>{nome}</option>)}
      </select>
    </label>
  );
}

const Cor = ({ rotulo, valor, aoMudar }: { rotulo: string; valor: string; aoMudar: (v: string) => void }) => (
  <label className="text-titulo flex items-center justify-between gap-3 text-sm font-medium">
    {rotulo}
    <input type="color" className="size-8 cursor-pointer" value={valor} onChange={(e) => aoMudar(e.target.value)} />
  </label>
);

type Enviada = Awaited<ReturnType<typeof enviarImagem>>;

function Arquivo({ rotulo, aoEscolher, desligado, children }: { rotulo: string; aoEscolher: (arquivo: File) => void; desligado?: boolean; children?: ReactNode }) {
  return (
    <label className={`btn btn-secundaria focus-within:outline-foco focus-within:outline-2 ${desligado ? "pointer-events-none opacity-50" : "cursor-pointer"}`}>
      {children}
      {rotulo}
      <input
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="sr-only"
        disabled={desligado}
        onChange={(e) => {
          const arquivo = e.target.files?.[0];
          e.target.value = "";
          if (arquivo) aoEscolher(arquivo);
        }}
      />
    </label>
  );
}

function Enviar({ rotulo, kind, aoEnviar, aoErrar, children }: { rotulo: string; kind: "fundo" | "foto"; aoEnviar: (imagem: Enviada) => void; aoErrar: (m: string) => void; children?: ReactNode }) {
  return (
    <label className="btn btn-secundaria focus-within:outline-foco cursor-pointer focus-within:outline-2">
      {children}
      {rotulo}
      <input
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="sr-only"
        onChange={(e) => {
          const arquivo = e.target.files?.[0];
          e.target.value = "";
          if (arquivo) enviarImagem(arquivo, kind).then(aoEnviar, (x) => aoErrar(x instanceof Error ? x.message : "Não foi possível enviar."));
        }}
      />
    </label>
  );
}

export function AbaTexto({ slide, mudar }: { slide: Slide; mudar: Mudar }) {
  return (
    <>
      {CAMPOS.map(({ chave, rotulo, max, linhas }) => (
        <label key={chave} className="block">
          <span className="rotulo">{rotulo}</span>
          <textarea className="campo" name={chave} rows={linhas} maxLength={max} value={slide[chave]} onChange={(e) => mudar({ [chave]: e.target.value })} />
        </label>
      ))}
      <p className="-mt-2 text-xs">Escreva *assim* para destacar uma palavra na cor da marca.</p>
      <Escolha rotulo="Layout deste slide" valor={slide.layout} opcoes={LAYOUTS.map((l) => [l, NOMES_DE_LAYOUT[l]])} aoMudar={(layout) => mudar({ layout })} />
    </>
  );
}

function Grupo({ nome, aberto, children }: { nome: string; aberto?: boolean; children: ReactNode }) {
  return (
    <details className="border-borda border-t" open={aberto}>
      <summary className="text-titulo cursor-pointer py-2.5 text-sm font-semibold">{nome}</summary>
      <div className="space-y-4 pt-1 pb-3">{children}</div>
    </details>
  );
}

export function AbaEstilo({ slide, marca, fotos, mudar, aoErrar, aplicarATodos, trocarEstilo }: { slide: Slide; marca: DadosDaMarca; fotos: ImagemSalva[]; mudar: Mudar; aoErrar: (m: string) => void; aplicarATodos: () => void; trocarEstilo: () => void }) {
  const rodape = slide.rodape ?? { mostrar: true, texto: "" };
  return (
    <>
      <button type="button" className="btn btn-primaria w-full" onClick={trocarEstilo}>Trocar o estilo do carrossel</button>
      <Grupo nome="Fundo" aberto>
      <Cor rotulo={slide.corFundo ? "Cor do fundo" : "Cor do fundo (automática)"} valor={slide.corFundo ?? "#f2ede3"} aoMudar={(corFundo) => mudar({ corFundo, fundo: "liso" })} />
      {slide.corFundo && <button type="button" className="btn btn-texto" onClick={() => mudar({ corFundo: undefined })}>Voltar ao fundo da marca</button>}
      <Escolha rotulo="Fundo" valor={slide.fundo} opcoes={FUNDOS.map((f) => [f, NOMES_DE_FUNDO[f]])} aoMudar={(fundo) => mudar({ fundo })} />
      {slide.fundo === "imagem" && (
        <div className="space-y-2">
          <div className="grid grid-cols-4 gap-2">
            {fotos.map((i, n) => (
              <button key={i.id} type="button" aria-label={`Usar imagem ${n + 1}`} aria-pressed={slide.imagem === i.id} onClick={() => mudar({ imagem: i.id })} className={`aspect-square overflow-hidden rounded-lg border-2 ${slide.imagem === i.id ? "border-controle" : "border-borda"}`}>
                <img src={i.dataUrl} alt="" className="size-full object-cover" />
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Enviar rotulo="Enviar imagem" kind="fundo" aoErrar={aoErrar} aoEnviar={(nova) => mudar({ fundo: "imagem", imagem: nova.id })} />
            {fotos.some((i) => i.id === slide.imagem) && (
              <button type="button" className="btn btn-texto" onClick={() => mudar({ fundo: "liso", imagem: undefined })}>Tirar do fundo</button>
            )}
          </div>
        </div>
      )}
      <Deslizante rotulo="Escurecer o fundo" max={90} valor={slide.veu ?? (slide.fundo === "imagem" ? 55 : 0)} aoMudar={(veu) => mudar({ veu })} />
      <Escolha rotulo="Textura do fundo" valor={slide.textura ?? ""} opcoes={[["", "Nenhuma"], ["amassado", "Papel amassado"], ["trama", "Trama fina"]]} aoMudar={(t) => mudar({ textura: t || undefined })} />
      <Chave rotulo="Granulado no fundo" ligada={!!slide.granulado} aoMudar={(granulado) => mudar({ granulado })} />
      </Grupo>
      <Grupo nome="Tipografia">
      <Escolha rotulo="Fonte do título" valor={slide.fonteTitulo ?? ""} opcoes={[["", "A da marca"], ...(Object.keys(FONTES) as Fonte[]).map((f) => [f, NOMES_DE_FONTE[f]] as [Fonte, string])]} aoMudar={(f) => mudar({ fonteTitulo: f || undefined })} />
      <Escolha rotulo="Fonte dos textos menores" valor={slide.fonteTexto ?? ""} opcoes={[["", "A da marca"], ...(Object.keys(FONTES) as Fonte[]).map((f) => [f, NOMES_DE_FONTE[f]] as [Fonte, string])]} aoMudar={(f) => mudar({ fonteTexto: f || undefined })} />
      <Escolha rotulo="Fonte das palavras destacadas" valor={slide.fonteDestaque ?? ""} opcoes={[["", "A mesma do título"], ...(Object.keys(FONTES) as Fonte[]).map((f) => [f, NOMES_DE_FONTE[f]] as [Fonte, string])]} aoMudar={(f) => mudar({ fonteDestaque: f || undefined })} />
      <Chave rotulo="Título em itálico" ligada={!!slide.italico} aoMudar={(italico) => mudar({ italico })} />
      <Chave rotulo="Título em maiúsculas" ligada={!!slide.caixaAlta} aoMudar={(caixaAlta) => mudar({ caixaAlta })} />
      <Chave rotulo="Tarja nas palavras destacadas" ligada={!!slide.marcaTexto} aoMudar={(marcaTexto) => mudar({ marcaTexto })} />
      <Cor rotulo={slide.corTexto ? "Cor do texto" : "Cor do texto (automática)"} valor={slide.corTexto ?? "#17141f"} aoMudar={(corTexto) => mudar({ corTexto })} />
      {slide.corTexto && <button type="button" className="btn btn-texto" onClick={() => mudar({ corTexto: undefined })}>Voltar à cor automática</button>}
      <Chave rotulo="Sombra no texto" ligada={!!slide.sombraTexto} aoMudar={(sombraTexto) => mudar({ sombraTexto })} />
      </Grupo>
      <Grupo nome="Cabeçalho e rodapé">
      <Chave rotulo="Cabeçalho no topo" ligada={!!slide.cabecalho?.mostrar} aoMudar={(mostrar) => mudar({ cabecalho: { mostrar, texto: slide.cabecalho?.texto ?? "", estilo: slide.cabecalho?.estilo } })} />
      {slide.cabecalho?.mostrar && <Escolha rotulo="Desenho do cabeçalho" valor={slide.cabecalho.estilo ?? "numero"} opcoes={[["numero", "Número e assinatura"], ["tres", "Três pontas (separe com /)"], ["pilulas", "Pílulas (separe com /)"]]} aoMudar={(estilo) => mudar({ cabecalho: { ...slide.cabecalho!, estilo } })} />}
      {slide.cabecalho?.mostrar && (
        <label className="block">
          <span className="rotulo">Linha do topo</span>
          <input className="campo" maxLength={60} placeholder="Ex.: Design, sites e automações" value={slide.cabecalho.texto} onChange={(e) => mudar({ cabecalho: { ...slide.cabecalho!, texto: e.target.value } })} />
        </label>
      )}
      <div className="border-borda space-y-3 border-t pt-4">
        <Chave rotulo="Mostrar rodapé" ligada={rodape.mostrar} aoMudar={(mostrar) => mudar({ rodape: { ...rodape, mostrar } })} />
        {rodape.mostrar && (
          <label className="block">
            <span className="rotulo">Texto do rodapé</span>
            <input className="campo" maxLength={60} placeholder={marca.handle || "Número da página"} value={rodape.texto} onChange={(e) => mudar({ rodape: { ...rodape, texto: e.target.value } })} />
          </label>
        )}
      </div>
      </Grupo>
      <Grupo nome="Acabamento">
      <Escolha rotulo="Estilo do botão" valor={slide.botao ?? "pilula"} opcoes={BOTOES.map((b) => [b, NOMES_DE_BOTAO[b]])} aoMudar={(botao) => mudar({ botao })} />
      <Chave rotulo="Moldura" ligada={!!slide.moldura} aoMudar={(ligada) => mudar({ moldura: ligada ? { cor: "marca", largura: 8, recuo: 32 } : undefined })} />
      {slide.moldura && <Deslizante rotulo="Espessura da moldura" min={1} max={40} valor={slide.moldura.largura} aoMudar={(largura) => mudar({ moldura: { ...slide.moldura!, largura } })} />}
      <label className="block">
        <span className="rotulo">Palavra gigante ao fundo</span>
        <input className="campo" maxLength={30} placeholder="Ex.: PSICO/LOGIA" value={slide.gigante?.texto ?? ""} onChange={(e) => mudar({ gigante: e.target.value ? { texto: e.target.value, contorno: slide.gigante?.contorno ?? false } : undefined })} />
      </label>
      {slide.gigante && (
        <>
          <Chave rotulo="Só o contorno" ligada={slide.gigante.contorno} aoMudar={(contorno) => mudar({ gigante: { ...slide.gigante!, contorno } })} />
          <Escolha rotulo="Fonte da palavra gigante" valor={slide.gigante.fonte ?? ""} opcoes={[["", "A do título"], ...(Object.keys(FONTES) as Fonte[]).map((f) => [f, NOMES_DE_FONTE[f]] as [Fonte, string])]} aoMudar={(f) => mudar({ gigante: { ...slide.gigante!, fonte: f || undefined } })} />
          <Deslizante rotulo="Altura da palavra gigante" valor={slide.gigante.y ?? 50} aoMudar={(y) => mudar({ gigante: { ...slide.gigante!, y } })} />
        </>
      )}
      </Grupo>
      <button type="button" className="btn btn-secundaria w-full" onClick={aplicarATodos}>Usar este estilo em todos os slides</button>
    </>
  );
}

const NOMES_DE_CAMADA = { texto: "Texto", foto: "Foto", forma: "Forma", elemento: "Elemento 3D", peca: "Peça" };

type ReceberFoto = (arquivo: Blob | HTMLImageElement, alvo: string | null, cortar?: boolean) => void;

export function AbaCamadas({ slide, marca, fotos, selecionada, selecionar, mudar, aoErrar, receberFoto, imagens, formato }: { formato: Formato; slide: Slide; marca: DadosDaMarca; fotos: ImagemSalva[]; selecionada: string | null; selecionar: (id: string | null) => void; mudar: Mudar; aoErrar: (m: string) => void; receberFoto: ReceberFoto; imagens: Imagens }) {
  const camadas = slide.camadas ?? [];
  const atual = camadas.find((c) => c.id === selecionada);
  const cheio = camadas.length >= MAXIMO_DE_CAMADAS;
  const [galeria, setGaleria] = useState<"nova" | "trocar" | null>(null);
  // Cada camada nova nasce um pouco deslocada, para não esconder a anterior.
  const base = () => ({ id: crypto.randomUUID(), x: 270 + (camadas.length % 5) * 48, y: 480 + (camadas.length % 5) * 96, w: 540, h: 360, giro: 0, opacidade: 100, sombra: 0, atras: false });
  const fundoEscuro = slide.fundo === "noite" || slide.fundo === "imagem" || slide.fundo === "cor" || (slide.veu ?? 0) > 40 || marca.theme === "escuro";

  // A caixa nasce na proporção da imagem, para o recorte não ser cortado.
  function adicionarFoto(imagem: string, largura: number, altura: number) {
    const k = Math.min(720 / largura, 660 / altura);
    const w = Math.round(largura * k);
    const h = Math.round(altura * k);
    adicionar({ ...base(), tipo: "foto", imagem, w, h, x: Math.round((1080 - w) / 2), y: 1220 - h, raio: 0 });
  }
  function reusar(i: ImagemSalva) {
    const img = new Image();
    img.onload = () => adicionarFoto(i.id, img.naturalWidth, img.naturalHeight);
    img.src = i.dataUrl;
  }

  function adicionar(c: Camada) {
    mudar({ camadas: [...camadas, c] });
    selecionar(c.id);
  }
  const alterar = (parte: Partial<Camada>) => mudar({ camadas: camadas.map((c) => (c.id === selecionada ? ({ ...c, ...parte } as Camada) : c)) });
  const remover = () => {
    mudar({ camadas: camadas.filter((c) => c.id !== selecionada) });
    selecionar(null);
  };
  const mover = (ordem: Ordem) => mudar({ camadas: reordenar(camadas, selecionada!, ordem) });
  const pilha = emOrdem(camadas);
  const posicao = pilha.findIndex((c) => c.id === selecionada);

  // Trocar a imagem de uma camada mantém lugar, giro, sombra e o espaço que ela ocupava.
  function trocar(novo: { tipo: "foto"; imagem: string; raio: number } | { tipo: "elemento"; elemento: Elemento; acabamento: Acabamento }, largura: number, altura: number) {
    if (!atual || (atual.tipo !== "foto" && atual.tipo !== "elemento")) return;
    const k = Math.min(atual.w / largura, atual.h / altura);
    const w = Math.round(largura * k);
    const h = Math.round(altura * k);
    const { id, giro, opacidade, sombra, atras, brilho, sombraDura, adesivo } = atual;
    const camada: Camada = { id, giro, opacidade, sombra, atras, brilho, sombraDura, adesivo, w, h, x: Math.round(atual.x + (atual.w - w) / 2), y: Math.round(atual.y + (atual.h - h) / 2), ...novo };
    mudar({ camadas: camadas.map((c) => (c.id === id ? camada : c)) });
  }
  function escolher(elemento: Elemento, acabamento: Acabamento) {
    if (galeria === "trocar") trocar({ tipo: "elemento", elemento, acabamento }, 400, 400);
    else adicionar({ ...base(), tipo: "elemento", elemento, acabamento, w: 520, h: 520, x: 280, y: 660, sombra: 40 });
    setGaleria(null);
  }

  return (
    <>
      <button type="button" className="btn btn-primaria w-full" disabled={cheio} onClick={() => setGaleria("nova")}>
        <Box size={16} aria-hidden="true" />Elemento 3D
      </button>
      <Galeria aberta={!!galeria} aoFechar={() => setGaleria(null)} aoEscolher={escolher} />
      <FotoComIa
        key={atual?.tipo === "foto" ? atual.id : "nova"}
        formato={formato}
        recorte={atual?.tipo === "foto" && !!atual.recorte}
        rotulo={atual?.tipo === "foto" ? "Trocar esta foto por uma criada pela IA" : "Descreva uma foto para a IA criar"}
        aoReceber={(arquivo) => receberFoto(arquivo, atual?.tipo === "foto" ? atual.id : null)}
        aoErrar={aoErrar}
      />
      <Arquivo rotulo="Minha foto sem fundo" desligado={cheio} aoEscolher={(arquivo) => receberFoto(arquivo, null, true)}>
        <UserRound size={16} aria-hidden="true" />
      </Arquivo>
      <p className="-mt-1 text-xs">Ou arraste uma foto para cima do slide. Dois cliques numa foto trocam por outra.</p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="btn btn-secundaria" disabled={cheio} onClick={() => adicionar({ ...base(), tipo: "texto", h: 90, texto: "Seu texto", fonte: (marca.font in FONTES ? marca.font : "moderna") as Fonte, tamanho: 64, peso: 700, cor: fundoEscuro ? "#ffffff" : "#17141f", alinhar: "center" })}>
          <Type size={16} aria-hidden="true" />Texto
        </button>
        {cheio ? <button type="button" className="btn btn-secundaria" disabled>Foto</button> : (
          <Enviar rotulo="Foto" kind="foto" aoErrar={aoErrar} aoEnviar={(nova) => adicionarFoto(nova.id, nova.largura, nova.altura)}>
            <ImagePlus size={16} aria-hidden="true" />
          </Enviar>
        )}
        <button type="button" className="btn btn-secundaria" disabled={cheio} onClick={() => adicionar({ ...base(), tipo: "forma", forma: "retangulo", cor: "marca", raio: 32 })}>
          <Square size={16} aria-hidden="true" />Retângulo
        </button>
        <button type="button" className="btn btn-secundaria" disabled={cheio} onClick={() => adicionar({ ...base(), tipo: "forma", forma: "elipse", w: 360, cor: "marca", raio: 0 })}>
          <Circle size={16} aria-hidden="true" />Círculo
        </button>
        <button type="button" className="btn btn-secundaria" disabled={cheio} onClick={() => adicionar({ ...base(), tipo: "texto", w: 360, h: 50, texto: "Saiba mais", fonte: (marca.font in FONTES ? marca.font : "moderna") as Fonte, tamanho: 34, peso: 700, cor: "#ffffff", alinhar: "center", caixa: "marca" })}>
          Etiqueta
        </button>
        <button type="button" className="btn btn-secundaria" disabled={cheio} onClick={() => adicionar({ ...base(), tipo: "forma", forma: "brilho", w: 90, h: 90, cor: fundoEscuro ? "#ffffff" : "marca", raio: 0 })}>
          Estrela
        </button>
        <button type="button" className="btn btn-secundaria" disabled={cheio} onClick={() => adicionar({ ...base(), tipo: "forma", forma: "anel", w: 520, h: 520, cor: "marca", raio: 0 })}>
          Anel 3D
        </button>
        <button type="button" className="btn btn-secundaria" disabled={cheio} onClick={() => adicionar({ ...base(), tipo: "forma", forma: "esfera", w: 480, h: 480, cor: "marca", raio: 0 })}>
          Esfera 3D
        </button>
        {([["arco", 480, 560], ["fita", 220, 66], ["rasgado", 640, 400], ["seta", 200, 180], ["rabisco", 520, 300]] as const).map(([forma, w, h]) => (
          <button key={forma} type="button" className="btn btn-secundaria" disabled={cheio} onClick={() => adicionar({ ...base(), tipo: "forma", forma, w, h, cor: forma === "rasgado" ? "#fbf7ec" : forma === "fita" ? "#f4e7a1" : "marca", raio: 0 })}>
            {NOMES_DE_FORMA[forma]}
          </button>
        ))}
      </div>

      <label className="block">
        <span className="rotulo">Peça de rede social</span>
        <select
          className="campo"
          disabled={cheio}
          value=""
          onChange={(e) => {
            const peca = e.target.value as (typeof PECAS)[number];
            const [w, h, texto, cor] = PECA_NOVA[peca];
            adicionar({ ...base(), tipo: "peca", peca, w, h, x: Math.round((1080 - w) / 2), y: Math.round(675 - h / 2), texto, cor });
          }}
        >
          <option value="">Escolher…</option>
          {PECAS.map((n) => <option key={n} value={n}>{NOMES_DE_PECA[n]}</option>)}
        </select>
      </label>

      {!cheio && fotos.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1" aria-label="Imagens já enviadas">
          {fotos.map((i, n) => (
            <button key={i.id} type="button" aria-label={`Adicionar imagem ${n + 1}`} onClick={() => reusar(i)} className="bg-superficie border-borda size-14 flex-none overflow-hidden rounded-lg border">
              <img src={i.dataUrl} alt="" className="size-full object-contain" />
            </button>
          ))}
        </div>
      )}

      {camadas.length ? (
        <ul className="space-y-1" aria-label="Camadas, da frente para trás">
          {pilha.toReversed().map((c) => (
            <li key={c.id}>
              <button type="button" aria-pressed={c.id === selecionada} onClick={() => selecionar(c.id)} className={`w-full truncate rounded-lg px-3 py-2 text-left text-sm ${c.id === selecionada ? "bg-selecao-fundo text-selecao-texto font-semibold" : "bg-superficie"}`}>
                {c.tipo === "texto" ? c.texto || "Texto vazio" : c.tipo === "elemento" ? `3D: ${ELEMENTOS[c.elemento][0]}` : c.tipo === "forma" ? NOMES_DE_FORMA[c.forma] : c.tipo === "peca" ? NOMES_DE_PECA[c.peca] : NOMES_DE_CAMADA[c.tipo]}
                {c.atras && " (atrás do texto)"}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm">Nenhuma camada neste slide. Adicione texto, foto ou forma e arraste na prévia.</p>
      )}

      {atual && (
        <div className="border-borda space-y-4 border-t pt-4">
          <div className="flex justify-end gap-1">
            <button type="button" className="btn btn-texto btn-icone" aria-label="Avançar uma camada" disabled={posicao === camadas.length - 1 && !pilha[posicao]?.atras} onClick={() => mover("avancar")}><ArrowUp size={16} aria-hidden="true" /></button>
            <button type="button" className="btn btn-texto btn-icone" aria-label="Recuar uma camada" disabled={posicao === 0 && !!pilha[0]?.atras} onClick={() => mover("recuar")}><ArrowDown size={16} aria-hidden="true" /></button>
            <button type="button" className="btn btn-texto btn-icone" aria-label="Apagar camada" onClick={remover}><Trash2 size={16} aria-hidden="true" /></button>
          </div>
          {(atual.tipo === "foto" || atual.tipo === "elemento") && (
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="btn btn-secundaria" onClick={() => setGaleria("trocar")}>Trocar por 3D</button>
              {atual.tipo === "foto" ? (
                <Arquivo rotulo="Trocar a foto" aoEscolher={(arquivo) => receberFoto(arquivo, atual.id)} />
              ) : (
                <Enviar rotulo="Trocar por foto" kind="foto" aoErrar={aoErrar} aoEnviar={(nova) => trocar({ tipo: "foto", imagem: nova.id, raio: 0 }, nova.largura, nova.altura)} />
              )}
            </div>
          )}
          {atual.tipo === "foto" && (
            <>
              <button
                type="button"
                className="btn btn-secundaria w-full"
                disabled={!(imagens.get(atual.imagem) ?? fotoPronta(atual.imagem))}
                onClick={() => receberFoto((imagens.get(atual.imagem) ?? fotoPronta(atual.imagem))!, atual.id, true)}
              >
                Remover o fundo desta foto
              </button>
              <Deslizante rotulo="Aproximar" min={100} max={300} valor={atual.zoom ?? 100} aoMudar={(zoom) => alterar({ zoom })} />
              <Deslizante rotulo="Enquadrar na horizontal" valor={atual.foco?.x ?? 50} aoMudar={(x) => alterar({ foco: { x, y: atual.foco?.y ?? (atual.recorte ? 100 : 50) } })} />
              <Deslizante rotulo="Enquadrar na vertical" valor={atual.foco?.y ?? (atual.recorte ? 100 : 50)} aoMudar={(y) => alterar({ foco: { x: atual.foco?.x ?? 50, y } })} />
              <Escolha rotulo="Filtro" valor={atual.filtro ?? ""} opcoes={[["", "Nenhum"], ["pb", "Preto e branco"], ["granulado", "Preto e branco granulado"]]} aoMudar={(f) => alterar({ filtro: f || undefined })} />
              <Chave rotulo="Moldura para foto sem fundo" ligada={!!atual.recorte} aoMudar={(recorte) => alterar({ recorte })} />
            </>
          )}
          {atual.tipo === "elemento" && atual.acabamento === "clay" && <Chave rotulo="Pintar com a cor da marca" ligada={!!atual.tingir} aoMudar={(tingir) => alterar({ tingir })} />}
          {atual.tipo === "texto" && (
            <>
              <label className="block"><span className="rotulo">Texto</span><textarea className="campo" name="camada-texto" rows={2} maxLength={280} value={atual.texto} onChange={(e) => alterar({ texto: e.target.value })} /></label>
              <Escolha rotulo="Fonte" valor={atual.fonte} opcoes={(Object.keys(FONTES) as Fonte[]).map((f) => [f, NOMES_DE_FONTE[f]])} aoMudar={(fonte) => alterar({ fonte })} />
              <Deslizante rotulo="Tamanho" min={20} max={240} valor={atual.tamanho} aoMudar={(tamanho) => alterar({ tamanho })} />
              <div className="grid grid-cols-2 gap-2">
                <Escolha rotulo="Peso" valor={String(atual.peso)} opcoes={[["300", "Leve"], ["500", "Médio"], ["700", "Negrito"]]} aoMudar={(p) => alterar({ peso: Number(p) as 300 | 500 | 700 })} />
                <Escolha rotulo="Alinhamento" valor={atual.alinhar} opcoes={[["left", "Esquerda"], ["center", "Centro"], ["right", "Direita"]]} aoMudar={(alinhar) => alterar({ alinhar })} />
              </div>
            </>
          )}
          {atual.tipo === "peca" && (
            <>
              <label className="block"><span className="rotulo">Texto (uma parte por linha)</span><textarea className="campo" name="camada-peca" rows={3} maxLength={160} value={atual.texto} onChange={(e) => alterar({ texto: e.target.value })} /></label>
              {atual.peca !== "codigo" && <Cor rotulo="Cor" valor={atual.cor === "marca" ? marca.color : atual.cor} aoMudar={(cor) => alterar({ cor })} />}
            </>
          )}
          {(atual.tipo === "texto" || atual.tipo === "forma") && <Cor rotulo="Cor" valor={atual.cor === "marca" ? marca.color : atual.cor} aoMudar={(cor) => alterar({ cor })} />}
          {atual.tipo === "texto" && <Chave rotulo="Fundo em pílula" ligada={!!atual.caixa} aoMudar={(ligada) => alterar({ caixa: ligada ? "marca" : undefined, cor: ligada ? "#ffffff" : atual.cor })} />}
          {(atual.tipo === "foto" || (atual.tipo === "forma" && atual.forma === "retangulo")) && <Deslizante rotulo="Cantos arredondados" max={300} valor={atual.raio} aoMudar={(raio) => alterar({ raio })} />}
          {(atual.tipo === "foto" || atual.tipo === "elemento") && <Deslizante rotulo="Brilho na cor da marca" valor={atual.brilho ?? 0} aoMudar={(brilho) => alterar({ brilho })} />}
          {(atual.tipo === "foto" || atual.tipo === "elemento") && <Chave rotulo="Contorno branco de adesivo" ligada={!!atual.adesivo} aoMudar={(adesivo) => alterar({ adesivo })} />}
          {atual.tipo === "foto" && <Escolha rotulo="Formato da foto" valor={atual.mascara ?? ""} opcoes={[["", "Retangular"], ["arco", "Arco"], ["circulo", "Círculo"]]} aoMudar={(m) => alterar({ mascara: m || undefined })} />}
          {atual.tipo !== "elemento" && atual.tipo !== "peca" && <Chave rotulo="Borda" ligada={!!atual.borda} aoMudar={(ligada) => alterar({ borda: ligada ? { cor: "#111111", largura: 8 } : undefined })} />}
          <Chave rotulo="Sombra chapada" ligada={!!atual.sombraDura} aoMudar={(sombraDura) => alterar({ sombraDura, sombra: sombraDura && !atual.sombra ? 60 : atual.sombra })} />
          <Deslizante rotulo="Opacidade" min={5} valor={atual.opacidade} aoMudar={(opacidade) => alterar({ opacidade })} />
          <Deslizante rotulo="Sombra" valor={atual.sombra} aoMudar={(sombra) => alterar({ sombra })} />
          <Deslizante rotulo="Giro" min={-180} max={180} valor={atual.giro} aoMudar={(giro) => alterar({ giro })} />
          <Chave rotulo="Atrás do texto do modelo" ligada={atual.atras} aoMudar={(atras) => alterar({ atras })} />
          <Chave rotulo="Travar no lugar" ligada={!!atual.travada} aoMudar={(travada) => alterar({ travada })} />
        </div>
      )}
    </>
  );
}
