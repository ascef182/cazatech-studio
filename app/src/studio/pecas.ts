// Peças de rede social e texturas, desenhadas no canvas (sem logos de terceiros).
import { FONTES, type CamadaDePeca } from "./opcoes";

const SANS = FONTES.moderna;
const clara = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return (r * 299 + g * 587 + b * 114) / 1000 > 150;
};

function caixa(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, raio: number, cor: string) {
  ctx.fillStyle = cor;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, raio);
  ctx.fill();
}

// Escreve uma linha, diminuindo até caber na largura.
function linha(ctx: CanvasRenderingContext2D, texto: string, x: number, y: number, largura: number, corpo: number, cor: string, peso = 500, familia: string = SANS) {
  ctx.fillStyle = cor;
  ctx.font = `${peso} ${corpo}px "${familia}"`;
  ctx.fillText(texto, x, y, Math.max(1, largura));
}

// Quebra um parágrafo para caber na tela de um aparelho.
function bloco(ctx: CanvasRenderingContext2D, texto: string, largura: number) {
  const linhas: string[] = [];
  for (const paragrafo of texto.split("\n")) {
    let atual = "";
    for (const palavra of paragrafo.split(" ").filter(Boolean)) {
      const junta = atual ? `${atual} ${palavra}` : palavra;
      if (ctx.measureText(junta).width > largura && atual) {
        linhas.push(atual);
        atual = palavra;
      } else atual = junta;
    }
    if (atual) linhas.push(atual);
  }
  return linhas;
}

function naTela(ctx: CanvasRenderingContext2D, texto: string, x: number, y: number, w: number, h: number, cor: string) {
  const tinta = clara(cor) ? "#17141F" : "#FFFFFF";
  let corpo = w * 0.1;
  let linhas: string[] = [];
  for (; corpo > 8; corpo *= 0.92) {
    ctx.font = `500 ${corpo}px "${FONTES.display}"`;
    linhas = bloco(ctx, texto, w * 0.86);
    if (linhas.length * corpo * 1.2 <= h * 0.86) break;
  }
  ctx.fillStyle = tinta;
  ctx.textAlign = "center";
  linhas.forEach((l, i) => ctx.fillText(l, x + w / 2, y + h / 2 + (i - (linhas.length - 1) / 2) * corpo * 1.2, w * 0.9));
  ctx.textAlign = "left";
}

export function desenharPeca(ctx: CanvasRenderingContext2D, { peca, texto }: CamadaDePeca, x: number, y: number, w: number, h: number, cor: string) {
  const [a = "", b = "", c = ""] = texto.split("\n");
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  if (peca === "notificacao" || peca === "balao") {
    const escura = peca === "balao";
    caixa(ctx, x, y, w, h, h * 0.24, escura ? "rgba(38,38,44,0.92)" : "rgba(255,255,255,0.94)");
    ctx.shadowColor = "transparent";
    const lado = h * 0.56;
    caixa(ctx, x + h * 0.22, y + h * 0.22, lado, lado, lado * 0.26, cor);
    ctx.fillStyle = clara(cor) ? "#17141F" : "#FFFFFF";
    ctx.beginPath();
    ctx.arc(x + h * 0.22 + lado / 2, y + h / 2, lado * 0.22, 0, Math.PI * 2);
    ctx.fill();
    const tx = x + h * 0.22 + lado + h * 0.2;
    const resto = x + w - tx - h * 0.25;
    linha(ctx, a, tx, y + h * (b ? 0.35 : 0.5), resto, h * 0.27, escura ? "#FFFFFF" : "#17141F", 700);
    if (b) linha(ctx, b, tx, y + h * 0.67, resto, h * 0.25, escura ? "#D7D7DE" : "#55525F");
  } else if (peca === "selo") {
    const r = Math.min(w, h) / 2;
    const cx = x + w / 2;
    const cy = y + h / 2;
    ctx.fillStyle = cor;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowColor = "transparent";
    const tinta = clara(cor) ? "#111111" : "#FFFFFF";
    // Primeira linha em volta do círculo; as outras no meio.
    const volta = `${a.toUpperCase()} • `.repeat(Math.max(1, Math.round(34 / Math.max(1, a.length + 3))));
    ctx.fillStyle = tinta;
    ctx.font = `700 ${r * 0.14}px "${SANS}"`;
    ctx.textAlign = "center";
    [...volta].forEach((letra, i) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((i / volta.length) * Math.PI * 2);
      ctx.fillText(letra, 0, -r * 0.82);
      ctx.restore();
    });
    const meio = [b, c].filter(Boolean);
    meio.forEach((l, i) => linha(ctx, l, cx, cy + (i - (meio.length - 1) / 2) * r * 0.32, r * 1.2, r * 0.28, tinta, 700, FONTES.pesada));
    ctx.textAlign = "left";
  } else if (peca === "barra") {
    caixa(ctx, x, y, w, h, h / 2, "rgba(128,128,140,0.34)");
    ctx.shadowColor = "transparent";
    const partes = [a, b, c].filter(Boolean);
    partes.forEach((p, i) => {
      const px = x + (w / partes.length) * i + h * 0.22;
      ctx.fillStyle = i === 0 ? cor : "#FFFFFF";
      ctx.beginPath();
      ctx.arc(px + h * 0.28, y + h / 2, h * 0.28, 0, Math.PI * 2);
      ctx.fill();
      linha(ctx, p, px + h * 0.7, y + h / 2, w / partes.length - h * 1.05, h * 0.23, "#FFFFFF", 500);
    });
  } else if (peca === "arraste") {
    caixa(ctx, x, y, w, h, h / 2, "rgba(140,140,150,0.42)");
    ctx.shadowColor = "transparent";
    ctx.letterSpacing = `${h * 0.12}px`;
    linha(ctx, (a || "ARRASTE").toUpperCase(), x + h * 0.6, y + h / 2, w - h * 1.8, h * 0.38, "#FFFFFF", 700);
    ctx.letterSpacing = "0px";
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(x + w - h / 2, y + h / 2, h * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#17141F";
    ctx.lineWidth = h * 0.08;
    ctx.beginPath();
    ctx.moveTo(x + w - h * 0.56, y + h * 0.37);
    ctx.lineTo(x + w - h * 0.43, y + h / 2);
    ctx.lineTo(x + w - h * 0.56, y + h * 0.63);
    ctx.stroke();
  } else if (peca === "nota") {
    caixa(ctx, x, y, w, h, 4, cor);
    ctx.shadowColor = "transparent";
    const linhas = texto.split("\n").slice(0, 4);
    ctx.textAlign = "center";
    linhas.forEach((l, i) => linha(ctx, l, x + w / 2, y + h / 2 + (i - (linhas.length - 1) / 2) * (h / 4.4), w * 0.88, h / 5, clara(cor) ? "#2B2118" : "#FFFFFF", 700, FONTES.manuscrita));
    ctx.textAlign = "left";
  } else if (peca === "codigo") {
    caixa(ctx, x, y, w, h, 6, "#F4F2EC");
    ctx.shadowColor = "transparent";
    ctx.fillStyle = "#161616";
    let semente = 11;
    for (let px = x + w * 0.07; px < x + w * 0.93; ) {
      semente = (semente * 16807) % 2147483647;
      const largo = ((semente % 3) + 1) * (w / 130);
      ctx.fillRect(px, y + h * 0.12, largo, h * 0.56);
      px += largo + w / 90;
    }
    ctx.textAlign = "center";
    linha(ctx, a, x + w / 2, y + h * 0.83, w * 0.9, h * 0.2, "#161616");
    ctx.textAlign = "left";
  } else if (peca === "celular") {
    caixa(ctx, x, y, w, h, w * 0.13, "#16161A");
    ctx.shadowColor = "transparent";
    const borda = w * 0.04;
    caixa(ctx, x + borda, y + borda, w - borda * 2, h - borda * 2, w * 0.095, cor);
    caixa(ctx, x + w * 0.34, y + borda * 1.7, w * 0.32, w * 0.075, w * 0.04, "#16161A");
    naTela(ctx, texto, x + borda, y + borda + w * 0.1, w - borda * 2, h - borda * 2 - w * 0.2, cor);
  } else {
    // Notebook: tela em cima, base embaixo.
    const tela = h * 0.86;
    caixa(ctx, x + w * 0.07, y, w * 0.86, tela, w * 0.022, "#17171B");
    ctx.shadowColor = "transparent";
    const borda = w * 0.022;
    caixa(ctx, x + w * 0.07 + borda, y + borda, w * 0.86 - borda * 2, tela - borda * 2, w * 0.008, cor);
    caixa(ctx, x, y + tela, w, h - tela, [0, 0, (h - tela) * 0.8, (h - tela) * 0.8] as unknown as number, "#C9CBD1");
    caixa(ctx, x + w * 0.42, y + tela, w * 0.16, (h - tela) * 0.28, 4, "#9A9DA6");
    naTela(ctx, texto, x + w * 0.07 + borda, y + borda, w * 0.86 - borda * 2, tela - borda * 2, cor);
  }
}

const texturas = new Map<string, HTMLCanvasElement>();

// Sempre o mesmo desenho: a prévia e o arquivo baixado saem iguais.
export function textura(tipo: "amassado" | "trama", altura: number) {
  const chave = `${tipo}-${altura}`;
  let tela = texturas.get(chave);
  if (tela) return tela;
  tela = document.createElement("canvas");
  tela.width = 1080;
  tela.height = altura;
  const ctx = tela.getContext("2d")!;
  if (tipo === "trama") {
    for (let y = 0; y < altura; y += 5) {
      ctx.fillStyle = "rgba(128,128,128,0.09)";
      ctx.fillRect(0, y, 1080, 2);
    }
    for (let x = 0; x < 1080; x += 5) {
      ctx.fillStyle = "rgba(128,128,128,0.05)";
      ctx.fillRect(x, 0, 2, altura);
    }
  } else {
    let semente = 3;
    const sorte = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
    // Papel amassado: facetas irregulares, cada uma pegando a luz de um lado.
    const colunas = 4;
    const linhas = 5;
    const pontos = Array.from({ length: linhas + 1 }, (_, j) =>
      Array.from({ length: colunas + 1 }, (_, i) => {
        const solto = (v: number, fim: number) => (v === 0 || v === fim ? 0 : sorte() - 0.5);
        return [((i + solto(i, colunas) * 0.8) * 1080) / colunas, ((j + solto(j, linhas) * 0.8) * altura) / linhas];
      }),
    );
    const faceta = (a: number[], b: number[], c: number[]) => {
      const g = ctx.createLinearGradient(a[0], a[1], (b[0] + c[0]) / 2, (b[1] + c[1]) / 2);
      const claro = sorte() > 0.5;
      g.addColorStop(0, claro ? "rgba(255,255,255,0.34)" : "rgba(0,0,0,0.075)");
      g.addColorStop(1, claro ? "rgba(0,0,0,0.035)" : "rgba(255,255,255,0.16)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.lineTo(c[0], c[1]);
      ctx.fill();
    };
    for (let j = 0; j < linhas; j++)
      for (let i = 0; i < colunas; i++) {
        const [a, b, c, d] = [pontos[j][i], pontos[j][i + 1], pontos[j + 1][i + 1], pontos[j + 1][i]];
        if (sorte() > 0.5) {
          faceta(a, b, c);
          faceta(c, d, a);
        } else {
          faceta(b, c, d);
          faceta(d, a, b);
        }
      }
  }
  texturas.set(chave, tela);
  return tela;
}
