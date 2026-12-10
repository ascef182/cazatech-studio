// Gera os arquivos no próprio navegador: nada é enviado a servidor.
import { zipSync } from "fflate";
import { carregarFontes, desenhar } from "./desenho";
import { carregarElementos } from "./elementos";
import { carregarFotos } from "./fotos";
import { FORMATOS, type DadosDaMarca, type Formato, type Imagens, type Slide } from "./opcoes";

type Pedido = { slides: Slide[]; marca: DadosDaMarca; formato: Formato; nome: string; imagens: Imagens; apenas?: number };

export const nomeDeArquivo = (nome: string) => nome.replace(/[^\p{L}\p{N} _-]/gu, "").trim().slice(0, 60) || "carrossel";

async function renderizar({ slides, marca, formato, imagens, apenas }: Pedido, tipo: "image/png" | "image/jpeg") {
  await Promise.all([carregarFontes(), carregarElementos(slides), carregarFotos(slides)]);
  const canvas = document.createElement("canvas");
  const saida: Uint8Array<ArrayBuffer>[] = [];
  for (const [indice, slide] of slides.entries()) {
    if (apenas !== undefined && indice !== apenas) continue;
    desenhar(canvas, slide, { marca, formato, indice, total: slides.length, imagens });
    const blob = await new Promise<Blob>((ok, erro) => canvas.toBlob((b) => (b ? ok(b) : erro(new Error("sem imagem"))), tipo, 0.92));
    saida.push(new Uint8Array(await blob.arrayBuffer()));
  }
  return saida;
}

// O app de desktop troca este passo por um "Salvar como" do sistema.
let salvarArquivo: ((blob: Blob, nome: string) => Promise<void>) | undefined;
export const definirSalvarArquivo = (fn: (blob: Blob, nome: string) => Promise<void>) => {
  salvarArquivo = fn;
};

function salvar(blob: Blob, nome: string) {
  if (salvarArquivo) return salvarArquivo(blob, nome);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function baixarZip(pedido: Pedido) {
  const arquivos = Object.fromEntries((await renderizar(pedido, "image/png")).map((b, i) => [`${String(i + 1).padStart(2, "0")}.png`, b]));
  // PNG já é comprimido: level 0 só empacota.
  await salvar(new Blob([zipSync(arquivos, { level: 0 })], { type: "application/zip" }), `${nomeDeArquivo(pedido.nome)}.zip`);
}

export async function baixarSlide(pedido: Pedido & { apenas: number }) {
  const [png] = await renderizar(pedido, "image/png");
  await salvar(new Blob([png], { type: "image/png" }), `${nomeDeArquivo(pedido.nome)}-${pedido.apenas + 1}.png`);
}

// PDF mínimo: uma página por slide, cada uma com a imagem JPEG inteira.
export function montarPdf(jpegs: Uint8Array[], largura: number, altura: number) {
  const codificar = new TextEncoder();
  const partes: Uint8Array[] = [];
  const posicoes: number[] = [];
  let tamanho = 0;
  const escrever = (p: string | Uint8Array) => {
    const b = typeof p === "string" ? codificar.encode(p) : p;
    partes.push(b);
    tamanho += b.length;
  };
  const objeto = (n: number, corpo: string, fluxo?: Uint8Array) => {
    posicoes[n] = tamanho;
    escrever(`${n} 0 obj\n${corpo}\n`);
    if (fluxo) {
      escrever("stream\n");
      escrever(fluxo);
      escrever("\nendstream\n");
    }
    escrever("endobj\n");
  };

  escrever("%PDF-1.4\n");
  objeto(1, "<< /Type /Catalog /Pages 2 0 R >>");
  objeto(2, `<< /Type /Pages /Count ${jpegs.length} /Kids [${jpegs.map((_, i) => `${3 + i * 3} 0 R`).join(" ")}] >>`);
  jpegs.forEach((jpeg, i) => {
    const pagina = 3 + i * 3;
    const desenho = `q ${largura} 0 0 ${altura} 0 0 cm /Im Do Q`;
    objeto(pagina, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${largura} ${altura}] /Resources << /XObject << /Im ${pagina + 2} 0 R >> >> /Contents ${pagina + 1} 0 R >>`);
    objeto(pagina + 1, `<< /Length ${desenho.length} >>`, codificar.encode(desenho));
    objeto(pagina + 2, `<< /Type /XObject /Subtype /Image /Width ${largura} /Height ${altura} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`, jpeg);
  });
  const total = 3 + jpegs.length * 3;
  const inicioDaTabela = tamanho;
  escrever(`xref\n0 ${total}\n0000000000 65535 f \n`);
  for (let n = 1; n < total; n++) escrever(`${String(posicoes[n]).padStart(10, "0")} 00000 n \n`);
  escrever(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${inicioDaTabela}\n%%EOF\n`);

  const pdf = new Uint8Array(tamanho);
  let i = 0;
  for (const p of partes) {
    pdf.set(p, i);
    i += p.length;
  }
  return pdf;
}

export async function baixarPdf(pedido: Pedido) {
  const pdf = montarPdf(await renderizar(pedido, "image/jpeg"), 1080, FORMATOS[pedido.formato].altura);
  await salvar(new Blob([pdf], { type: "application/pdf" }), `${nomeDeArquivo(pedido.nome)}.pdf`);
}

type PostDoMes = { data: string; nome: string; formato: Formato; legenda: string; slides: Slide[] };

// Uma pasta por post, em ordem de data, com as imagens e a legenda.
export async function baixarZipDoMes(posts: PostDoMes[], base: { marca: DadosDaMarca; imagens: Imagens; nome: string }, progresso: (feito: number, total: number) => void) {
  const arquivos: Record<string, Uint8Array> = {};
  const ordenados = [...posts].sort((a, b) => a.data.localeCompare(b.data));
  for (const [i, post] of ordenados.entries()) {
    progresso(i + 1, ordenados.length);
    let pasta = `${post.data} ${nomeDeArquivo(post.nome)}`;
    for (let n = 2; Object.keys(arquivos).some((a) => a.startsWith(`${pasta}/`)); n++) pasta = `${post.data} ${nomeDeArquivo(post.nome)} ${n}`;
    const pedido: Pedido = { ...base, slides: post.slides, formato: post.formato, nome: post.nome };
    if (post.formato === "linkedin") {
      arquivos[`${pasta}/${nomeDeArquivo(post.nome)}.pdf`] = montarPdf(await renderizar(pedido, "image/jpeg"), 1080, FORMATOS.linkedin.altura);
    } else {
      (await renderizar(pedido, "image/png")).forEach((png, n) => (arquivos[`${pasta}/${String(n + 1).padStart(2, "0")}.png`] = png));
    }
    if (post.legenda) arquivos[`${pasta}/legenda.txt`] = new TextEncoder().encode(post.legenda);
    // Devolve o controle ao navegador para a tela não travar.
    await new Promise((ok) => setTimeout(ok));
  }
  await salvar(new Blob([zipSync(arquivos as Record<string, Uint8Array<ArrayBuffer>>, { level: 0 })], { type: "application/zip" }), `${nomeDeArquivo(base.nome)}.zip`);
}
