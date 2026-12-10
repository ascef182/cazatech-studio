// Banco de pautas por ramo. Cada pauta já aponta o tipo de carrossel que combina com ela.
// Regra: nada de promessa de resultado ou de ganho. Quem posta revisa antes de publicar.
import { slidesDoModelo, TIPOS } from "./modelos";
import { type Slide } from "./opcoes";

const T = { lista: 0, passos: 1, mito: 2, antes: 3, erros: 4, frase: 5, historia: 6, perguntas: 7, comparativo: 8, bastidores: 9 };
type Pauta = [keyof typeof T, string];

// `visual` é o estilo sugerido ao escolher o ramo.
export const RAMOS: { id: string; nome: string; hashtags: string; visual?: string; pautas: Pauta[] }[] = [
  { id: "criador", nome: "Criação de conteúdo", visual: "Manchete", hashtags: "#criadordeconteudo #conteudo #socialmedia", pautas: [
    ["lista", "3 ganchos para começar um vídeo"], ["erros", "Erros de quem grava e não publica"], ["passos", "Como planejar uma semana em uma tarde"],
    ["bastidores", "O que existe por trás de um post"], ["mito", "Precisa de câmera cara para começar?"], ["antes", "Um roteiro antes e depois de enxugado"],
    ["historia", "O dia em que quase parei de postar"], ["comparativo", "Carrossel ou vídeo curto"], ["frase", "Constância vence inspiração"], ["perguntas", "O que mais me perguntam sobre criar conteúdo"] ] },
  { id: "estetica", nome: "Clínica e estética", visual: "Clínica", hashtags: "#estetica #cuidadoscomapele #autocuidado", pautas: [
    ["lista", "3 cuidados com a pele antes de dormir"], ["mito", "Protetor solar em dia nublado: precisa?"], ["perguntas", "Dúvidas antes da primeira avaliação"],
    ["erros", "Erros na limpeza do rosto em casa"], ["passos", "Como se preparar para o seu atendimento"], ["bastidores", "Como cuidamos da higiene dos materiais"],
    ["comparativo", "Hidratante em creme ou em gel"], ["historia", "Por que escolhi trabalhar com estética"], ["frase", "Cuidado também é constância"], ["lista", "O que evitar depois de um procedimento"] ] },
  { id: "nutricao", nome: "Nutrição", hashtags: "#nutricao #alimentacaosaudavel #rotina", pautas: [
    ["lista", "3 formas de lembrar de beber água"], ["mito", "Carboidrato à noite: o que se sabe"], ["passos", "Como montar o prato do almoço"],
    ["erros", "Erros comuns na leitura de rótulos"], ["perguntas", "O que acontece na primeira consulta"], ["comparativo", "Fruta inteira ou suco"],
    ["bastidores", "Como organizo a semana de atendimentos"], ["historia", "O que me levou à nutrição"], ["frase", "Comer bem cabe na vida real"], ["lista", "Lanches práticos para levar"] ] },
  { id: "imobiliaria", nome: "Imobiliária", visual: "Imobiliária", hashtags: "#imoveis #corretordeimoveis #casapropria", pautas: [
    ["passos", "Do primeiro contato à entrega das chaves"], ["erros", "Erros ao visitar um imóvel"], ["lista", "3 coisas para conferir na vistoria"],
    ["perguntas", "Dúvidas sobre financiamento"], ["comparativo", "Alugar ou comprar"], ["mito", "Imóvel novo não precisa de vistoria?"],
    ["bastidores", "Como preparamos um imóvel para fotos"], ["historia", "A busca por uma casa que marcou a equipe"], ["antes", "Um ambiente antes e depois de organizado"], ["frase", "Escolher casa é escolher rotina"] ] },
  { id: "advocacia", nome: "Advocacia", hashtags: "#direito #informacaojuridica #seusdireitos", pautas: [
    ["perguntas", "Dúvidas sobre contrato de aluguel"], ["lista", "Documentos que vale a pena guardar"], ["mito", "Acordo de boca não vale nada?"],
    ["erros", "Erros ao assinar um contrato"], ["passos", "Como se preparar para uma consulta"], ["comparativo", "Acordo ou processo"],
    ["lista", "O que ler antes de aceitar uma proposta"], ["bastidores", "Como organizamos o atendimento"], ["frase", "Informação ajuda a decidir com calma"], ["perguntas", "O que o consumidor costuma perguntar"] ] },
  { id: "infoproduto", nome: "Infoproduto", hashtags: "#cursoonline #aprendizado #conteudo", pautas: [
    ["lista", "3 jeitos de criar o hábito de estudar"], ["passos", "Como aproveitar melhor um curso online"], ["erros", "Erros de quem começa e para no meio"],
    ["perguntas", "Dúvidas sobre o curso"], ["mito", "É preciso estudar horas por dia?"], ["bastidores", "Como uma aula é preparada"],
    ["historia", "Por que criei este material"], ["comparativo", "Aula gravada ou ao vivo"], ["frase", "Pouco e sempre rende mais que muito e raro"], ["antes", "A organização de estudos antes e depois"] ] },
  { id: "marketing", nome: "Marketing", hashtags: "#marketingdigital #conteudo #pequenosnegocios", pautas: [
    ["lista", "3 ideias de post para quem está sem tempo"], ["erros", "Erros na bio do perfil"], ["passos", "Como planejar um mês de conteúdo"],
    ["mito", "É preciso postar todos os dias?"], ["comparativo", "Carrossel ou vídeo curto"], ["perguntas", "Dúvidas sobre calendário editorial"],
    ["antes", "Um perfil antes e depois de organizado"], ["bastidores", "Como nasce uma pauta"], ["historia", "O post que me ensinou a simplificar"], ["frase", "Clareza vale mais que volume"] ] },
];

export const DIAS_DE_POSTAGEM: Record<string, number[]> = {
  "3": [1, 3, 5],
  "5": [1, 2, 3, 4, 5],
  "7": [0, 1, 2, 3, 4, 5, 6],
};

export type PostGerado = { title: string; date: string; caption: string; slides: Slide[] };

// Sem IA: cruza as pautas do ramo com os modelos e distribui nos dias livres.
export function gerarPosts(ramoId: string, dias: string[]): PostGerado[] {
  const ramo = RAMOS.find((r) => r.id === ramoId) ?? RAMOS[0];
  return dias.slice(0, 31).map((date, i) => {
    const [tipo, tema] = ramo.pautas[i % ramo.pautas.length];
    const slides = slidesDoModelo(TIPOS[T[tipo]]);
    // Na frase, o tema é a própria frase; nos demais, é o título da capa.
    slides[0] = { ...slides[0], titulo: tema };
    return { title: tema.slice(0, 80), date, slides, caption: `${tema}\n\nArraste para o lado e salve para consultar depois.\n\n${ramo.hashtags}` };
  });
}
