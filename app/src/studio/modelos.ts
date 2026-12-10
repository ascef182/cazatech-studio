// Modelos prontos por ramo: só dados. Cada slide é [chamada, título, subtítulo, botão].
import { type Slide } from "./opcoes";

type Layout = Slide["layout"];
export type Modelo = { nome: string; descricao?: string; slides: string[][]; layouts?: Layout[] };

type Nicho = { id: string; nome: string; exemplo: string; modelos: Modelo[] };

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

export function slidesDoModelo({ slides, layouts }: { slides: string[][]; layouts?: Layout[] }): Slide[] {
  return slides.map(([chamada, titulo, sub, cta = ""], i) => ({
    chamada,
    titulo,
    sub,
    cta,
    fundo: i === 0 ? "manchas" : i === slides.length - 1 ? "cor" : i % 2 ? "liso" : "gradiente",
    layout: layouts?.[i] ?? (i === 0 ? "destaque" : "base"),
  }));
}

// Os dez tipos de carrossel. Os textos são guias para a pessoa trocar.
export const TIPOS: Modelo[] = [
  { nome: "Lista de dicas", descricao: "Um número chama a atenção e cada slide entrega uma dica.", layouts: ["destaque", "numero", "numero", "numero", "centro"], slides: [
    ["Salve para depois", "3 dicas que facilitam o seu dia", "Troque pelo assunto que você domina."],
    ["1", "Primeira dica", "Explique em uma ou duas frases."],
    ["2", "Segunda dica", "Dê um exemplo do dia a dia."],
    ["3", "Terceira dica", "Deixe a mais forte para o fim."],
    ["Gostou?", "Guarde este post", "E mande para quem precisa.", "Seguir o perfil"]] },
  { nome: "Passo a passo", descricao: "Ensina uma tarefa na ordem certa.", layouts: ["destaque", "numero", "numero", "numero", "centro"], slides: [
    ["Tutorial", "Como fazer em três passos", "Diga o resultado que a pessoa vai ter."],
    ["1", "Comece por aqui", "O que separar antes."],
    ["2", "Depois faça isto", "A parte principal, sem pular etapas."],
    ["3", "Para terminar", "Como saber se deu certo."],
    ["Ficou com dúvida?", "Pergunte nos comentários", "A gente responde.", "Comentar"]] },
  { nome: "Mito ou verdade", descricao: "Derruba ideias erradas do seu ramo.", layouts: ["destaque", "dividido", "dividido", "dividido", "centro"], slides: [
    ["Tire a dúvida", "Mito ou verdade?", "O que dizem por aí e o que de fato acontece."],
    ["Mito", "Escreva a crença comum", "Explique por que não é bem assim."],
    ["Verdade", "Escreva o que é certo", "Explique em linguagem simples."],
    ["Depende", "Um caso com exceção", "Diga quando vale e quando não vale."],
    ["E você?", "Qual dúvida ficou?", "Mande para a gente.", "Enviar pergunta"]] },
  { nome: "Antes e depois", descricao: "Mostra a mudança que o seu trabalho faz.", layouts: ["destaque", "dividido", "dividido", "centro"], slides: [
    ["Resultado real", "O antes e o depois", "Use só casos com autorização."],
    ["Antes", "Como estava", "Descreva a situação inicial."],
    ["Depois", "Como ficou", "Descreva o que mudou, sem exagero."],
    ["Quer o mesmo cuidado?", "Fale com a gente", "Cada caso é avaliado individualmente.", "Chamar no WhatsApp"]] },
  { nome: "Erros comuns", descricao: "Alerta sobre o que costuma dar errado.", layouts: ["destaque", "base", "base", "base", "centro"], slides: [
    ["Atenção", "Erros comuns que dá para evitar", "Veja se algum acontece com você."],
    ["Erro 1", "O primeiro deslize", "E o que fazer no lugar."],
    ["Erro 2", "O segundo deslize", "E o que fazer no lugar."],
    ["Erro 3", "O terceiro deslize", "E o que fazer no lugar."],
    ["Precisa de ajuda?", "A gente revisa com você", "Marque uma conversa.", "Marcar conversa"]] },
  { nome: "Frase ou citação", descricao: "Uma ideia forte, com espaço para respirar.", layouts: ["citacao", "citacao", "centro"], slides: [
    ["Seu nome", "Escreva aqui a frase que resume o que você acredita", ""],
    ["Seu nome", "Uma segunda frase que aprofunda a primeira", ""],
    ["Concorda?", "Conte nos comentários", "Sua opinião ajuda outras pessoas.", "Comentar"]] },
  { nome: "Storytelling", descricao: "Gancho, história, lição e convite.", layouts: ["destaque", "base", "base", "centro", "centro"], slides: [
    ["Uma história", "Eu quase desisti disso", "Troque pelo seu gancho verdadeiro."],
    ["O começo", "Como tudo estava", "Situe a pessoa na cena."],
    ["A virada", "O que aconteceu", "Conte o momento que mudou o rumo."],
    ["A lição", "O que aprendi", "Uma frase que a pessoa possa levar."],
    ["Sua vez", "Já passou por isso?", "Conte nos comentários.", "Contar a minha"]] },
  { nome: "Perguntas frequentes", descricao: "Responde o que sempre perguntam.", layouts: ["destaque", "dividido", "dividido", "dividido", "centro"], slides: [
    ["Dúvidas", "O que mais perguntam para a gente", "Respostas curtas e diretas."],
    ["Pergunta 1", "Quanto tempo leva?", "Escreva a sua resposta."],
    ["Pergunta 2", "Como funciona?", "Escreva a sua resposta."],
    ["Pergunta 3", "Para quem é indicado?", "Escreva a sua resposta."],
    ["Outra dúvida?", "Mande uma mensagem", "Respondemos assim que possível.", "Enviar mensagem"]] },
  { nome: "Comparativo", descricao: "Coloca duas opções lado a lado.", layouts: ["destaque", "dividido", "dividido", "centro"], slides: [
    ["Qual escolher?", "Opção A ou opção B", "Depende do que você precisa."],
    ["Opção A", "Quando faz sentido", "Liste os pontos fortes e os limites."],
    ["Opção B", "Quando faz sentido", "Liste os pontos fortes e os limites."],
    ["Ainda em dúvida?", "A gente ajuda a decidir", "Conte o seu caso.", "Pedir orientação"]] },
  { nome: "Bastidores", descricao: "Mostra quem faz e como é feito.", layouts: ["destaque", "base", "citacao", "centro"], slides: [
    ["Por dentro", "Como é um dia de trabalho aqui", "Envie fotos suas como fundo."],
    ["O preparo", "O cuidado que ninguém vê", "Conte um detalhe do processo."],
    ["Quem já veio", "Escreva um comentário real de cliente, com autorização", ""],
    ["Venha conhecer", "Estamos esperando você", "Diga onde e quando atende.", "Agendar"]] },
];
