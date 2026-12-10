// Modelos de alto impacto: fundo com luz, título com destaque, objeto principal e moldura fixa.
// A esfera e o anel marcam o lugar do objeto: troque pela sua foto recortada (aba Camadas).
// Posições pensadas para o formato 4:5 (1080 × 1350).
import { type Modelo } from "./modelos";
import { type Camada, type CamadaDeForma, type CamadaDeTexto, type Slide } from "./opcoes";

type Parte = Partial<Slide> & { titulo: string; camadas?: Camada[] };

const base = () => ({ id: crypto.randomUUID(), giro: 0, opacidade: 100, sombra: 0, atras: true });

const forma = (f: CamadaDeForma["forma"], x: number, y: number, w: number, h = w, extra: Partial<CamadaDeForma> = {}): CamadaDeForma =>
  ({ ...base(), tipo: "forma", forma: f, x, y, w, h, cor: "marca", raio: 0, sombra: f === "esfera" || f === "anel" ? 60 : 0, ...extra });

const etiqueta = (texto: string, x: number, y: number, w: number): CamadaDeTexto =>
  ({ ...base(), tipo: "texto", x, y, w, h: 40, texto, fonte: "moderna", tamanho: 34, peso: 700, cor: "#ffffff", alinhar: "center", caixa: "marca", atras: false });

const estrela = (x: number, y: number, tamanho: number, cor = "#ffffff") => forma("brilho", x, y, tamanho, tamanho, { cor, atras: false });

function montar(partes: Parte[], comum: Partial<Slide>): Slide[] {
  return partes.map((p) => ({ chamada: "", sub: "", cta: "", fundo: "noite", layout: "topo", granulado: true, ...comum, ...p }));
}

type Estilo = Modelo & { montar: () => Slide[] };

const criar = (nome: string, descricao: string, fazer: () => Slide[]): Estilo => ({ nome, descricao, slides: [], montar: fazer });

export const ESTILOS: Estilo[] = [
  criar("Impacto", "Título gigante em maiúsculas, para parar a rolagem.", () =>
    montar(
      [
        { titulo: "Não venda só *produtos*", sub: "Arraste e veja o que fazer no lugar.", camadas: [forma("anel", 460, 590, 700, 700, { giro: -24 }), estrela(150, 920, 80)] },
        { titulo: "Venda *soluções*", layout: "centro", camadas: [forma("brilho", 860, 300, 110), etiqueta("Veja como", 400, 960, 280)] },
        { titulo: "Fale do *problema* antes da oferta", fundo: "papel", sub: "Quem se reconhece no problema presta atenção na solução.", camadas: [forma("esfera", 560, 780, 430)] },
        { titulo: "O que a pessoa *perde* ao deixar para depois?", layout: "centro", gigante: { texto: "PERDE", contorno: true } },
        { titulo: "Foi *útil?*", layout: "centro", cta: "Salve este post", camadas: [forma("anel", 330, 170, 420, 200, { giro: -8 }), estrela(780, 380, 90)] },
      ],
      { caixaAlta: true, fonteTitulo: "impacto", cabecalho: { mostrar: true, texto: "Conteúdo que vale guardar" } },
    )),
  criar("Objeto em destaque", "Um objeto no centro conta a história.", () =>
    montar(
      [
        { chamada: "Tráfego", titulo: "*Orgânico* ou pago?", sub: "Onde investir primeiro.", layout: "capa", camadas: [forma("esfera", 270, 660, 540), forma("anel", 140, 840, 800, 200, { giro: -12, atras: false }), estrela(860, 640, 70)] },
        { chamada: "No marketing", titulo: "A *psicologia* das cores", layout: "capa", fundo: "papel", gigante: { texto: "COR/EM FOCO", contorno: false }, camadas: [forma("esfera", 310, 620, 460)] },
        { chamada: "Postar sem estratégia", titulo: "é estar *perdido*", sub: "Defina para quem e para quê.", layout: "capa", camadas: [forma("anel", 250, 640, 580), forma("anel", 370, 760, 340)] },
        { chamada: "Nosso", titulo: "*diferencial*", layout: "capa", camadas: [forma("esfera", 300, 520, 480), etiqueta("Estratégia", 190, 1110, 300), etiqueta("Conteúdo", 590, 1110, 300)] },
        { titulo: "Agenda *aberta*", layout: "centro", cta: "Contrate agora", caixaAlta: true, gigante: { texto: "VAGAS", contorno: true } },
      ],
      { fonteTitulo: "geometrica" },
    )),
  criar("Tecnologia", "Claro e escuro alternados, com etiquetas.", () =>
    montar(
      [
        { titulo: "Tire sua ideia *do papel*", sub: "Soluções digitais para o seu negócio crescer.", camadas: [forma("anel", 480, 700, 520, 520, { giro: 20 }), forma("esfera", 640, 860, 200), etiqueta("Vamos começar", 120, 1110, 340)] },
        { titulo: "Soluções para um amanhã *mais simples*", sub: "Automatize o que se repete.", fundo: "papel", camadas: [forma("esfera", 540, 720, 480), forma("brilho", 860, 640, 100)] },
        { titulo: "Seus dados *protegidos*", sub: "Cuidado desde o primeiro dia.", camadas: [forma("anel", 520, 660, 480), etiqueta("Cópias de segurança", 120, 1110, 400), etiqueta("Acesso seguro", 610, 1110, 320)] },
        { titulo: "Automatize, simplifique, *avance*", sub: "Menos tarefa manual, mais tempo para atender.", fundo: "papel", camadas: [forma("anel", 330, 760, 600, 260, { giro: -10 })] },
        { titulo: "Vamos *conversar?*", layout: "centro", cta: "Enviar mensagem", camadas: [estrela(820, 340, 120), estrela(190, 920, 70)] },
      ],
      { fonteTitulo: "geometrica", cabecalho: { mostrar: true, texto: "Tecnologia sem complicação" } },
    )),
  criar("Produto", "Vitrine para loja, com chamada para o pedido.", () =>
    montar(
      [
        { titulo: "Ofertas *da semana*", sub: "Em itens selecionados.", layout: "capa", camadas: [forma("esfera", 280, 560, 520), etiqueta("Ver ofertas", 390, 1120, 300)] },
        { titulo: "Escolha o *seu*", sub: "Em um só lugar.", layout: "capa", fundo: "papel", camadas: [forma("retangulo", 190, 900, 700, 260, { raio: 40, sombra: 50 }), forma("esfera", 340, 560, 400)] },
        { chamada: "Destaque", titulo: "Feito para o *dia a dia*", sub: "Escreva três vantagens, uma em cada etiqueta.", camadas: [forma("esfera", 500, 650, 500), etiqueta("Vantagem um", 120, 880, 320), etiqueta("Vantagem dois", 120, 980, 320), etiqueta("Vantagem três", 120, 1080, 320)] },
        { chamada: "Condições", titulo: "Parcele no *cartão*", sub: "Confira as regras antes de publicar.", layout: "capa", fundo: "papel", gigante: { texto: "12X", contorno: false } },
        { titulo: "Peça o *seu*", layout: "centro", cta: "Fazer pedido", camadas: [forma("anel", 300, 170, 480, 220, { giro: 10 })] },
      ],
      { fonteTitulo: "geometrica" },
    )),
];
