// Peças 3D do 3dicons (CC0), em `public/elementos/`. O servidor só aceita nomes desta lista.
export const ACABAMENTOS = { color: "Colorido", gradient: "Degradê", premium: "Premium", clay: "Branco" } as const;

// nome do arquivo: [nome na tela, palavras para a busca]
export const ELEMENTOS = {
  rocket: ["Foguete", "lançamento começo crescer"],
  bulb: ["Lâmpada", "ideia dica criatividade"],
  target: ["Alvo", "meta objetivo estratégia"],
  megaphone: ["Megafone", "anúncio divulgação aviso marketing"],
  trophy: ["Troféu", "vitória conquista prêmio"],
  medal: ["Medalha", "primeiro lugar qualidade"],
  crown: ["Coroa", "premium vip destaque"],
  star: ["Estrela", "avaliação favorito"],
  heart: ["Coração", "amor cuidado saúde curtida"],
  fire: ["Fogo", "quente promoção urgente"],
  flash: ["Raio", "rápido energia"],
  gift: ["Presente", "brinde bônus promoção"],
  "money-bag": ["Saco de dinheiro", "investimento finanças"],
  money: ["Cédulas", "dinheiro preço pagamento"],
  dollar: ["Cifrão", "dinheiro dólar valor"],
  wallet: ["Carteira", "dinheiro pagamento"],
  card: ["Cartão", "crédito pagamento compra"],
  calculator: ["Calculadora", "conta contabilidade orçamento"],
  chart: ["Gráfico", "resultado crescimento dados"],
  calender: ["Calendário", "agenda data planejamento"],
  clock: ["Relógio", "tempo prazo horário"],
  mail: ["Envelope", "email mensagem contato"],
  chat: ["Conversa", "mensagem atendimento"],
  "chat-bubble": ["Balão", "comentário mensagem opinião"],
  "notify-heart": ["Notificação", "curtida aviso engajamento"],
  lock: ["Cadeado", "segurança privacidade"],
  key: ["Chave", "acesso segredo imóvel"],
  sheild: ["Escudo", "proteção segurança garantia"],
  lab: ["Laboratório", "ciência fórmula teste"],
  location: ["Localização", "mapa endereço região"],
  "map-pin": ["Marcador no mapa", "local endereço"],
  mobile: ["Celular", "telefone aplicativo"],
  computer: ["Computador", "site tecnologia trabalho"],
  camera: ["Câmera", "foto fotografia"],
  "video-camera": ["Filmadora", "vídeo gravação reels"],
  mic: ["Microfone", "podcast voz palestra"],
  headphone: ["Fone", "música atendimento suporte"],
  music: ["Nota musical", "música som"],
  picture: ["Quadro", "imagem foto galeria"],
  pencil: ["Lápis", "escrever texto estudo"],
  notebook: ["Caderno", "anotação curso aula"],
  "file-text": ["Documento", "contrato arquivo lista"],
  folder: ["Pasta", "arquivo organização processo"],
  bookmark: ["Marcador", "salvar guardar"],
  tool: ["Ferramentas", "conserto serviço manutenção"],
  setting: ["Engrenagem", "configuração processo automação"],
  puzzle: ["Quebra-cabeça", "encaixe solução integração"],
  cube: ["Cubo", "produto bloco abstrato"],
  sphere: ["Esfera", "abstrato decoração"],
  "magic-trick": ["Varinha", "mágica transformação antes depois"],
  "color-palette": ["Paleta", "design cores arte"],
  "paint-brush": ["Pincel", "pintura arte maquiagem"],
  scissor: ["Tesoura", "corte salão costura"],
  gym: ["Halter", "academia treino fitness"],
  cup: ["Xícara", "café pausa"],
  "tea-cup": ["Chá", "bebida bem-estar"],
  "takeaway-cup": ["Copo para viagem", "café delivery"],
  travel: ["Viagem", "mala turismo"],
  sun: ["Sol", "verão dia energia"],
  moon: ["Lua", "noite sono"],
  "thumb-up": ["Joinha", "aprovação certo curtir"],
  tick: ["Certo", "ok feito checklist"],
  link: ["Elo", "link conexão parceria"],
  zoom: ["Lupa", "busca análise pesquisa"],
  bag: ["Sacola", "loja compra moda"],
  flag: ["Bandeira", "marco meta alerta"],
  glass: ["Óculos", "visão leitura"],
  play: ["Play", "vídeo assistir aula"],
  umbrella: ["Guarda-chuva", "proteção seguro chuva"],
} as const satisfies Record<string, readonly [string, string]>;

export type Elemento = keyof typeof ELEMENTOS;
export type Acabamento = keyof typeof ACABAMENTOS;

export const urlDoElemento = (elemento: Elemento, acabamento: Acabamento) => `/elementos/${elemento}-${acabamento}.webp`;

// As peças são carregadas só quando um slide as usa, e ficam guardadas.
const prontas = new Map<string, HTMLImageElement>();
const pedidas = new Map<string, Promise<void>>();

export const pecaPronta = (elemento: Elemento, acabamento: Acabamento) => prontas.get(urlDoElemento(elemento, acabamento));

export function carregarElementos(slides: { camadas?: readonly object[] }[]) {
  const pedidos: Promise<void>[] = [];
  for (const camada of slides.flatMap((s) => s.camadas ?? []) as { tipo?: string; elemento?: Elemento; acabamento?: Acabamento }[]) {
    if (camada.tipo !== "elemento" || !camada.elemento || !camada.acabamento) continue;
    const url = urlDoElemento(camada.elemento, camada.acabamento);
    let pedido = pedidas.get(url);
    if (!pedido) {
      const img = new Image();
      img.src = url;
      pedido = img.decode().then(
        () => void prontas.set(url, img),
        () => void pedidas.delete(url),
      );
      pedidas.set(url, pedido);
    }
    pedidos.push(pedido);
  }
  return Promise.all(pedidos);
}
