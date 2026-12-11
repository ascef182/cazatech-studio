// Estilos para quem cria conteúdo. As fotos são exemplos: dois cliques trocam pela sua.
import { criar, escrito, exemplo, forma, montar, recorte, social, type Estilo, type Paleta } from "./estilos-base";

const semRodape = { mostrar: false, texto: "" };

// Manchete: uma palavra enorme atrás da pessoa. Na paleta, `claro` é o fundo e `escuro` é a letra.
const manchete = criar(
  "criadores",
  "Manchete",
  "Uma palavra gigante atrás de você, como capa de revista.",
  [{ nome: "Claro", claro: "#F2EFE9", escuro: "#141414" }, { nome: "Escuro", claro: "#0F0E12", escuro: "#F2EFE9" }],
  (p: Paleta) => {
    const palavra = (texto: string, y = 27) => ({ texto, contorno: false, fonte: "condensada" as const, y, cor: "marca" });
    const apoio = () => forma("degrade", 0, 760, 1080, 590, { cor: p.claro });
    const inverso = { corFundo: p.escuro, corTexto: p.claro };
    // O título cobre o tronco, nunca o rosto.
    const pessoa = (...[nome, x, y, w, h]: Parameters<typeof recorte>) => recorte(nome, x, y, w, h, { textoSobre: 45 });
    return montar(
      [
        { titulo: "Não é sobre postar. É sobre *decidir*.", layout: "base", gigante: palavra("CONTEÚDO"), camadas: [pessoa("sorriso", 190, 250, 700, 920), apoio()] },
        { chamada: "Passo 1", titulo: "Ideia sem *registro* some", sub: "Anote na hora. Escolha depois.", layout: "base", gigante: palavra("IDEIA", 31), camadas: [pessoa("camera", 180, 300, 720, 800), apoio()] },
        { chamada: "02", titulo: "Um tema, três *ângulos*", sub: "Dúvida, bastidor e exemplo.", layout: "numero", camadas: [social("notificacao", 96, 190, 620, 112, "@cliente salvou o seu post\nagora"), social("notificacao", 364, 320, 620, 112, "@cliente compartilhou\nhá 2 min", { atras: false }), social("balao", 96, 450, 500, 106, "Mensagem\nAdorei essa dica!", { cor: "#25a35a" })] },
        { chamada: "Passo 3", titulo: "Mostre quem *faz*", sub: "Gente confia em gente.", layout: "base", gigante: palavra("BASTIDOR"), camadas: [pessoa("notebook", 220, 260, 660, 880), apoio()] },
        { titulo: "Quem não *aparece*, não é lembrado.", layout: "citacao", italico: false, ...inverso },
        { chamada: "Passo 4", titulo: "Repita o que *funcionou*", sub: "Formato bom merece segunda vez.", layout: "base", gigante: palavra("ROTINA"), camadas: [pessoa("oculos", 140, 300, 800, 820), apoio(), social("nota", 730, 640, 240, 180, "Postar\nsem plano", { cor: "#f6e58d", giro: 6 })] },
        { titulo: "Salve e *comece* hoje", cta: "Salvar post", layout: "centro", gigante: { texto: "AGORA", contorno: true, fonte: "condensada", y: 28 } },
      ],
      { corFundo: p.claro, corTexto: p.escuro, fonteTitulo: "geometrica", fonteDestaque: "display", textura: "trama", cabecalho: { mostrar: true, texto: "Conteúdo / Estratégia", estilo: "tres" } },
    );
  },
);

// Colagem: papel amassado, pessoa com contorno de adesivo e etiquetas.
const colagemCriador = criar(
  "criadores",
  "Colagem criador",
  "Papel amassado, tarjas fortes, adesivos e selo redondo.",
  [{ nome: "Papel branco", claro: "#EDEBE6", escuro: "#141414" }, { nome: "Papel preto", claro: "#18171B", escuro: "#F1EFEA" }],
  (p: Paleta) => {
    const pessoa = (nome: Parameters<typeof recorte>[0], x: number, y: number, w: number, h: number, pb = true) => recorte(nome, x, y, w, h, { adesivo: true, sombra: 35, filtro: pb ? "granulado" : undefined });
    const tira = (texto: string, x: number, y: number, w: number, giro: number) => escrito(texto, x, y, w, { fonte: "marcador", tamanho: 40, peso: 500, caixa: "marca", giro });
    const fita = (x: number, y: number, giro: number) => forma("fita", x, y, 210, 62, { cor: "#F4E7A1", opacidade: 82, giro, atras: false });
    return montar(
      [
        { titulo: "Tudo que criei *essa semana*", layout: "capa", rodape: semRodape, camadas: [pessoa("camera", 200, 640, 700, 710, false), social("selo", 40, 700, 310, 310, "seu tempo de volta\nCRIAR\nMAIS", { cor: "#c8f24e" }), tira("na semana passada", 520, 1170, 480, -5)] },
        { chamada: "Verdade", titulo: "Comece pelo que *incomoda*", layout: "topo", rodape: semRodape, camadas: [pessoa("oculos", 150, 660, 800, 690), tira("será mesmo?", 60, 700, 360, -8), tira("pensa nisso", 700, 880, 330, 6)] },
        { titulo: "Seu perfil fala *por você*", layout: "topo", rodape: semRodape, camadas: [social("celular", 320, 590, 440, 900, "Se alguém indica o seu trabalho, a primeira coisa é olhar o seu perfil.", { giro: -4 }), fita(250, 600, -34), fita(640, 590, 28)] },
        { chamada: "Bastidor", titulo: "Mostre o *processo*", layout: "topo", rodape: semRodape, camadas: [pessoa("notebook", 220, 620, 660, 730, false), forma("seta", 70, 640, 200, 180, { cor: "marca", atras: false }), social("codigo", 780, 1180, 220, 100, "7 891234 567890", { giro: -6 })] },
        { titulo: "Feito é melhor que *engavetado*", layout: "centro", gigante: { texto: "FEITO", contorno: true, fonte: "pesada", y: 24 }, camadas: [tira("publica hoje", 120, 960, 360, -5), tira("ajusta depois", 590, 1040, 380, 4)] },
        { chamada: "Sem medo", titulo: "Repita até *grudar*", layout: "topo", rodape: semRodape, camadas: [pessoa("fones", 90, 680, 900, 670), social("nota", 760, 620, 240, 180, "De novo\ne de novo", { cor: "#f6e58d", giro: 8 })] },
        { titulo: "Salva *isso* aqui", cta: "SALVAR", layout: "centro", camadas: [social("selo", 380, 150, 320, 320, "guarde para depois\nSALVE", { cor: "#c8f24e" }), tira("vai precisar", 340, 1000, 400, -4)] },
      ],
      { corFundo: p.claro, corTexto: p.escuro, fonteTitulo: "pesada", fonteTexto: "geometrica", caixaAlta: true, marcaTexto: true, textura: "amassado", granulado: true, botao: "bloco" },
    );
  },
);

// Bastidor: foto inteira escurecida e letras misturadas.
const bastidor = criar("criadores", "Bastidor", "Sua foto na tela inteira, com letras finas e serifa.", [], () => {
  const fundo = (nome: Parameters<typeof exemplo>[0], focoDoFundo = 50, veu = 42) => ({ imagem: exemplo(nome), focoDoFundo, veu });
  const arraste = () => social("arraste", 380, 1130, 320, 62, "Arraste", { sombra: 0 });
  return montar(
    [
      { titulo: "O seu feed *mostra* o que você faz?", layout: "topo", rodape: semRodape, ...fundo("cafe", 72, 35), camadas: [arraste()] },
      { chamada: "Olha de perto", titulo: "Todo mundo posta. Poucos *contam* uma história.", layout: "base", ...fundo("camera") },
      { chamada: "Antes de gravar", titulo: "Planeje *antes* de ligar a câmera", sub: "Três frases bastam: gancho, prova e convite.", layout: "base", ...fundo("notebook", 50, 62) },
      { chamada: "Cenário", titulo: "O seu canto já é *conteúdo*", sub: "Luz da janela e um fundo limpo resolvem.", layout: "base", ...fundo("sala", 50, 55) },
      { chamada: "Formato", titulo: "Teste um jeito *novo* por semana", layout: "base", ...fundo("fones", 62) },
      { chamada: "Rosto", titulo: "Aparecer cria *confiança*", sub: "Não precisa ser perfeito. Precisa ser você.", layout: "base", ...fundo("sorriso", 50, 52) },
      { titulo: "Leia a *legenda*", cta: "Salvar para depois", layout: "centro", ...fundo("cafe", 25, 70) },
    ],
    { fundo: "imagem", fonteTitulo: "moderna", pesoTitulo: 300, fonteDestaque: "display", sombraTexto: true, granulado: true, cabecalho: { mostrar: true, texto: "Bastidor / Processo", estilo: "pilulas" } },
  );
});

// Social: notificações, balões e barra de vidro.
const redes = criar(
  "criadores",
  "Social",
  "Notificações flutuando, luz na pessoa e barra de vidro.",
  [{ nome: "Noite", claro: "#131117", escuro: "#FFFFFF" }, { nome: "Grafite", claro: "#4A4852", escuro: "#FFFFFF" }],
  (p: Paleta) => {
    const pessoa = (nome: Parameters<typeof recorte>[0], x: number, y: number, w: number, h: number) => recorte(nome, x, y, w, h, { brilho: 75 });
    const aviso = (texto: string, x: number, y: number, w = 470) => social("notificacao", x, y, w, 96, texto);
    const barra = () => social("barra", 70, 1196, 940, 100, "Seu nome\nLink na bio\nSalve o post");
    return montar(
      [
        { titulo: "Hoje eu não quero *te vender* nada", layout: "capa", rodape: semRodape, camadas: [pessoa("oculos", 140, 600, 800, 750), aviso("@cliente seguiu você\nagora", 40, 720, 420), barra()] },
        { titulo: "Marca forte começa na *conversa*", layout: "capa", rodape: semRodape, camadas: [pessoa("sorriso", 220, 600, 650, 750), aviso("@cliente quer falar com você\nagora", 40, 760), aviso("@cliente salvou o post\nhá 5 min", 570, 960, 460), barra()] },
        { chamada: "Caixa de entrada", titulo: "Perguntas que *chegam* toda semana", layout: "topo", camadas: [social("balao", 96, 680, 640, 120, "Mensagem\nQuanto tempo leva?", { cor: "#25a35a" }), social("balao", 344, 830, 640, 120, "Mensagem\nVocê atende on-line?", { cor: "#25a35a" }), social("balao", 96, 980, 640, 120, "Mensagem\nComo funciona?", { cor: "#25a35a" })] },
        { chamada: "Dica", titulo: "Responda com *conteúdo*", layout: "capa", rodape: semRodape, camadas: [pessoa("notebook", 220, 590, 660, 760), aviso("Nova ideia anotada\nagora", 560, 780, 440), barra()] },
        { titulo: "Quem *conversa* cria vínculo.", layout: "citacao" },
        { chamada: "Guarde", titulo: "Deixe a resposta *pronta*", layout: "topo", camadas: [social("celular", 330, 640, 420, 860, "Boa pergunta! Fiz um post só sobre isso.", { giro: 3 })] },
        { titulo: "Me chama no *direct*", cta: "Enviar mensagem", layout: "centro", rodape: semRodape, camadas: [aviso("@voce respondeu\nagora", 305, 270), barra()] },
      ],
      { corFundo: p.claro, corTexto: p.escuro, fonteTitulo: "moderna", pesoTitulo: 300, fonteDestaque: "moderna", granulado: true, cabecalho: { mostrar: true, texto: "Marca / Social", estilo: "tres" } },
    );
  },
);

export const CRIADORES: Estilo[] = [manchete, colagemCriador, bastidor, redes];
