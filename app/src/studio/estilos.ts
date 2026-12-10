// Modelos com direção de arte. Posições pensadas para 4:5 (1080 × 1350); `adaptarAoFormato` ajusta as outras.
// As peças 3D marcam o lugar do assunto: troque pela sua foto recortada (aba Camadas).
import { ELEMENTOS, type Acabamento, type Elemento } from "./elementos";
import { type Modelo } from "./modelos";
import { FORMATOS, MAXIMO_DE_CAMADAS, type Camada, type CamadaDeElemento, type CamadaDeForma, type CamadaDeTexto, type Formato, type Slide } from "./opcoes";

export type Paleta = { nome: string; claro: string; escuro: string };
export type Estilo = Modelo & { grupo: "estilo" | "impacto"; paletas: Paleta[]; montar: (paleta?: Paleta) => Slide[] };

type Parte = Partial<Slide> & { titulo: string };

const base = () => ({ id: crypto.randomUUID(), giro: 0, opacidade: 100, sombra: 0, atras: true });

const forma = (f: CamadaDeForma["forma"], x: number, y: number, w: number, h = w, extra: Partial<CamadaDeForma> = {}): CamadaDeForma =>
  ({ ...base(), tipo: "forma", forma: f, x, y, w, h, cor: "marca", raio: 0, ...extra });

const peca = (elemento: Elemento, acabamento: Acabamento, x: number, y: number, tamanho: number, extra: Partial<CamadaDeElemento> = {}): CamadaDeElemento =>
  ({ ...base(), tipo: "elemento", elemento, acabamento, x, y, w: tamanho, h: tamanho, sombra: 45, ...extra });

const escrito = (texto: string, x: number, y: number, w: number, extra: Partial<CamadaDeTexto> = {}): CamadaDeTexto =>
  ({ ...base(), tipo: "texto", x, y, w, h: 40, texto, fonte: "moderna", tamanho: 34, peso: 700, cor: "#ffffff", alinhar: "center", atras: false, ...extra });

const etiqueta = (texto: string, x: number, y: number, w: number, extra: Partial<CamadaDeTexto> = {}) => escrito(texto, x, y, w, { caixa: "marca", ...extra });

const estrela = (x: number, y: number, tamanho: number, cor = "#ffffff") => forma("brilho", x, y, tamanho, tamanho, { cor, atras: false });

function montar(partes: Parte[], comum: Partial<Slide>): Slide[] {
  return partes.map((p) => ({ chamada: "", sub: "", cta: "", fundo: "liso", layout: "topo", ...comum, ...p }));
}

const criar = (grupo: Estilo["grupo"], nome: string, descricao: string, paletas: Paleta[], fazer: (p: Paleta) => Slide[]): Estilo => ({
  grupo,
  nome,
  descricao,
  paletas,
  slides: [],
  montar: (paleta) => fazer(paleta ?? paletas[0]),
});

// Editorial: cara de revista.
const editorial = criar(
  "estilo",
  "Editorial",
  "Cara de revista: serifa grande, respiro e linhas finas.",
  [{ nome: "Papel", claro: "#F2EDE3", escuro: "#1D1B18" }, { nome: "Rosé", claro: "#F7E7E3", escuro: "#3B1F27" }],
  (p) => {
    const linha = (y: number, noEscuro = false) => forma("retangulo", 96, y, 888, 2, { cor: noEscuro ? p.claro : p.escuro, opacidade: 45 });
    return montar(
      [
        { chamada: "Edição 01", titulo: "A arte de *vender* sem gritar", layout: "capa", camadas: [linha(190), forma("arco", 240, 700, 600, 490), peca("megaphone", "premium", 310, 720, 460)] },
        { chamada: "01", titulo: "Comece pela pergunta de quem compra", sub: "Anote as três dúvidas que mais chegam antes de uma venda.", layout: "numero", camadas: [linha(190), peca("chat-bubble", "premium", 610, 240, 360, { giro: 8 })] },
        { chamada: "Para guardar", titulo: "Quem explica bem, *convence* sem esforço.", corFundo: p.escuro, layout: "citacao", italico: true, camadas: [linha(190, true), linha(1180, true)] },
        { chamada: "Na prática", titulo: "Mostre o processo, não só o resultado", sub: "Bastidor dá confiança: a pessoa vê como o trabalho é feito.", camadas: [linha(190), forma("arco", 96, 740, 420, 450, { cor: p.escuro }), peca("camera", "premium", 110, 800, 390), escrito("Um dia comum de trabalho, visto de perto.", 570, 1080, 410, { cor: p.escuro, fonte: "editorial", tamanho: 32, peso: 500, alinhar: "left" })] },
        { chamada: "02", titulo: "Um assunto por publicação", sub: "Quem tenta dizer tudo não é lembrado por nada.", layout: "numero", corFundo: p.escuro, camadas: [linha(190, true), peca("target", "premium", 600, 230, 380)] },
        { chamada: "Resumo", titulo: "Pergunta, processo e foco", sub: "Três escolhas que deixam o conteúdo com a sua cara.", layout: "destaque", camadas: [linha(190), peca("bookmark", "premium", 330, 760, 420, { giro: -10 })] },
        { chamada: "Até a próxima", titulo: "Salve para *consultar* depois", cta: "Salvar publicação", layout: "centro", camadas: [linha(190), linha(1180)] },
      ],
      { corFundo: p.claro, fonteTitulo: "editorial", fonteTexto: "elegante", pesoTitulo: 500, botao: "linha", granulado: true, cabecalho: { mostrar: true, texto: "Caderno de ideias" } },
    );
  },
);

// Brutalismo: blocos chapados, bordas e sombra dura.
const brutalismo = criar(
  "estilo",
  "Brutalismo",
  "Blocos chapados, bordas pretas e letras enormes.",
  [{ nome: "Amarelo", claro: "#F6E24B", escuro: "#141414" }, { nome: "Cru", claro: "#ECE8DC", escuro: "#16213A" }],
  (p) => {
    const duro = { borda: { cor: "#111111", largura: 8 }, sombraDura: true, sombra: 60 };
    const bloco = (x: number, y: number, w: number, h: number, extra: Partial<CamadaDeForma> = {}) => forma("retangulo", x, y, w, h, { ...duro, ...extra });
    const selo = (texto: string, x: number, y: number, w: number, giro = 0) => etiqueta(texto, x, y, w, { ...duro, borda: { cor: "#111111", largura: 6 }, fonte: "pesada", tamanho: 44, giro });
    const objeto = (e: Elemento, x: number, y: number, t: number, giro = 0) => peca(e, "color", x, y, t, { giro, sombraDura: true, sombra: 55 });
    const noEscuro = { corFundo: p.escuro, moldura: { cor: p.claro, largura: 12, recuo: 28 } };
    return montar(
      [
        { titulo: "Pare de postar *no escuro*", sub: "Arraste e monte um plano simples.", camadas: [bloco(150, 770, 780, 400), objeto("megaphone", 300, 710, 480, -8), selo("LEIA ISTO", 660, 1110, 260, -4)] },
        { chamada: "Passo 1", titulo: "Escolha *um* público", sub: "Falar com todo mundo é falar com ninguém.", ...noEscuro, camadas: [objeto("target", 520, 740, 450, 6), selo("FOCO", 140, 1040, 270, -5)] },
        { chamada: "Passo 2", titulo: "Defina *três* temas", sub: "Repita os três. Repetição vira lembrança.", camadas: [selo("DÚVIDAS", 96, 800, 330, -3), selo("BASTIDOR", 270, 920, 360, 2), selo("OFERTA", 130, 1045, 300, -2), objeto("puzzle", 610, 780, 380, 10)] },
        { titulo: "Feito é melhor que *perfeito*", layout: "base", gigante: { texto: "FEITO", contorno: true }, ...noEscuro },
        { chamada: "Passo 3", titulo: "Marque no *calendário*", sub: "Dia certo para criar, dia certo para publicar.", camadas: [bloco(480, 750, 500, 420), objeto("calender", 510, 735, 440, -6)] },
        { chamada: "Erro comum", titulo: "Mudar tudo a *cada semana*", sub: "Dê tempo para o público reconhecer você.", ...noEscuro, camadas: [objeto("clock", 300, 740, 460), selo("CALMA", 700, 760, 250, 8)] },
        { titulo: "Salve e *comece*", cta: "SALVAR AGORA", layout: "centro", camadas: [objeto("rocket", 340, 170, 400), estrela(840, 940, 120, "#111111")] },
      ],
      { corFundo: p.claro, fonteTitulo: "pesada", fonteTexto: "geometrica", caixaAlta: true, marcaTexto: true, botao: "bloco", moldura: { cor: "#111111", largura: 12, recuo: 28 } },
    );
  },
);

// Colagem: papel, fita, adesivos e rabiscos.
const colagem = criar(
  "estilo",
  "Colagem retrô",
  "Recortes com contorno, fita adesiva e rabiscos à mão.",
  [{ nome: "Kraft", claro: "#D8C3A0", escuro: "#2F4033" }, { nome: "Céu", claro: "#C3DAE8", escuro: "#8E2F1F" }],
  (p) => {
    const papel = (x: number, y: number, w: number, h: number, giro = 0) => forma("rasgado", x, y, w, h, { cor: "#FBF7EC", giro, sombra: 35 });
    const fita = (x: number, y: number, giro: number) => forma("fita", x, y, 210, 62, { cor: "#F4E7A1", opacidade: 82, giro, atras: false });
    const adesivo = (e: Elemento, x: number, y: number, t: number, giro = 0) => peca(e, "color", x, y, t, { giro, adesivo: true });
    const seta = (x: number, y: number, giro: number, cor: string) => forma("seta", x, y, 170, 150, { cor, giro, atras: false });
    const noEscuro = { corFundo: p.escuro };
    const tinta = "#2B2118";
    return montar(
      [
        { titulo: "Diário de quem *cria*", sub: "O que ninguém conta sobre ter um negócio pequeno.", layout: "capa", camadas: [papel(190, 710, 700, 470, -3), adesivo("notebook", 300, 730, 460, 7), fita(160, 700, -32), fita(720, 1130, -28), seta(80, 640, 20, tinta)] },
        { chamada: "nota 1", titulo: "Ideia boa se *anota* na hora", sub: "Depois você escolhe o que vira publicação.", camadas: [papel(500, 760, 480, 420, 4), adesivo("pencil", 540, 780, 380, -8), fita(650, 735, 6)] },
        { chamada: "nota 2", titulo: "Mostre o *bastidor*", sub: "O processo é a parte que ninguém consegue copiar.", ...noEscuro, camadas: [papel(150, 760, 780, 420, 2), adesivo("camera", 200, 770, 400, -10), adesivo("takeaway-cup", 640, 830, 300, 12), fita(120, 750, -40)] },
        { chamada: "lembrete", titulo: "Responder também é *conteúdo*", sub: "Uma pergunta recebida hoje é o post de amanhã.", camadas: [papel(230, 790, 620, 390, -2), adesivo("chat", 330, 770, 420), forma("rabisco", 250, 760, 580, 430, { cor: tinta, atras: false })] },
        { chamada: "nota 3", titulo: "Descansar faz parte do *plano*", sub: "Deixe a semana seguinte pronta antes de parar.", ...noEscuro, camadas: [adesivo("tea-cup", 330, 730, 440, -6), seta(780, 700, 55, "#FBF7EC")] },
        { chamada: "para colar na parede", titulo: "Anote, mostre, *responda*", layout: "centro", camadas: [fita(90, 230, -28), fita(780, 190, 24), adesivo("star", 760, 950, 240, 12), adesivo("heart", 90, 920, 230, -14)] },
        { titulo: "Guarde esta *página*", cta: "Salvar no perfil", layout: "centro", camadas: [adesivo("bookmark", 350, 160, 380, -9), fita(430, 150, -6), seta(150, 860, -20, tinta)] },
      ],
      { corFundo: p.claro, fonteTitulo: "marcador", fonteTexto: "amigavel", marcaTexto: true, granulado: true },
    );
  },
);

// Minimalista premium: pouco elemento, muito espaço.
const minimalista = criar(
  "estilo",
  "Minimalista premium",
  "Tons neutros, serifa leve, arcos e muito espaço.",
  [{ nome: "Areia", claro: "#EFE9E0", escuro: "#2B2724" }, { nome: "Gelo", claro: "#F3F4F6", escuro: "#14202E" }],
  (p) => {
    const filete = (noEscuro = false) => ({ cor: noEscuro ? p.claro : p.escuro, largura: 2, recuo: 40 });
    const arco = (x: number, y: number, w: number, h: number, cor: string) => forma("arco", x, y, w, h, { cor });
    const objeto = (e: Elemento, x: number, y: number, t: number) => peca(e, "clay", x, y, t, { tingir: true, sombra: 30 });
    const noEscuro = { corFundo: p.escuro, moldura: filete(true) };
    return montar(
      [
        { chamada: "Guia breve", titulo: "Cuidado em *cada detalhe*", layout: "capa", camadas: [arco(290, 640, 500, 550, p.escuro), objeto("sphere", 360, 760, 360)] },
        { chamada: "Um", titulo: "Escutar vem primeiro", sub: "Cada atendimento começa entendendo o que a pessoa precisa.", layout: "base", camadas: [arco(590, 190, 390, 520, p.escuro), objeto("headphone", 620, 320, 330)] },
        { chamada: "Dois", titulo: "Explicar com *clareza*", sub: "Sem termos difíceis. A decisão fica mais tranquila.", layout: "base", ...noEscuro, camadas: [arco(96, 190, 390, 520, p.claro), objeto("bulb", 130, 320, 330)] },
        { chamada: "Três", titulo: "Acompanhar depois", sub: "O cuidado continua quando o serviço termina.", layout: "base", camadas: [arco(345, 190, 390, 520, p.escuro), objeto("tick", 375, 320, 330)] },
        { titulo: "Menos pressa, *mais atenção*.", layout: "citacao", italico: true, ...noEscuro },
        { chamada: "Como funciona", titulo: "Conversa, proposta e agenda", sub: "Você sabe cada passo antes de começar.", layout: "topo", camadas: [arco(96, 800, 270, 390, p.escuro), arco(405, 740, 270, 450, "marca"), arco(714, 680, 270, 510, p.escuro)] },
        { titulo: "Vamos *conversar?*", cta: "Agendar horário", layout: "centro", camadas: [arco(390, 150, 300, 330, p.escuro), objeto("calender", 420, 210, 240)] },
      ],
      { corFundo: p.claro, fonteTitulo: "classica", fonteTexto: "moderna", pesoTitulo: 500, botao: "linha", moldura: filete() },
    );
  },
);

const noite = { fundo: "noite", granulado: true } as const;

export const ESTILOS: Estilo[] = [
  editorial,
  brutalismo,
  colagem,
  minimalista,
  criar("impacto", "Impacto", "Título gigante em maiúsculas, para parar a rolagem.", [], () =>
    montar(
      [
        { titulo: "Não venda só *produtos*", sub: "Arraste e veja o que fazer no lugar.", camadas: [forma("anel", 480, 660, 560, 560, { giro: -24, sombra: 60 }), peca("megaphone", "premium", 270, 660, 540), estrela(150, 920, 80)] },
        { titulo: "Venda *soluções*", layout: "centro", camadas: [peca("bulb", "premium", 700, 190, 300, { giro: 14 }), etiqueta("Veja como", 400, 960, 280), estrela(140, 330, 90)] },
        { titulo: "Fale do *problema* antes da oferta", fundo: "papel", sub: "Quem se reconhece no problema presta atenção na solução.", camadas: [peca("zoom", "color", 520, 720, 470, { giro: -8 })] },
        { titulo: "O que a pessoa *perde* ao deixar para depois?", layout: "centro", gigante: { texto: "PERDE", contorno: true } },
        { titulo: "Foi *útil?*", layout: "centro", cta: "Salve este post", camadas: [peca("thumb-up", "premium", 360, 130, 360), estrela(780, 380, 90)] },
      ],
      { ...noite, caixaAlta: true, fonteTitulo: "impacto", cabecalho: { mostrar: true, texto: "Conteúdo que vale guardar" } },
    )),
  criar("impacto", "Objeto em destaque", "Um objeto no centro conta a história.", [], () =>
    montar(
      [
        { chamada: "Tráfego", titulo: "*Orgânico* ou pago?", sub: "Onde investir primeiro.", layout: "capa", camadas: [peca("money-bag", "premium", 290, 700, 500), forma("anel", 140, 920, 800, 200, { giro: -12, atras: false, opacidade: 75 }), estrela(860, 640, 70)] },
        { chamada: "No marketing", titulo: "A *psicologia* das cores", layout: "capa", fundo: "papel", gigante: { texto: "COR/EM FOCO", contorno: false }, camadas: [peca("color-palette", "color", 280, 640, 520)] },
        { chamada: "Postar sem estratégia", titulo: "é estar *perdido*", sub: "Defina para quem e para quê.", layout: "capa", camadas: [forma("anel", 250, 640, 580, 580, { sombra: 60 }), peca("target", "color", 340, 730, 400)] },
        { chamada: "Nosso", titulo: "*diferencial*", layout: "capa", camadas: [peca("trophy", "premium", 300, 540, 480), etiqueta("Estratégia", 190, 1110, 300), etiqueta("Conteúdo", 590, 1110, 300)] },
        { titulo: "Agenda *aberta*", layout: "centro", cta: "Contrate agora", caixaAlta: true, gigante: { texto: "VAGAS", contorno: true } },
      ],
      { ...noite, fonteTitulo: "geometrica" },
    )),
  criar("impacto", "Tecnologia", "Claro e escuro alternados, com etiquetas.", [], () =>
    montar(
      [
        { titulo: "Tire sua ideia *do papel*", sub: "Soluções digitais para o seu negócio crescer.", camadas: [forma("anel", 480, 720, 500, 500, { giro: 20, sombra: 60 }), peca("rocket", "gradient", 500, 700, 480), etiqueta("Vamos começar", 120, 1110, 340)] },
        { titulo: "Soluções para um amanhã *mais simples*", sub: "Automatize o que se repete.", fundo: "papel", camadas: [peca("setting", "gradient", 520, 720, 460), forma("brilho", 860, 640, 100)] },
        { titulo: "Seus dados *protegidos*", sub: "Cuidado desde o primeiro dia.", camadas: [peca("sheild", "gradient", 470, 650, 460), etiqueta("Cópias de segurança", 120, 1110, 400), etiqueta("Acesso seguro", 610, 1110, 320)] },
        { titulo: "Automatize, simplifique, *avance*", sub: "Menos tarefa manual, mais tempo para atender.", fundo: "papel", camadas: [peca("computer", "gradient", 290, 700, 500)] },
        { titulo: "Vamos *conversar?*", layout: "centro", cta: "Enviar mensagem", camadas: [peca("chat", "gradient", 370, 140, 340), estrela(190, 920, 70)] },
      ],
      { ...noite, fonteTitulo: "geometrica", cabecalho: { mostrar: true, texto: "Tecnologia sem complicação" } },
    )),
  criar("impacto", "Produto", "Vitrine para loja, com chamada para o pedido.", [], () =>
    montar(
      [
        { titulo: "Ofertas *da semana*", sub: "Em itens selecionados.", layout: "capa", camadas: [peca("bag", "color", 280, 580, 520), etiqueta("Ver ofertas", 390, 1120, 300)] },
        { titulo: "Escolha o *seu*", sub: "Em um só lugar.", layout: "capa", fundo: "papel", camadas: [forma("retangulo", 190, 930, 700, 230, { raio: 40, sombra: 50 }), peca("gift", "color", 330, 590, 420)] },
        { chamada: "Destaque", titulo: "Feito para o *dia a dia*", sub: "Escreva três vantagens, uma em cada etiqueta.", camadas: [peca("headphone", "premium", 500, 660, 480), etiqueta("Vantagem um", 120, 880, 320), etiqueta("Vantagem dois", 120, 980, 320), etiqueta("Vantagem três", 120, 1080, 320)] },
        { chamada: "Condições", titulo: "Parcele no *cartão*", sub: "Confira as regras antes de publicar.", layout: "capa", fundo: "papel", gigante: { texto: "12X", contorno: false }, camadas: [peca("card", "premium", 330, 760, 420, { giro: -12 })] },
        { titulo: "Peça o *seu*", layout: "centro", cta: "Fazer pedido", camadas: [peca("takeaway-cup", "color", 370, 140, 340)] },
      ],
      { ...noite, fonteTitulo: "geometrica" },
    )),
];

// Veste um carrossel que já existe com outro estilo, sem mexer nos textos nem nas fotos da pessoa.
export function aplicarEstilo(slides: Slide[], estilo: Estilo, paleta?: Paleta): Slide[] {
  const modelo = estilo.montar(paleta);
  const meio = modelo.slice(1, -1);
  return slides.map((atual, i) => {
    const molde = structuredClone(i === 0 ? modelo[0] : i === slides.length - 1 ? modelo[modelo.length - 1] : meio[(i - 1) % meio.length]);
    const fotos = (atual.camadas ?? []).filter((c) => c.tipo === "foto");
    // Textos soltos e palavra gigante do modelo são exemplos: não entram no conteúdo de ninguém.
    const enfeites = (molde.camadas ?? []).filter((c) => c.tipo !== "texto" && !(fotos.length && c.tipo === "elemento"));
    const comFundo = atual.fundo === "imagem" && atual.imagem;
    return {
      ...molde,
      ...(comFundo ? { fundo: "imagem" as const, imagem: atual.imagem, veu: atual.veu, corFundo: undefined } : {}),
      chamada: atual.chamada,
      titulo: atual.titulo,
      sub: atual.sub,
      cta: atual.cta,
      layout: molde.layout === "numero" && !atual.chamada ? "base" : molde.layout,
      rodape: atual.rodape,
      gigante: undefined,
      camadas: [...enfeites, ...fotos].slice(0, MAXIMO_DE_CAMADAS),
    };
  });
}

const palavras = (texto: string): string[] => texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().match(/[a-z]{4,}/g) ?? [];
const DE_RESERVA: Elemento[] = ["bulb", "target", "star", "bookmark", "megaphone", "zoom", "chat", "tick"];

// Num mês gerado, a peça da capa acompanha o assunto; sem palavra em comum, vai alternando.
export function variarCapa(slides: Slide[], tema: string, vez: number): Slide[] {
  const doTema = palavras(tema);
  const achado = (Object.keys(ELEMENTOS) as Elemento[]).find((e) => palavras(ELEMENTOS[e].join(" ")).some((p) => doTema.includes(p)));
  const elemento = achado ?? DE_RESERVA[vez % DE_RESERVA.length];
  const [capa, ...resto] = slides;
  let trocou = false;
  const camadas = capa.camadas?.map((c) => {
    if (trocou || c.tipo !== "elemento") return c;
    trocou = true;
    return { ...c, elemento };
  });
  return [{ ...capa, camadas }, ...resto];
}

// Ao trocar de formato, as camadas acompanham a área útil (entre o topo e a base) e encolhem no quadrado.
export function adaptarAoFormato(slides: Slide[], de: Formato, para: Formato): Slide[] {
  const antes = FORMATOS[de];
  const depois = FORMATOS[para];
  if (antes.altura === depois.altura) return slides;
  const util = (f: (typeof FORMATOS)[Formato]) => f.altura - f.topo - f.base;
  const encolher = (f: (typeof FORMATOS)[Formato]) => Math.min(1, util(f) / util(FORMATOS.retrato));
  const k = encolher(depois) / encolher(antes);
  const ajustar = (c: Camada): Camada => {
    const w = Math.round(Math.max(10, c.w * k));
    const h = Math.round(Math.max(2, c.h * k));
    const meio = depois.topo + ((c.y + c.h / 2 - antes.topo) * util(depois)) / util(antes);
    // Linha fina é moldura de cabeçalho ou rodapé: mantém a distância da borda mais próxima.
    const linha = c.tipo === "forma" && c.h <= 4;
    const y = !linha ? meio - h / 2 : c.y < antes.altura / 2 ? c.y - antes.topo + depois.topo : depois.altura - depois.base - (antes.altura - antes.base - c.y);
    const novo = { ...c, w, h, x: Math.round(c.x + (c.w - w) / 2), y: Math.round(y) };
    return novo.tipo === "texto" ? { ...novo, tamanho: Math.round(Math.min(320, Math.max(12, novo.tamanho * k))) } : novo;
  };
  return slides.map((s) => (s.camadas ? { ...s, camadas: s.camadas.map(ajustar) } : s));
}
