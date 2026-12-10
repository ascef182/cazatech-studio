// Modelos prontos para clínicas e imobiliárias. Textos sem promessa de resultado.
import { criar, exemplo, foto, forma, montar, recorte, social, type Estilo, type Paleta } from "./estilos-base";

const semRodape = { mostrar: false, texto: "" };

// Clínica: tons suaves, arcos e serifa.
const clinica = criar(
  "nichos",
  "Clínica",
  "Para clínicas e consultórios: tons suaves, arcos e serifa.",
  [{ nome: "Nude", claro: "#F6EEE9", escuro: "#4A332C" }, { nome: "Sálvia", claro: "#EDF1EC", escuro: "#23392F" }],
  (p: Paleta) => {
    const claro = { corFundo: p.claro, corTexto: p.escuro };
    const escuro = { corFundo: p.escuro, corTexto: p.claro, moldura: { cor: p.claro, largura: 2, recuo: 36 } };
    const arco = (x: number, y: number, w: number, h: number) => forma("arco", x, y, w, h, { cor: "marca", opacidade: 28 });
    const emArco = (nome: Parameters<typeof foto>[0], x: number, y: number, w: number, h: number) => foto(nome, x, y, w, h, { mascara: "arco" });
    return montar(
      [
        { chamada: "Avaliação", titulo: "Cuidado que começa na *escuta*", layout: "capa", rodape: semRodape, camadas: [arco(190, 640, 700, 760), recorte("saude", 240, 660, 600, 690)] },
        { chamada: "Primeiro passo", titulo: "Conte a sua *rotina*", sub: "O que você usa hoje ajuda a orientar o atendimento.", layout: "base", camadas: [arco(250, 150, 580, 660), emArco("creme", 280, 190, 520, 620)] },
        { chamada: "Segundo passo", titulo: "Tire todas as *dúvidas*", sub: "Anote antes para não esquecer na hora.", layout: "base", camadas: [arco(250, 150, 580, 660), emArco("sorriso", 280, 190, 520, 620)] },
        { chamada: "Terceiro passo", titulo: "Combine o *acompanhamento*", sub: "Você sabe o que fazer em casa e quando voltar.", layout: "base", camadas: [arco(96, 190, 420, 560), emArco("sala-quente", 120, 220, 372, 530), emArco("creme", 560, 330, 420, 420)] },
        { titulo: "Cada pele tem o *seu tempo*.", layout: "citacao", italico: true, ...escuro },
        { chamada: "Antes de vir", titulo: "O que levar na primeira visita", sub: "Exames recentes, lista do que usa e suas perguntas.", layout: "topo", camadas: [emArco("creme", 96, 800, 270, 390), emArco("sorriso", 405, 740, 270, 450), emArco("sala-quente", 714, 680, 270, 510)] },
        { titulo: "Agende sua *avaliação*", cta: "Chamar no WhatsApp", layout: "centro", rodape: semRodape, ...escuro, camadas: [emArco("sala-quente", 390, 110, 300, 360)] },
      ],
      { ...claro, fonteTitulo: "classica", fonteTexto: "moderna", pesoTitulo: 500, fonteDestaque: "display", botao: "pilula" },
    );
  },
);

// Imobiliária: foto grande, corte na diagonal e ficha do imóvel.
const imobiliaria = criar(
  "nichos",
  "Imobiliária",
  "Para imóveis: foto grande, corte na diagonal e ficha com metragem e quartos.",
  [{ nome: "Marinho", claro: "#F3F0E9", escuro: "#10233F" }, { nome: "Grafite", claro: "#F4F4F2", escuro: "#1C1D21" }],
  (p: Paleta) => {
    const escuro = { corFundo: p.escuro, corTexto: "#FFFFFF" };
    const diagonal = (y: number) => [
      forma("retangulo", -120, y - 18, 1320, 120, { cor: "marca", giro: -6 }),
      forma("retangulo", -120, y, 1320, 800, { cor: p.escuro, giro: -6 }),
    ];
    const ficha = (texto: string, y = 1180) => social("barra", 70, y, 940, 110, texto, { sombra: 40 });
    const noImovel = (nome: Parameters<typeof exemplo>[0], veu = 38) => ({ ...escuro, fundo: "imagem" as const, imagem: exemplo(nome), veu });
    return montar(
      [
        { chamada: "À venda no seu bairro", titulo: "Sua próxima casa pode *começar aqui*", layout: "base", ...escuro, camadas: [foto("casa", 0, 0, 1080, 900), ...diagonal(800)] },
        { chamada: "Sala", titulo: "Espaço para a *rotina* inteira", layout: "topo", rodape: semRodape, ...noImovel("sala"), camadas: [ficha("120 m²\n3 quartos\n2 vagas")] },
        { chamada: "Ambientes", titulo: "Luz natural em cada *canto*", sub: "Mostre os cômodos que mais contam sobre o imóvel.", layout: "base", ...escuro, camadas: [foto("sala-quente", 70, 160, 460, 560, { raio: 24 }), foto("sala", 550, 160, 460, 560, { raio: 24 })] },
        { chamada: "Na visita", titulo: "Confira *antes* de decidir", sub: "Água, energia, vizinhança e o caminho até o trabalho.", layout: "base", corFundo: p.claro, corTexto: p.escuro, camadas: [foto("fachada", 70, 160, 940, 560, { raio: 24 })] },
        { chamada: "Detalhes", titulo: "Pronto para *mudar*", layout: "topo", rodape: semRodape, ...noImovel("sala-quente", 45), camadas: [ficha("Suíte\nVaranda\nElevador")] },
        { titulo: "Escolher casa é escolher *rotina*.", layout: "citacao", italico: true, ...escuro, moldura: { cor: "#FFFFFF", largura: 2, recuo: 40 } },
        { titulo: "Agende uma *visita*", cta: "Chamar no WhatsApp", layout: "base", rodape: semRodape, ...escuro, camadas: [foto("casa", 0, 0, 1080, 840), ...diagonal(740)] },
      ],
      { fonteTitulo: "geometrica", fonteTexto: "moderna", pesoTitulo: 700, fonteDestaque: "display", botao: "bloco" },
    );
  },
);

export const DE_NICHO: Estilo[] = [clinica, imobiliaria];
