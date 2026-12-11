// Desenha um slide em canvas: a prévia e o arquivo baixado saem do mesmo código.
import { fotoPronta } from "./fotos";
import { pecaPronta } from "./elementos";
import { desenharPeca, textura } from "./pecas";
import { FONTES, FORMATOS, VERSAO_ABERTA, type Camada, type CamadaDeTexto, type DadosDaMarca, type Formato, type Imagens, type Slide, type TextoDoSlide } from "./opcoes";
import { type Caixa } from "./ordem";

// Onde cada texto do modelo ficou, para o editor deixar arrastar.
// `corpo` é o tamanho de letra que saiu, usado para avisar quando fica ilegível.
export type Caixas = Partial<Record<TextoDoSlide | "gigante", Caixa & { corpo?: number }>>;

export type Opcoes = { formato: Formato; marca: DadosDaMarca; indice: number; total: number; imagens?: Imagens; marcaDagua?: boolean };

const LARGURA = 1080;
const MARGEM = 96;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const alfa = (hex: string, a: number) => `rgba(${rgb(hex).join(",")},${a})`;
const clarear = (hex: string, q: number) => `rgb(${rgb(hex).map((c) => Math.round(c + (255 - c) * q)).join(",")})`;
const ehClara = (hex: string) => {
  const [r, g, b] = rgb(hex);
  return (r * 299 + g * 587 + b * 114) / 1000 > 150;
};

const COM_ITALICO: string[] = [FONTES.elegante, FONTES.editorial, FONTES.classica, FONTES.display];
// Estas famílias só têm um peso: pedir negrito borraria as letras.
const PESO_UNICO: string[] = [FONTES.pesada, FONTES.marcador, FONTES.condensada, FONTES.display, FONTES.assinatura];

export const carregarFontes = () =>
  Promise.all(
    Object.values(FONTES).flatMap((familia) =>
      (COM_ITALICO.includes(familia) ? ["", "italic "] : [""]).flatMap((estilo) => [300, 500, 700].map((peso) => document.fonts.load(`${estilo}${peso} 40px "${familia}"`))),
    ),
  );

// Largura de um trecho, usando a outra fonte onde as letras estão marcadas.
function medir(ctx: CanvasRenderingContext2D, texto: string, inicio: number, marcas: boolean[], outra?: string) {
  if (!outra) return ctx.measureText(texto).width;
  const normal = ctx.font;
  let total = 0;
  for (let i = 0; i < texto.length; ) {
    let j = i + 1;
    while (j < texto.length && marcas[inicio + j] === marcas[inicio + i]) j++;
    ctx.font = marcas[inicio + i] ? outra : normal;
    total += ctx.measureText(texto.slice(i, j)).width;
    i = j;
  }
  ctx.font = normal;
  return total;
}

function quebrar(ctx: CanvasRenderingContext2D, texto: string, largura: number, marcas: boolean[] = [], outra?: string) {
  const linhas: string[] = [];
  let posicao = 0;
  const onde = (trecho: string) => Math.max(0, texto.indexOf(trecho, posicao));
  for (const paragrafo of texto.split("\n")) {
    let linha = "";
    for (let palavra of paragrafo.split(/\s+/).filter(Boolean)) {
      const junta = linha ? `${linha} ${palavra}` : palavra;
      if (medir(ctx, junta, onde(junta), marcas, outra) <= largura) {
        linha = junta;
        continue;
      }
      if (linha) {
        linhas.push(linha);
        posicao = onde(linha) + linha.length;
      }
      // Palavra maior que a linha: corta por letras.
      while (medir(ctx, palavra, onde(palavra), marcas, outra) > largura && palavra.length > 1) {
        let n = palavra.length - 1;
        while (n > 1 && medir(ctx, palavra.slice(0, n), onde(palavra), marcas, outra) > largura) n--;
        linhas.push(palavra.slice(0, n));
        posicao = onde(palavra) + n;
        palavra = palavra.slice(n);
      }
      linha = palavra;
    }
    if (linha) {
      linhas.push(linha);
      posicao = onde(linha) + linha.length;
    }
  }
  return linhas;
}

// `*palavra*` sai na cor de destaque. Devolve o texto limpo e o que marcar, letra a letra.
export function lerDestaques(texto: string) {
  let limpo = "";
  const marcas: boolean[] = [];
  let ligado = false;
  for (const letra of texto.replace(/[^\S\n]+/g, " ").replace(/ ?\n ?/g, "\n").trim()) {
    if (letra === "*") ligado = !ligado;
    else {
      limpo += letra;
      marcas.push(ligado);
    }
  }
  return { limpo, marcas };
}

// Escreve as linhas já quebradas, trocando de cor nos trechos marcados.
type Tarja = { fundo: string; tinta: string; altura: number };

function escrever(ctx: CanvasRenderingContext2D, linhas: string[], { limpo, marcas }: ReturnType<typeof lerDestaques>, x: number, y: number, passo: number, cor: string, destaque: string, tarja?: Tarja, outra?: string) {
  const alinhar = ctx.textAlign;
  const normal = ctx.font;
  ctx.textAlign = "left";
  let cursor = 0;
  linhas.forEach((linha, n) => {
    const inicio = Math.max(0, limpo.indexOf(linha, cursor));
    cursor = inicio + linha.length;
    const largura = medir(ctx, linha, inicio, marcas, outra);
    let px = alinhar === "center" ? x - largura / 2 : alinhar === "right" ? x - largura : x;
    for (let i = 0; i < linha.length; ) {
      let j = i + 1;
      while (j < linha.length && marcas[inicio + j] === marcas[inicio + i]) j++;
      const trecho = linha.slice(i, j);
      const marcado = marcas[inicio + i];
      ctx.font = marcado && outra ? outra : normal;
      if (marcado && tarja) {
        const folga = tarja.altura * 0.08;
        ctx.fillStyle = tarja.fundo;
        ctx.fillRect(px - folga, y + n * passo - folga, ctx.measureText(trecho.trim()).width + folga * 2, tarja.altura * 1.1);
      }
      ctx.fillStyle = marcado ? (tarja ? tarja.tinta : destaque) : cor;
      ctx.fillText(trecho, px, y + n * passo);
      px += ctx.measureText(trecho).width;
      i = j;
    }
    ctx.font = normal;
  });
  ctx.textAlign = alinhar;
}

// Palavra enorme atrás de tudo, uma linha por quebra, cada uma ocupando a largura.
function textoGigante(ctx: CanvasRenderingContext2D, { texto, contorno }: NonNullable<Slide["gigante"]>, familia: string, cor: string, centro: number, opaco: boolean) {
  const peso = PESO_UNICO.includes(familia) ? 400 : 700;
  const linhas = texto.toUpperCase().split(/[\n/]/).map((l) => l.trim()).filter(Boolean).slice(0, 4);
  const tamanhos = linhas.map((l) => {
    ctx.font = `${peso} 100px "${familia}"`;
    return Math.min(400, (100 * LARGURA * 0.94) / Math.max(1, ctx.measureText(l).width));
  });
  const alto = tamanhos.reduce((s, t) => s + t * 0.92, 0);
  let y = centro - alto / 2;
  const caixa = { x: LARGURA * 0.03, y, w: LARGURA * 0.94, h: alto };
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  linhas.forEach((linha, i) => {
    ctx.font = `${peso} ${tamanhos[i]}px "${familia}"`;
    ctx.globalAlpha = contorno ? 0.45 : opaco ? 1 : 0.9;
    if (contorno) {
      ctx.strokeStyle = cor;
      ctx.lineWidth = 3;
      ctx.strokeText(linha, LARGURA / 2, y);
    } else {
      ctx.fillStyle = cor;
      ctx.fillText(linha, LARGURA / 2, y);
    }
    y += tamanhos[i] * 0.92;
  });
  ctx.restore();
  return caixa;
}

const escurecer = (hex: string, q: number) => `rgb(${rgb(hex).map((c) => Math.round(c * (1 - q))).join(",")})`;

let grao: HTMLCanvasElement | undefined;
// Ruído sempre igual: a prévia e o arquivo baixado saem idênticos.
function granulado(ctx: CanvasRenderingContext2D, H: number) {
  if (!grao) {
    grao = document.createElement("canvas");
    grao.width = grao.height = 256;
    const g = grao.getContext("2d")!;
    const dados = g.createImageData(256, 256);
    let semente = 7;
    for (let i = 0; i < dados.data.length; i += 4) {
      semente = (semente * 48271) % 2147483647;
      const v = semente % 256;
      dados.data.set([v, v, v, 22], i);
    }
    g.putImageData(dados, 0, 0);
  }
  ctx.fillStyle = ctx.createPattern(grao, "repeat")!;
  ctx.fillRect(0, 0, LARGURA, H);
}

// Sorteio com semente: bordas irregulares saem sempre iguais.
function sorteio(semente: number) {
  return () => (semente = (semente * 48271) % 2147483647) / 2147483647;
}

// Arco: base reta e topo em meia-volta.
function arco(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const r = Math.min(w / 2, h);
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + r);
  ctx.ellipse(x + w / 2, y + r, w / 2, r, 0, Math.PI, Math.PI * 2);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
}

// Fita adesiva e papel rasgado: retângulo com dois lados serrilhados.
function irregular(ctx: CanvasRenderingContext2D, w: number, h: number, nosLados: boolean) {
  const sortear = sorteio(nosLados ? 11 : 29);
  const dente = nosLados ? Math.min(14, w * 0.05) : Math.min(16, h * 0.08);
  const passos = Math.max(3, Math.round((nosLados ? h : w) / 22));
  const pontos: [number, number][] = [];
  for (let i = 0; i <= passos; i++) {
    const t = i / passos;
    pontos.push(nosLados ? [w / 2 - sortear() * dente, -h / 2 + t * h] : [-w / 2 + t * w, -h / 2 + sortear() * dente]);
  }
  for (let i = 0; i <= passos; i++) {
    const t = i / passos;
    pontos.push(nosLados ? [-w / 2 + sortear() * dente, h / 2 - t * h] : [w / 2 - t * w, h / 2 - sortear() * dente]);
  }
  if (!nosLados) pontos.splice(passos + 1, 0, [w / 2, h / 2 - dente]);
  pontos.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

// Formas: as simples são chapadas; esfera e anel ganham volume para servir de objeto principal.
function desenharForma(ctx: CanvasRenderingContext2D, forma: string, w: number, h: number, raio: number, cor: string) {
  ctx.beginPath();
  if (forma === "degrade") {
    // Some de cima para baixo na cor escolhida: apoia o texto sobre a foto.
    const [r, g, b] = rgb(/^#[0-9a-f]{6}$/i.test(cor) ? cor : "#000000");
    const faixa = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    faixa.addColorStop(0, `rgba(${r},${g},${b},0)`);
    faixa.addColorStop(0.6, `rgba(${r},${g},${b},0.92)`);
    faixa.addColorStop(1, `rgb(${r},${g},${b})`);
    ctx.fillStyle = faixa;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    return;
  }
  if (forma === "seta" || forma === "rabisco") {
    ctx.strokeStyle = cor;
    ctx.lineWidth = Math.max(4, Math.min(w, h) * (forma === "seta" ? 0.055 : 0.028));
    ctx.lineCap = ctx.lineJoin = "round";
    if (forma === "seta") {
      ctx.moveTo(-w / 2, -h / 2);
      ctx.bezierCurveTo(-w * 0.1, -h * 0.55, w * 0.45, -h * 0.2, w * 0.38, h * 0.42);
      const ponta = Math.min(w, h) * 0.22;
      ctx.moveTo(w * 0.38 - ponta * 0.75, h * 0.42 - ponta * 0.6);
      ctx.lineTo(w * 0.38, h * 0.42);
      ctx.lineTo(w * 0.38 + ponta * 0.6, h * 0.42 - ponta * 0.8);
    } else {
      // Duas voltas que não se encontram, como um círculo feito à mão.
      for (let i = 0; i <= 120; i++) {
        const a = (i / 60) * Math.PI * 2 - 2.4;
        const k = 0.92 + 0.08 * Math.sin(i * 0.11) + (i / 120) * 0.04;
        const x = Math.cos(a) * (w / 2) * k;
        const y = Math.sin(a) * (h / 2) * k;
        if (i) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
    }
    ctx.stroke();
    return;
  }
  if (forma === "esfera") {
    const r = Math.min(w, h) / 2;
    const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.05, 0, 0, r);
    g.addColorStop(0, clarear(cor, 0.85));
    g.addColorStop(0.35, cor);
    g.addColorStop(0.9, escurecer(cor, 0.75));
    g.addColorStop(1, escurecer(cor, 0.35));
    ctx.fillStyle = g;
    ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (forma === "anel") {
    const espessura = Math.min(w, h) * 0.2;
    const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    for (const [ponto, tom] of [[0, clarear(cor, 0.8)], [0.3, cor], [0.55, escurecer(cor, 0.7)], [0.75, clarear(cor, 0.45)], [1, escurecer(cor, 0.5)]] as const) g.addColorStop(ponto, tom);
    ctx.strokeStyle = g;
    ctx.lineWidth = espessura;
    ctx.ellipse(0, 0, Math.max(1, (w - espessura) / 2), Math.max(1, (h - espessura) / 2), 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = cor;
    if (forma === "elipse") ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
    else if (forma === "arco") arco(ctx, -w / 2, -h / 2, w, h);
    else if (forma === "fita" || forma === "rasgado") irregular(ctx, w, h, forma === "fita");
    else if (forma === "brilho") {
      ctx.moveTo(0, -h / 2);
      for (const [x, y] of [[w / 2, 0], [0, h / 2], [-w / 2, 0], [0, -h / 2]]) ctx.quadraticCurveTo(0, 0, x, y);
    } else ctx.roundRect(-w / 2, -h / 2, w, h, Math.min(raio, w / 2, h / 2));
    ctx.fill();
  }
}

function mancha(ctx: CanvasRenderingContext2D, x: number, y: number, raio: number, cor: string, a: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, raio);
  g.addColorStop(0, alfa(cor, a));
  g.addColorStop(1, alfa(cor, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - raio, y - raio, raio * 2, raio * 2);
}

const fonteDaCamada = (c: CamadaDeTexto) => `${c.peso} ${c.tamanho}px "${FONTES[c.fonte]}"`;
const medidor = () => document.createElement("canvas").getContext("2d")!;

// Altura do texto livre depende de quantas linhas ele ocupa.
export function alturaDoTexto(c: CamadaDeTexto, ctx = medidor()) {
  ctx.font = fonteDaCamada(c);
  return Math.max(1, quebrar(ctx, lerDestaques(c.texto).limpo, c.w).length) * c.tamanho * 1.15;
}

// Adesivo: a silhueta branca, empurrada em volta, vira o contorno do recorte.
function colar(peca: HTMLCanvasElement, folga: number) {
  const branca = document.createElement("canvas");
  branca.width = peca.width;
  branca.height = peca.height;
  const b = branca.getContext("2d")!;
  b.drawImage(peca, 0, 0);
  b.globalCompositeOperation = "source-in";
  b.fillStyle = "#ffffff";
  b.fillRect(0, 0, peca.width, peca.height);
  const saida = document.createElement("canvas");
  saida.width = Math.round(peca.width + folga * 2);
  saida.height = Math.round(peca.height + folga * 2);
  const s = saida.getContext("2d")!;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    s.drawImage(branca, folga + Math.cos(a) * folga, folga + Math.sin(a) * folga);
  }
  s.drawImage(peca, folga, folga);
  return saida;
}

// Preto e branco com contraste, pixel a pixel: o `filter` do canvas não existe no Safari.
function filtrar(tela: HTMLCanvasElement, comGrao: boolean) {
  const ctx = tela.getContext("2d")!;
  const dados = ctx.getImageData(0, 0, tela.width, tela.height);
  const px = dados.data;
  let semente = 7;
  for (let i = 0; i < px.length; i += 4) {
    let tom = (px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114 - 128) * 1.18 + 128;
    if (comGrao) {
      semente = (semente * 16807) % 2147483647;
      tom += (semente % 71) - 35;
    }
    px[i] = px[i + 1] = px[i + 2] = tom;
  }
  ctx.putImageData(dados, 0, 0);
}

function desenharCamada(ctx: CanvasRenderingContext2D, c: Camada, escala: number, cor: string, imagens?: Imagens) {
  const h = c.tipo === "texto" ? alturaDoTexto(c, ctx) : c.h;
  ctx.save();
  ctx.translate(c.x + c.w / 2, c.y + h / 2);
  ctx.rotate((c.giro * Math.PI) / 180);
  ctx.globalAlpha = c.opacidade / 100;
  const sombra = () => {
    if (!c.sombra) return;
    if (c.sombraDura) {
      ctx.shadowColor = "#111111";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = ctx.shadowOffsetY = (4 + c.sombra * 0.2) * escala;
      return;
    }
    // A sombra do canvas ignora a escala, por isso o ajuste.
    ctx.shadowColor = `rgba(0,0,0,${(c.sombra / 100) * 0.6})`;
    ctx.shadowBlur = (12 + c.sombra * 0.5) * escala;
    ctx.shadowOffsetY = (4 + c.sombra * 0.16) * escala;
  };
  const x = -c.w / 2;
  const y = -h / 2;
  const tom = (valor: string) => (valor === "marca" ? cor : valor);
  // Contorna o caminho atual, já sem sombra.
  const contornar = () => {
    if (!c.borda) return;
    ctx.shadowColor = "transparent";
    ctx.strokeStyle = tom(c.borda.cor);
    ctx.lineWidth = c.borda.largura;
    ctx.stroke();
  };
  if (c.tipo === "texto") {
    sombra();
    ctx.font = fonteDaCamada(c);
    ctx.textBaseline = "top";
    ctx.textAlign = c.alinhar;
    const ancora = c.alinhar === "left" ? x : c.alinhar === "center" ? 0 : -x;
    const marcado = lerDestaques(c.texto);
    const linhas = quebrar(ctx, marcado.limpo, c.w);
    if (c.caixa) {
      const maior = Math.max(0, ...linhas.map((l) => ctx.measureText(l).width));
      const folga = c.tamanho * 0.6;
      const inicio = c.alinhar === "left" ? x : c.alinhar === "center" ? -maior / 2 : -x - maior;
      ctx.fillStyle = tom(c.caixa);
      ctx.beginPath();
      ctx.roundRect(inicio - folga, y - folga * 0.45, maior + folga * 2, h + folga * 0.7, c.borda ? 6 : linhas.length > 1 ? folga : (h + folga) / 2);
      ctx.fill();
      contornar();
      ctx.shadowColor = "transparent";
    }
    escrever(ctx, linhas, marcado, ancora, y, c.tamanho * 1.15, tom(c.cor), c.caixa ? tom(c.cor) : clarear(cor, 0.25));
  } else if (c.tipo === "peca") {
    sombra();
    desenharPeca(ctx, c, x, y, c.w, h, tom(c.cor));
  } else if (c.tipo === "forma") {
    sombra();
    desenharForma(ctx, c.forma, c.w, h, c.raio, tom(c.cor));
    if (c.forma !== "seta" && c.forma !== "rabisco" && c.forma !== "degrade") contornar();
  } else {
    const img = c.tipo === "foto" ? (imagens?.get(c.imagem) ?? fotoPronta(c.imagem)) : pecaPronta(c.elemento, c.acabamento);
    if (img) {
      // Recorta num canvas à parte: assim a sombra e o brilho seguem o contorno do recorte.
      const peca = document.createElement("canvas");
      peca.width = Math.max(1, Math.round(c.w * escala));
      peca.height = Math.max(1, Math.round(h * escala));
      const px = peca.getContext("2d")!;
      px.scale(escala, escala);
      const moldar = (alvo: CanvasRenderingContext2D, ax: number, ay: number) => {
        alvo.beginPath();
        if (c.tipo === "foto" && c.mascara === "arco") arco(alvo, ax, ay, c.w, h);
        else if (c.tipo === "foto" && c.mascara === "circulo") alvo.ellipse(ax + c.w / 2, ay + h / 2, c.w / 2, h / 2, 0, 0, Math.PI * 2);
        else alvo.roundRect(ax, ay, c.w, h, c.tipo === "foto" ? Math.min(c.raio, c.w / 2, h / 2) : 0);
      };
      px.save();
      if (c.tipo === "foto" && (c.raio || c.mascara)) {
        moldar(px, 0, 0);
        px.clip();
      }
      // Recorte apoia embaixo e aparece inteiro; foto comum preenche a moldura. Zoom e foco enquadram.
      const solta = c.tipo === "foto" && c.recorte;
      const k = (solta ? Math.min : Math.max)(c.w / img.width, h / img.height) * ((c.tipo === "foto" ? (c.zoom ?? 100) : 100) / 100);
      const foco = c.tipo === "foto" && c.foco ? c.foco : { x: 50, y: solta ? 100 : 50 };
      const largo = img.width * k;
      const alto = img.height * k;
      const pintar = () => px.drawImage(img, (c.w - largo) * (foco.x / 100), (h - alto) * (foco.y / 100), largo, alto);
      pintar();
      if (c.tipo === "elemento" && c.tingir) {
        // Multiplica a cor sobre a peça branca (mantém a sombra), devolve a luz e recorta o contorno.
        px.globalCompositeOperation = "multiply";
        px.fillStyle = cor;
        px.fillRect(0, 0, c.w, h);
        px.globalCompositeOperation = "soft-light";
        pintar();
        px.globalCompositeOperation = "screen";
        px.globalAlpha = 0.14;
        pintar();
        px.globalAlpha = 1;
        px.globalCompositeOperation = "destination-in";
        pintar();
      }
      px.restore();
      if (c.tipo === "foto" && c.filtro) filtrar(peca, c.filtro === "granulado");
      const folga = c.adesivo ? 14 : 0;
      const final = folga ? colar(peca, folga * escala) : peca;
      const por = () => ctx.drawImage(final, x - folga, y - folga, c.w + folga * 2, h + folga * 2);
      if (c.brilho) {
        ctx.shadowColor = alfa(cor, c.brilho / 100);
        ctx.shadowBlur = (30 + c.brilho) * escala;
        por();
        ctx.shadowColor = "transparent";
      }
      sombra();
      por();
      if (c.borda) {
        moldar(ctx, x, y);
        contornar();
      }
    }
  }
  ctx.restore();
}

type Item = { chave?: TextoDoSlide; destaque?: string; tarja?: boolean; italico?: boolean; familia?: string; texto: string; peso: number; corpo: number; linha: number; cor: string; alfa?: number; aperto?: number; botao?: boolean };
type Area = { topo: number; base: number; ancora: "topo" | "meio" | "base"; centro: boolean };

export function desenhar(canvas: HTMLCanvasElement, slide: Slide, opcoes: Opcoes, largura = LARGURA): Caixas {
  const caixas: Caixas = {};
  const { formato, marca, indice, total, imagens, marcaDagua = !VERSAO_ABERTA } = opcoes;
  const f = FORMATOS[formato];
  const H = f.altura;
  canvas.width = largura;
  canvas.height = Math.round((H * largura) / LARGURA);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(largura / LARGURA, largura / LARGURA);
  ctx.textBaseline = "top";
  const familia = (slide.fonteTexto && FONTES[slide.fonteTexto]) || FONTES[marca.font as keyof typeof FONTES] || FONTES.moderna;
  const fonte = (peso: number, px: number, de: string = familia, italico = false) => `${italico ? "italic " : ""}${PESO_UNICO.includes(de) ? 400 : peso} ${px}px "${de}"`;
  const escalaDaTela = largura / LARGURA;

  const cor = /^#[0-9a-f]{6}$/i.test(marca.color) ? marca.color : "#F472B6";
  const foto = slide.fundo === "imagem" ? (imagens?.get(slide.imagem ?? "") ?? fotoPronta(slide.imagem ?? "")) : undefined;
  const veu = slide.veu ?? (foto ? 55 : 0);
  const cheio = slide.fundo === "cor";
  const noite = slide.fundo === "noite";
  const papel = slide.fundo === "papel";
  const livre = !foto && !cheio && slide.corFundo && /^#[0-9a-f]{6}$/i.test(slide.corFundo) ? slide.corFundo : undefined;
  const escuro = !!foto || veu > 40 || (livre ? !ehClara(livre) : noite || (!cheio && !papel && marca.theme === "escuro"));
  // "noite" e "papel" levam um toque da cor da marca no próprio fundo.
  const base = livre ? livre : cheio ? cor : noite ? escurecer(cor, 0.94) : papel ? clarear(cor, 0.95) : escuro ? "#121118" : "#FFFFFF";
  const tintaPadrao = (cheio && veu <= 40 ? !ehClara(cor) : escuro) ? "#FFFFFF" : "#17141F";
  const tinta = slide.corTexto && /^#[0-9a-f]{6}$/i.test(slide.corTexto) ? slide.corTexto : tintaPadrao;
  // Texto de destaque precisa de contraste: escurece cores claras no fundo branco.
  const destaque = cheio ? tinta : escuro ? clarear(cor, 0.4) : ehClara(cor) ? `rgb(${rgb(cor).map((c) => Math.round(c * 0.62)).join(",")})` : cor;
  const sobreCor = ehClara(cor) ? "#17141F" : "#FFFFFF";

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, LARGURA, H);
  const forca = escuro ? 0.55 : 0.4;
  if (foto) {
    const escala = Math.max(LARGURA / foto.width, H / foto.height);
    ctx.drawImage(foto, (LARGURA - foto.width * escala) * ((slide.focoDoFundo ?? 50) / 100), (H - foto.height * escala) / 2, foto.width * escala, foto.height * escala);
  } else if (livre) {
    // Cor própria: o fundo fica chapado.
  } else if (noite) {
    mancha(ctx, LARGURA * 0.78, H * 0.42, 720, cor, 0.55);
    mancha(ctx, LARGURA * 0.1, H * 1.02, 760, cor, 0.42);
    mancha(ctx, LARGURA * 0.5, -120, 520, cor, 0.2);
  } else if (papel) {
    mancha(ctx, LARGURA * 0.5, H * 0.55, 700, "#ffffff", 0.9);
    mancha(ctx, LARGURA, H, 620, cor, 0.18);
  } else if (slide.fundo === "gradiente") {
    const g = ctx.createLinearGradient(0, 0, LARGURA * 0.4, H);
    g.addColorStop(0, alfa(cor, 0));
    g.addColorStop(1, alfa(cor, forca));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, LARGURA, H);
  } else if (slide.fundo === "manchas") {
    mancha(ctx, 960, 200, 640, cor, forca);
    mancha(ctx, 0, H * 0.55, 480, cor, forca * 0.6);
    mancha(ctx, 900, H, 520, cor, forca * 0.5);
  } else if (slide.fundo === "aneis") {
    ctx.strokeStyle = alfa(cor, forca * 0.7);
    ctx.lineWidth = 36;
    for (const raio of [180, 300, 420]) {
      ctx.beginPath();
      ctx.arc(LARGURA, 0, raio, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Véu: escurece o fundo (mais embaixo) para o texto continuar legível.
  if (veu) {
    const v = ctx.createLinearGradient(0, 0, 0, H);
    v.addColorStop(0, `rgba(10,8,16,${veu / 100})`);
    v.addColorStop(0.45, `rgba(10,8,16,${(veu / 100) * 0.82})`);
    v.addColorStop(1, `rgba(10,8,16,${Math.min(0.95, (veu / 100) * 1.45)})`);
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, LARGURA, H);
  }

  if (slide.textura) {
    ctx.save();
    ctx.globalAlpha = escuro && slide.textura === "amassado" ? 0.45 : 1;
    ctx.drawImage(textura(slide.textura, H), 0, 0);
    ctx.restore();
  }
  if (slide.granulado) granulado(ctx, H);

  const dividido = slide.layout === "dividido";
  const meio = Math.round(H * 0.52);
  if (dividido) {
    ctx.fillStyle = cheio ? "rgba(0,0,0,0.22)" : cor;
    ctx.fillRect(0, 0, LARGURA, meio);
  }
  const tintaDoTopo = dividido ? (cheio ? tinta : sobreCor) : tinta;

  const g = slide.gigante;
  if (g?.texto) {
    const centro = g.y !== undefined ? (H * g.y) / 100 : H * (slide.layout === "capa" || slide.layout === "topo" ? 0.66 : 0.5);
    const corDela = g.cor ? (g.cor === "marca" ? cor : g.cor) : destaque;
    caixas.gigante = textoGigante(ctx, g, FONTES[g.fonte ?? slide.fonteTitulo ?? "moderna"] ?? familia, corDela, centro, !!g.cor);
  }

  for (const c of slide.camadas ?? []) if (c.atras) desenharCamada(ctx, c, escalaDaTela, cor, imagens);

  // Assinatura: logo enviado ou nome da marca
  const emTres = slide.cabecalho?.mostrar && (slide.cabecalho.estilo === "tres" || slide.cabecalho.estilo === "pilulas") ? slide.cabecalho : undefined;
  const logo = emTres ? undefined : imagens?.get(marca.logoId ?? "");
  const cabecalho = !emTres && slide.cabecalho?.mostrar ? slide.cabecalho : undefined;
  if (emTres) {
    const [a = "", b = ""] = emTres.texto.split("/").map((t) => t.trim());
    const itens = [a, marca.handle || marca.name, b];
    ctx.textBaseline = "middle";
    ctx.fillStyle = tintaDoTopo;
    ctx.font = fonte(500, 25);
    itens.forEach((item, i) => {
      if (!item) return;
      const cx = [MARGEM, LARGURA / 2, LARGURA - MARGEM][i];
      ctx.textAlign = (["left", "center", "right"] as const)[i];
      if (emTres.estilo === "pilulas") {
        const w = Math.min(280, ctx.measureText(item).width + 52);
        ctx.fillStyle = escuro ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.08)";
        ctx.beginPath();
        ctx.roundRect(i === 0 ? cx : i === 1 ? cx - w / 2 : cx - w, f.topo - 2, w, 52, 26);
        ctx.fill();
        ctx.fillStyle = tintaDoTopo;
        ctx.textAlign = "center";
        ctx.fillText(item, i === 0 ? cx + w / 2 : i === 1 ? cx : cx - w / 2, f.topo + 25, w - 36);
      } else ctx.fillText(item, cx, f.topo + 24, 290);
    });
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
  } else if (cabecalho) {
    ctx.fillStyle = tintaDoTopo;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.font = fonte(700, 30);
    ctx.fillText(String(indice + 1).padStart(2, "0"), MARGEM, f.topo + 24);
    ctx.globalAlpha = 0.65;
    ctx.font = fonte(500, 24);
    ctx.fillText(cabecalho.texto, MARGEM + 76, f.topo + 24, 520);
    ctx.globalAlpha = 1;
    ctx.textBaseline = "top";
  }
  if (logo) {
    const escala = Math.min(64 / logo.height, (cabecalho ? 220 : 300) / logo.width);
    const lx = cabecalho ? LARGURA - MARGEM - logo.width * escala : MARGEM;
    // Sobre cor ou foto, uma base branca mantém qualquer logo visível.
    if (cheio || dividido || escuro) {
      ctx.fillStyle = "rgba(255,255,255,0.94)";
      ctx.beginPath();
      ctx.roundRect(lx - 18, f.topo - 14, logo.width * escala + 36, logo.height * escala + 28, 18);
      ctx.fill();
    }
    ctx.drawImage(logo, lx, f.topo, logo.width * escala, logo.height * escala);
  } else if (cabecalho) {
    ctx.fillStyle = tintaDoTopo;
    ctx.font = fonte(700, 28);
    ctx.textAlign = "right";
    ctx.fillText(marca.name, LARGURA - MARGEM, f.topo + 9, 300);
    ctx.textAlign = "left";
  } else if (!emTres) {
    ctx.fillStyle = dividido || cheio ? tintaDoTopo : cor;
    ctx.beginPath();
    ctx.roundRect(MARGEM, f.topo + 2, 42, 42, [21, 21, 21, 6]);
    ctx.fill();
    ctx.fillStyle = tintaDoTopo;
    ctx.font = fonte(700, 32);
    ctx.fillText(marca.name, MARGEM + 60, f.topo + 7);
  }

  const larguraTexto = LARGURA - MARGEM * 2;
  const tom = (valor: string) => (valor === "marca" ? cor : valor);
  const condensada = slide.fonteTitulo === "impacto";
  const corpo = formato === "quadrado" ? 82 : 94;

  // Escreve uma pilha de textos dentro de uma área, diminuindo até caber.
  function pilha(itens: Item[], area: Area) {
    const cheios = itens.filter((i) => i.texto.trim());
    const montar = (k: number) => {
      const blocos = cheios.map((i) => {
        ctx.font = fonte(i.peso, i.corpo * k, i.familia, i.italico);
        ctx.letterSpacing = `${(i.aperto ?? 0) * i.corpo * k}px`;
        const marcado = lerDestaques(i.texto);
        const outra = i.destaque && fonte(700, i.corpo * k * (i.destaque === FONTES.assinatura ? 1.35 : 1), i.destaque, COM_ITALICO.includes(i.destaque));
        const linhas = i.botao ? [i.texto] : quebrar(ctx, marcado.limpo, larguraTexto, marcado.marcas, outra);
        // Uma palavra que não cabe na linha também pede letra menor.
        const estoura = !i.botao && marcado.limpo.split(/\s+/).some((p) => medir(ctx, p, marcado.limpo.indexOf(p), marcado.marcas, outra) > larguraTexto);
        return { ...i, outra, marcado, linhas, estoura, altura: i.botao ? 84 * k : linhas.length * i.linha * k };
      });
      const altura = blocos.reduce((s, b) => s + b.altura, 0) + 34 * k * Math.max(0, blocos.length - 1);
      return { blocos, altura, k, estoura: blocos.some((b) => b.estoura) };
    };
    let m = montar(1);
    while ((m.altura > area.base - area.topo || m.estoura) && m.k > 0.35) m = montar(m.k - 0.05);

    let y = area.ancora === "topo" ? area.topo : area.ancora === "base" ? area.base - m.altura : area.topo + (area.base - area.topo - m.altura) / 2;
    const inicio = y;
    const x = area.centro ? LARGURA / 2 : MARGEM;
    for (const b of m.blocos) {
      ctx.font = fonte(b.peso, b.corpo * m.k, b.familia, b.italico);
      ctx.letterSpacing = `${(b.aperto ?? 0) * b.corpo * m.k}px`;
      ctx.textAlign = area.centro ? "center" : "left";
      // Texto arrastado ou redimensionado pela pessoa: muda só no desenho, o resto da pilha fica.
      const largo = b.botao
        ? Math.min(larguraTexto, ctx.measureText(b.texto).width + 80 * m.k)
        : Math.min(larguraTexto, Math.max(...b.linhas.map((l) => ctx.measureText(l).width)) + (b.tarja ? 28 : 8));
      const ajuste = b.chave ? slide.ajustes?.[b.chave] : undefined;
      const zoom = (ajuste?.escala ?? 100) / 100;
      const cx = area.centro ? LARGURA / 2 : MARGEM + largo / 2;
      const cy = y + b.altura / 2;
      ctx.save();
      if (ajuste) {
        ctx.translate(cx + ajuste.x, cy + ajuste.y);
        ctx.scale(zoom, zoom);
        ctx.translate(-cx, -cy);
      }
      if (b.chave) caixas[b.chave] = { x: cx + (ajuste?.x ?? 0) - (largo * zoom) / 2, y: cy + (ajuste?.y ?? 0) - (b.altura * zoom) / 2, w: largo * zoom, h: b.altura * zoom, corpo: b.corpo * m.k * zoom };
      if (b.botao) {
        const w = Math.min(larguraTexto, ctx.measureText(b.texto).width + 80 * m.k);
        const px = area.centro ? (LARGURA - w) / 2 : MARGEM;
        const estilo = slide.botao ?? "pilula";
        ctx.beginPath();
        ctx.roundRect(px, y, w, b.altura, estilo === "pilula" ? b.altura / 2 : 0);
        if (estilo === "linha") {
          ctx.strokeStyle = tinta;
          ctx.lineWidth = 2;
          ctx.stroke();
        } else {
          if (estilo === "bloco") {
            ctx.shadowColor = "#111111";
            ctx.shadowOffsetX = ctx.shadowOffsetY = 10 * escalaDaTela;
          }
          ctx.fillStyle = cheio || foto ? "#FFFFFF" : cor;
          ctx.fill();
          ctx.shadowColor = "transparent";
          ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
          if (estilo === "bloco") {
            ctx.strokeStyle = "#111111";
            ctx.lineWidth = 4;
            ctx.stroke();
          }
        }
        ctx.fillStyle = estilo === "linha" ? tinta : cheio ? cor : foto ? "#17141F" : sobreCor;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(b.texto, px + w / 2, y + b.altura / 2, w - 40);
        ctx.textBaseline = "top";
      } else {
        ctx.globalAlpha = b.alfa ?? 1;
        if (slide.sombraTexto) {
          ctx.shadowColor = "rgba(0,0,0,0.45)";
          ctx.shadowBlur = 24 * escalaDaTela;
          ctx.shadowOffsetY = 6 * escalaDaTela;
        }
        escrever(ctx, b.linhas, b.marcado, x, y, b.linha * m.k, b.cor, destaque, b.tarja ? { fundo: cor, tinta: sobreCor, altura: b.corpo * m.k } : undefined, b.outra);
        ctx.shadowColor = "transparent";
        ctx.globalAlpha = 1;
      }
      ctx.restore();
      y += b.altura + 34 * m.k;
    }
    ctx.letterSpacing = "0px";
    return inicio;
  }

  const chamada: Item = { chave: "chamada", texto: slide.chamada, peso: 500, corpo: 34, linha: 44, cor: destaque };
  const titulo: Item = { chave: "titulo", familia: slide.fonteTitulo && FONTES[slide.fonteTitulo], texto: slide.caixaAlta ? slide.titulo.toUpperCase() : slide.titulo, peso: 700, corpo, linha: corpo * 1.08, cor: tinta, aperto: -0.025, italico: slide.italico, tarja: slide.marcaTexto, destaque: slide.fonteDestaque && FONTES[slide.fonteDestaque] };
  if (slide.pesoTitulo) titulo.peso = slide.pesoTitulo;
  if (condensada) Object.assign(titulo, { corpo: corpo * 1.65, linha: corpo * 1.6, aperto: 0 });
  else if (slide.layout === "capa" || slide.layout === "topo") Object.assign(titulo, { corpo: corpo * 1.12, linha: corpo * 1.18 });
  const reduz = (slide.escalaTitulo ?? 100) / 100;
  titulo.corpo *= reduz;
  titulo.linha *= reduz;
  const sub: Item = { chave: "sub", texto: slide.sub, peso: 300, corpo: 40, linha: 57, cor: tinta, alfa: 0.84 };
  const botao: Item = { chave: "cta", texto: slide.cta, peso: 700, corpo: 34, linha: 40, cor: tinta, botao: true };
  const areaTopo = f.topo + 120;
  const areaBase = H - f.base - 90;
  const toda = { topo: areaTopo, base: areaBase };

  if (dividido) {
    pilha([{ ...chamada, cor: tintaDoTopo }, { ...titulo, cor: tintaDoTopo }], { topo: areaTopo, base: meio - 60, ancora: "base", centro: false });
    pilha([sub, botao], { topo: meio + 70, base: areaBase, ancora: "topo", centro: false });
  } else if (slide.layout === "numero") {
    // A chamada vira o número (ou a palavra) em tamanho gigante.
    pilha([{ ...chamada, peso: 700, corpo: 220, linha: 230, aperto: -0.04 }, titulo, sub, botao], { ...toda, ancora: "base", centro: false });
  } else if (slide.layout === "citacao") {
    ctx.fillStyle = destaque;
    ctx.font = fonte(700, 240);
    ctx.textAlign = "center";
    ctx.fillText("\u201C", LARGURA / 2, areaTopo);
    pilha([{ ...titulo, peso: 500, corpo: corpo * 0.86, linha: corpo }, sub, chamada, botao], { topo: areaTopo + 190, base: areaBase, ancora: "meio", centro: true });
  } else if (slide.layout === "destaque") {
    const grande = { ...titulo, corpo: titulo.corpo * 1.3, linha: titulo.linha * 1.28 };
    const y = pilha([chamada, grande, sub, botao], { topo: areaTopo + 40, base: areaBase, ancora: "topo", centro: false });
    ctx.fillStyle = destaque;
    ctx.fillRect(MARGEM, y - 40, 120, 12);
  } else if (slide.layout === "topo" || slide.layout === "capa") {
    // Texto em cima, deixando a metade de baixo para o objeto.
    pilha([chamada, titulo, sub, botao], { topo: areaTopo, base: Math.round(H * 0.5), ancora: "topo", centro: slide.layout === "capa" });
  } else {
    const centro = slide.layout === "centro";
    pilha([chamada, titulo, sub, botao], { ...toda, ancora: centro ? "meio" : "base", centro });
  }

  for (const c of slide.camadas ?? []) if (!c.atras) desenharCamada(ctx, c, escalaDaTela, cor, imagens);

  if (slide.moldura) {
    const { largura: l, recuo } = slide.moldura;
    ctx.strokeStyle = tom(slide.moldura.cor);
    ctx.lineWidth = l;
    ctx.strokeRect(recuo + l / 2, recuo + l / 2, LARGURA - recuo * 2 - l, H - recuo * 2 - l);
  }

  // Rodapé (o PDF do LinkedIn sai sem)
  if (formato !== "linkedin" && slide.rodape?.mostrar !== false) {
    const yr = H - f.base - 16;
    ctx.font = fonte(500, 28);
    ctx.fillStyle = tinta;
    ctx.globalAlpha = 0.6;
    ctx.textAlign = "left";
    ctx.fillText(slide.rodape?.texto || marca.handle || `${indice + 1} de ${total}`, MARGEM, yr, 600);
    ctx.globalAlpha = 1;
    ctx.textAlign = "right";
    ctx.fillStyle = destaque;
    if (indice < total - 1) ctx.fillText("Arraste", LARGURA - MARGEM, yr);
  }
  if (marcaDagua) {
    ctx.save();
    // No layout dividido fica só na metade de baixo, para não cruzar as duas cores.
    ctx.translate(LARGURA - 34, dividido ? H * 0.74 : H / 2);
    ctx.rotate(Math.PI / 2);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = fonte(700, 24);
    ctx.fillStyle = tinta;
    ctx.globalAlpha = 0.45;
    ctx.fillText("Feito com CazaTech Studio", 0, 0);
    ctx.restore();
  }
  return caixas;
}
