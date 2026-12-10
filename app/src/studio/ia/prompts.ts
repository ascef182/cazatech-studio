// Pontos de partida para "Criar com IA". O que está entre [colchetes] a pessoa completa.
// `visual` é o nome de um estilo; cada pedido descreve os 7 slides.
type Pronto = { nome: string; visual: string; tema: string };

export const PROMPTS: { nicho: string; prompts: Pronto[] }[] = [
  {
    nicho: "Criadores",
    prompts: [
      { nome: "Erros de iniciante", visual: "Manchete", tema: "5 erros de quem está começando a [atividade, como gravar vídeos]. Capa provocando curiosidade, um erro por slide com o que fazer no lugar, e no último um convite para salvar." },
      { nome: "Passo a passo", visual: "Colagem criador", tema: "Como [resultado que a pessoa quer] em 5 passos simples, para quem [situação do público]. Capa com a promessa honesta, um passo por slide com uma ação para fazer hoje, e no último um convite para salvar." },
      { nome: "Bastidor", visual: "Bastidor", tema: "Bastidor de como eu faço [trabalho ou conteúdo]. Capa na primeira pessoa, depois as etapas reais do processo, uma por slide, e no último uma pergunta para o público responder nos comentários." },
      { nome: "Mito ou verdade", visual: "Social", tema: "Mitos e verdades sobre [assunto]. Capa chamando para testar o que a pessoa sabe, um item por slide dizendo se é mito ou verdade e por quê, e no último um convite para enviar a alguém." },
    ],
  },
  {
    nicho: "Clínica e estética",
    prompts: [
      { nome: "Antes do procedimento", visual: "Clínica", tema: "O que saber antes de fazer [procedimento]. Capa acolhedora, depois indicação, preparo, como é a sessão, cuidados depois e quando procurar avaliação. Sem prometer resultado e sem antes e depois. No último, convite para agendar avaliação." },
      { nome: "Cuidados em casa", visual: "Clínica", tema: "Cuidados em casa com [área ou condição] no [estação ou fase]. Capa clara, um cuidado por slide, em linguagem simples, e no último um convite para tirar dúvidas na consulta." },
      { nome: "Dúvidas frequentes", visual: "Minimalista premium", tema: "As dúvidas que mais recebo sobre [serviço]. Capa com a principal dúvida, uma pergunta e resposta curta por slide, e no último um convite para mandar mensagem." },
    ],
  },
  {
    nicho: "Imobiliária",
    prompts: [
      { nome: "Apresentar imóvel", visual: "Imobiliária", tema: "Apresentação de [tipo de imóvel] no bairro [bairro], com [quartos, metragem, vagas e destaques]. Capa com o principal atrativo, um ambiente ou vantagem por slide, e no último um convite para agendar visita. Use só os dados que informei." },
      { nome: "Guia de compra", visual: "Imobiliária", tema: "O que conferir antes de comprar [tipo de imóvel]. Capa para quem está procurando, um item por slide (documentos, vizinhança, custos fixos, vistoria, financiamento) e no último um convite para conversar." },
      { nome: "Conhecer o bairro", visual: "Editorial", tema: "Por que morar no [bairro] de [cidade]: [pontos que conheço, como transporte, comércio e lazer]. Capa convidativa, um ponto por slide e no último um convite para ver imóveis na região." },
    ],
  },
  {
    nicho: "Nutrição",
    prompts: [
      { nome: "Trocas práticas", visual: "Colagem retrô", tema: "5 trocas práticas para [objetivo ou momento do dia]. Capa simples, uma troca por slide explicando o motivo, sem prometer emagrecimento nem prescrever dieta, e no último um convite para acompanhamento individual." },
      { nome: "Rótulo sem mistério", visual: "Clínica", tema: "Como ler o rótulo de [tipo de alimento]. Capa com a dúvida comum, um ponto do rótulo por slide e no último um convite para salvar e levar ao mercado." },
    ],
  },
  {
    nicho: "Advocacia",
    prompts: [
      { nome: "Direito explicado", visual: "Editorial", tema: "O que a pessoa precisa saber sobre [situação jurídica]. Conteúdo informativo, sem captação de clientes e sem prometer resultado. Capa com a pergunta, um ponto por slide em linguagem simples e no último a orientação de buscar um profissional." },
      { nome: "Documentos", visual: "Minimalista premium", tema: "Documentos para reunir quando [situação]. Capa direta, um documento ou grupo por slide dizendo para que serve, e no último um convite para salvar a lista." },
    ],
  },
  {
    nicho: "Loja e serviços",
    prompts: [
      { nome: "Apresentar produto", visual: "Produto", tema: "Apresentação de [produto ou serviço]: [para quem é e o que tem de diferente]. Capa com o problema que resolve, um benefício concreto por slide, como pedir e no último o convite para chamar no direct. Não invente preço nem desconto." },
      { nome: "Como funciona", visual: "Tecnologia", tema: "Como funciona o nosso [serviço], do primeiro contato à entrega. Capa tranquilizando quem nunca contratou, uma etapa por slide e no último um convite para pedir orçamento." },
    ],
  },
];
