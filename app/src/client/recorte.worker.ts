// Tira o fundo de uma foto dentro do navegador (modelo MODNet, Apache-2.0). A foto não é enviada a lugar nenhum.
import * as ort from "onnxruntime-web/wasm";
import wasm from "onnxruntime-web/ort-wasm-simd-threaded.wasm?url";

ort.env.wasm.wasmPaths = { wasm };
ort.env.wasm.numThreads = 1;
let sessao: Promise<ort.InferenceSession> | undefined;

const LADO_MAXIMO = 1600;

async function recortar(foto: ImageBitmap) {
  sessao ??= ort.InferenceSession.create("/modelos/modnet.onnx");
  const modelo = await sessao;
  const e = Math.min(1, LADO_MAXIMO / Math.max(foto.width, foto.height));
  const tela = new OffscreenCanvas(Math.round(foto.width * e), Math.round(foto.height * e));
  const ctx = tela.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(foto, 0, 0, tela.width, tela.height);

  // O modelo espera o lado menor com 512 px, em múltiplos de 32, de -1 a 1.
  const k = 512 / Math.min(tela.width, tela.height);
  const multiplo = (n: number) => Math.min(1536, Math.max(32, Math.round((n * k) / 32) * 32));
  const w = multiplo(tela.width);
  const h = multiplo(tela.height);
  const menor = new OffscreenCanvas(w, h);
  const mx = menor.getContext("2d", { willReadFrequently: true })!;
  mx.drawImage(tela, 0, 0, w, h);
  const px = mx.getImageData(0, 0, w, h).data;
  const entrada = new Float32Array(3 * w * h);
  for (let i = 0; i < w * h; i++) for (let c = 0; c < 3; c++) entrada[c * w * h + i] = px[i * 4 + c] / 127.5 - 1;
  const saida = await modelo.run({ [modelo.inputNames[0]]: new ort.Tensor("float32", entrada, [1, 3, h, w]) });
  const alfa = saida[modelo.outputNames[0]].data as Float32Array;

  const mascara = new ImageData(w, h);
  for (let i = 0; i < w * h; i++) mascara.data[i * 4 + 3] = alfa[i] * 255;
  mx.putImageData(mascara, 0, 0);
  ctx.globalCompositeOperation = "destination-in";
  ctx.drawImage(menor, 0, 0, tela.width, tela.height);

  // Apara a sobra transparente, para o recorte ocupar a moldura inteira.
  const todo = ctx.getImageData(0, 0, tela.width, tela.height).data;
  let x0 = tela.width, y0 = tela.height, x1 = -1, y1 = -1;
  for (let y = 0; y < tela.height; y++)
    for (let x = 0; x < tela.width; x++)
      if (todo[(y * tela.width + x) * 4 + 3] > 24) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
  if (x1 < 0) throw new Error("Não encontrei uma pessoa nesta foto.");
  const final = new OffscreenCanvas(x1 - x0 + 1, y1 - y0 + 1);
  final.getContext("2d")!.drawImage(tela, -x0, -y0);
  return final.convertToBlob({ type: "image/webp", quality: 0.9 });
}

self.onmessage = async ({ data }: MessageEvent<{ pedido: number; foto: ImageBitmap }>) => {
  try {
    self.postMessage({ pedido: data.pedido, blob: await recortar(data.foto) });
  } catch (erro) {
    sessao = undefined;
    self.postMessage({ pedido: data.pedido, erro: erro instanceof Error ? erro.message : "Falha no recorte." });
  }
};
