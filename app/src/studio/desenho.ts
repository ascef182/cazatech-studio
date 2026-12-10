// Desenha um slide em canvas: a prévia e o arquivo baixado saem do mesmo código.
import { FORMATOS, type DadosDaMarca, type Formato, type Slide } from "./opcoes";

export type Opcoes = { formato: Formato; marca: DadosDaMarca; indice: number; total: number; marcaDagua?: boolean };

const LARGURA = 1080;
const MARGEM = 96;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const alfa = (hex: string, a: number) => `rgba(${rgb(hex).join(",")},${a})`;
const clarear = (hex: string, q: number) => `rgb(${rgb(hex).map((c) => Math.round(c + (255 - c) * q)).join(",")})`;
const ehClara = (hex: string) => {
  const [r, g, b] = rgb(hex);
  return (r * 299 + g * 587 + b * 114) / 1000 > 150;
};

export const carregarFontes = () =>
  Promise.all([300, 500, 700].map((peso) => document.fonts.load(`${peso} 40px Satoshi`)));

function quebrar(ctx: CanvasRenderingContext2D, texto: string, largura: number) {
  const linhas: string[] = [];
  for (const paragrafo of texto.split("\n")) {
    let linha = "";
    for (let palavra of paragrafo.split(/\s+/).filter(Boolean)) {
      const junta = linha ? `${linha} ${palavra}` : palavra;
      if (ctx.measureText(junta).width <= largura) {
        linha = junta;
        continue;
      }
      if (linha) linhas.push(linha);
      // Palavra maior que a linha: corta por letras.
      while (ctx.measureText(palavra).width > largura && palavra.length > 1) {
        let n = palavra.length - 1;
        while (n > 1 && ctx.measureText(palavra.slice(0, n)).width > largura) n--;
        linhas.push(palavra.slice(0, n));
        palavra = palavra.slice(n);
      }
      linha = palavra;
    }
    if (linha) linhas.push(linha);
  }
  return linhas;
}

function mancha(ctx: CanvasRenderingContext2D, x: number, y: number, raio: number, cor: string, a: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, raio);
  g.addColorStop(0, alfa(cor, a));
  g.addColorStop(1, alfa(cor, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - raio, y - raio, raio * 2, raio * 2);
}

export function desenhar(canvas: HTMLCanvasElement, slide: Slide, opcoes: Opcoes, largura = LARGURA) {
  const { formato, marca, indice, total, marcaDagua = true } = opcoes;
  const f = FORMATOS[formato];
  const H = f.altura;
  canvas.width = largura;
  canvas.height = Math.round((H * largura) / LARGURA);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(largura / LARGURA, largura / LARGURA);
  ctx.textBaseline = "top";

  const cor = /^#[0-9a-f]{6}$/i.test(marca.color) ? marca.color : "#F472B6";
  const escuro = marca.theme === "escuro";
  const cheio = slide.fundo === "cor";
  const base = cheio ? cor : escuro ? "#121118" : "#FFFFFF";
  const tinta = (cheio ? !ehClara(cor) : escuro) ? "#FFFFFF" : "#17141F";
  // Texto de destaque precisa de contraste: escurece cores claras no fundo branco.
  const destaque = cheio ? tinta : escuro ? clarear(cor, 0.4) : ehClara(cor) ? `rgb(${rgb(cor).map((c) => Math.round(c * 0.62)).join(",")})` : cor;

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, LARGURA, H);
  const forca = escuro ? 0.55 : 0.4;
  if (slide.fundo === "gradiente") {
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

  // Assinatura da marca
  ctx.fillStyle = cheio ? tinta : cor;
  ctx.beginPath();
  ctx.roundRect(MARGEM, f.topo + 2, 42, 42, [21, 21, 21, 6]);
  ctx.fill();
  ctx.fillStyle = tinta;
  ctx.font = "700 32px Satoshi";
  ctx.fillText(marca.name, MARGEM + 60, f.topo + 7);

  // Bloco de texto: diminui até caber.
  const areaTopo = f.topo + 120;
  const areaBase = H - f.base - 90;
  const larguraTexto = LARGURA - MARGEM * 2;
  const centro = slide.layout === "centro";
  const grande = slide.layout === "destaque";
  const corpo = (formato === "quadrado" ? 82 : 94) * (grande ? 1.3 : 1);

  const montar = (k: number) => {
    const blocos = [
      { texto: slide.chamada, fonte: `500 ${34 * k}px Satoshi`, linha: 44 * k, cor: destaque, alfa: 1, espaco: 0 },
      { texto: slide.titulo, fonte: `700 ${corpo * k}px Satoshi`, linha: corpo * 1.07 * k, cor: tinta, alfa: 1, espaco: -0.03 * corpo * k },
      { texto: slide.sub, fonte: `300 ${40 * k}px Satoshi`, linha: 57 * k, cor: tinta, alfa: 0.82, espaco: 0 },
    ]
      .filter((b) => b.texto.trim())
      .map((b) => {
        ctx.font = b.fonte;
        ctx.letterSpacing = `${b.espaco}px`;
        return { ...b, linhas: quebrar(ctx, b.texto, larguraTexto) };
      });
    const vao = 34 * k;
    const botao = slide.cta.trim() ? 84 * k : 0;
    const altura = blocos.reduce((s, b) => s + b.linhas.length * b.linha, 0) + vao * Math.max(0, blocos.length - 1) + (botao ? botao + vao : 0);
    return { blocos, vao, botao, altura, k };
  };
  let m = montar(1);
  while (m.altura > areaBase - areaTopo && m.k > 0.4) m = montar(m.k - 0.05);

  let y = centro ? areaTopo + (areaBase - areaTopo - m.altura) / 2 : grande ? areaTopo + 40 : areaBase - m.altura;
  if (grande) {
    ctx.fillStyle = destaque;
    ctx.fillRect(MARGEM, y - 40, 120, 12);
  }
  const x = centro ? LARGURA / 2 : MARGEM;
  ctx.textAlign = centro ? "center" : "left";
  for (const b of m.blocos) {
    ctx.font = b.fonte;
    ctx.letterSpacing = `${b.espaco}px`;
    ctx.fillStyle = b.cor;
    ctx.globalAlpha = b.alfa;
    for (const linha of b.linhas) {
      ctx.fillText(linha, x, y);
      y += b.linha;
    }
    ctx.globalAlpha = 1;
    y += m.vao;
  }
  ctx.letterSpacing = "0px";
  if (m.botao) {
    ctx.font = `700 ${34 * m.k}px Satoshi`;
    const w = Math.min(larguraTexto, ctx.measureText(slide.cta).width + 80 * m.k);
    const inicio = centro ? (LARGURA - w) / 2 : MARGEM;
    ctx.fillStyle = cheio ? tinta : cor;
    ctx.beginPath();
    ctx.roundRect(inicio, y, w, m.botao, m.botao / 2);
    ctx.fill();
    ctx.fillStyle = cheio ? cor : ehClara(cor) ? "#17141F" : "#FFFFFF";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(slide.cta, inicio + w / 2, y + m.botao / 2, w - 40);
    ctx.textBaseline = "top";
  }

  // Rodapé (o PDF do LinkedIn sai sem)
  if (formato !== "linkedin") {
    const yr = H - f.base - 16;
    ctx.font = "500 28px Satoshi";
    ctx.fillStyle = tinta;
    ctx.globalAlpha = 0.55;
    ctx.textAlign = "left";
    ctx.fillText(marca.handle || `${indice + 1} de ${total}`, MARGEM, yr, 600);
    ctx.globalAlpha = 1;
    ctx.textAlign = "right";
    ctx.fillStyle = destaque;
    if (indice < total - 1) ctx.fillText("Arraste", LARGURA - MARGEM, yr);
  }
  if (marcaDagua) {
    ctx.save();
    ctx.translate(LARGURA - 34, H / 2);
    ctx.rotate(Math.PI / 2);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "700 24px Satoshi";
    ctx.fillStyle = tinta;
    ctx.globalAlpha = 0.45;
    ctx.fillText("Feito com CazaTech Studio", 0, 0);
    ctx.restore();
  }
}
