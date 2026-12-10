// Modelos prontos por ramo: só dados. Cada slide é [chamada, título, subtítulo, botão].
import { type Slide } from "./opcoes";

type Nicho = { id: string; nome: string; exemplo: string; modelos: { nome: string; slides: string[][] }[] };

export const NICHOS: Nicho[] = [
  { id: 'estetica', nome: 'Estética e saúde', exemplo: 'Clínicas, consultórios, bem-estar', modelos: [
    { nome: 'Antes da primeira visita', slides: [
      ['Primeira visita', 'O que levar na sua avaliação', 'Três coisas que ajudam no atendimento.'],
      ['Um', 'A sua rotina de hoje', 'Anote o que você já usa e há quanto tempo.'],
      ['Dois', 'Suas dúvidas por escrito', 'Assim nada fica para trás na conversa.'],
      ['Três', 'Alergias e tratamentos', 'Conte o que o profissional precisa saber.'],
      ['Agende', 'Marque sua avaliação', 'Responda esta publicação ou chame no WhatsApp.', 'Chamar no WhatsApp']] },
    { nome: 'Dúvidas que mais chegam', slides: [
      ['Perguntas', 'O que todo mundo pergunta antes de marcar', 'Respostas curtas para decidir com calma.'],
      ['Duração', 'Quanto tempo leva?', 'Escreva aqui o tempo médio do seu atendimento.'],
      ['Preparo', 'Precisa se preparar?', 'Escreva aqui as orientações que você já passa.'],
      ['Agende', 'Ficou alguma dúvida?', 'A gente responde por mensagem.', 'Enviar mensagem']] },
  ] },
  { id: 'alimentacao', nome: 'Alimentação', exemplo: 'Confeitarias, restaurantes, marmitas', modelos: [
    { nome: 'Cardápio da semana', slides: [
      ['Cardápio', 'O que sai do forno esta semana', 'Arraste para escolher o seu.'],
      ['Destaque', 'O queridinho da casa', 'Escreva o nome, o sabor e o tamanho.'],
      ['Novidade', 'Chegou agora', 'Conte o que tem de diferente.'],
      ['Pedidos', 'Reserve o seu', 'Pedidos até quinta para o fim de semana.', 'Fazer pedido']] },
    { nome: 'Como encomendar', slides: [
      ['Encomendas', 'Sua festa sem correria', 'Veja como pedir em três passos.'],
      ['Um', 'Escolha o sabor e o tamanho', 'Mande a data e o número de pessoas.'],
      ['Dois', 'Receba o orçamento', 'Com opções e prazo de entrega.'],
      ['Três', 'Confirme a data', 'A agenda fecha por ordem de pedido.', 'Pedir orçamento']] },
  ] },
  { id: 'servicos', nome: 'Serviços locais', exemplo: 'Oficinas, salões, reformas, pet shops', modelos: [
    { nome: 'Sinais de que está na hora', slides: [
      ['Atenção', 'Quando chamar um profissional', 'Sinais que vale a pena não ignorar.'],
      ['Sinal um', 'O problema voltou', 'Troque pelo exemplo mais comum do seu serviço.'],
      ['Sinal dois', 'Está piorando', 'Explique o risco de esperar, sem exagero.'],
      ['Orçamento', 'Fale com a gente', 'Mande uma foto e a gente orienta.', 'Pedir orçamento']] },
    { nome: 'Como funciona o atendimento', slides: [
      ['Passo a passo', 'Do primeiro contato à entrega', 'Para você saber o que esperar.'],
      ['Um', 'Você conta o que precisa', 'Por mensagem, no seu tempo.'],
      ['Dois', 'A gente avalia e orça', 'Com prazo e o que está incluído.'],
      ['Três', 'Serviço feito e conferido', 'Você revisa antes de fechar.', 'Agendar']] },
  ] },
  { id: 'consultoria', nome: 'Consultoria', exemplo: 'Contabilidade, advocacia, marketing', modelos: [
    { nome: 'Erros comuns', slides: [
      ['Para evitar', 'Erros que custam caro e passam batido', 'Veja se algum acontece com você.'],
      ['Erro um', 'Deixar para a última hora', 'Dê um exemplo da sua área.'],
      ['Erro dois', 'Decidir sem registro', 'Explique por que anotar protege.'],
      ['Converse', 'Quer revisar o seu caso?', 'Marque uma conversa inicial.', 'Marcar conversa']] },
    { nome: 'Checklist do mês', slides: [
      ['Checklist', 'O que conferir antes do mês virar', 'Salve para não esquecer.'],
      ['Item um', 'Documentos em ordem', 'Liste os que seu cliente costuma perder.'],
      ['Item dois', 'Prazos no calendário', 'Os que valem para a sua área.'],
      ['Ajuda', 'Prefere que a gente cuide?', 'Chame para entender como funciona.', 'Falar com a equipe']] },
  ] },
];

export function slidesDoModelo(slides: string[][]): Slide[] {
  return slides.map(([chamada, titulo, sub, cta = ""], i) => ({
    chamada,
    titulo,
    sub,
    cta,
    fundo: i === 0 ? "manchas" : i === slides.length - 1 ? "cor" : i % 2 ? "liso" : "gradiente",
    layout: i === 0 ? "destaque" : "base",
  }));
}
