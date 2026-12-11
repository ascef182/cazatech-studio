import { useEffect, useState } from "react";
import { obterImagens, salvarImagem } from "wasp/client/operations";
import { MAXIMO_DE_BYTES_DA_IMAGEM, type Imagens } from "../studio/opcoes";

// Cada imagem é baixada uma vez por sessão e só quando alguma tela vai mostrá-la.
const guardadas = new Map<string, HTMLImageElement>();
const POR_PEDIDO = 24;

/** Imagens da própria pessoa, já decodificadas para desenhar no canvas. */
export function useImagens(ids: (string | null | undefined)[]) {
  const pedidas = [...new Set(ids.filter((id): id is string => !!id && !id.startsWith("exemplo:")))].sort();
  const chave = pedidas.join(",");
  const [imagens, setImagens] = useState<Imagens>(new Map());
  useEffect(() => {
    let vivo = true;
    const faltam = pedidas.filter((id) => !guardadas.has(id));
    const lotes = Array.from({ length: Math.ceil(faltam.length / POR_PEDIDO) }, (_, i) => faltam.slice(i * POR_PEDIDO, (i + 1) * POR_PEDIDO));
    const entregar = () => vivo && setImagens(new Map(pedidas.flatMap((id) => (guardadas.has(id) ? [[id, guardadas.get(id)!] as const] : []))));
    entregar();
    (async () => {
      for (const lote of lotes) {
        const dados = await obterImagens({ ids: lote }).catch(() => []);
        await Promise.all(
          dados.map(async (i) => {
            const img = new Image();
            img.src = i.dataUrl;
            await img.decode().catch(() => {});
            guardadas.set(i.id, img);
          }),
        );
        entregar();
      }
    })();
    return () => {
      vivo = false;
    };
  }, [chave]);
  return imagens;
}

// Redesenha o arquivo antes de enviar: sai um PNG ou JPEG limpo, sem scripts nem metadados.
export async function enviarImagem(arquivo: File, kind: "logo" | "fundo" | "foto") {
  if (!/^image\/(png|jpeg|webp)$/.test(arquivo.type)) throw new Error("Use uma imagem PNG, JPG ou WebP.");
  if (arquivo.size > 15_000_000) throw new Error("A imagem passa de 15 MB.");
  const original = await createImageBitmap(arquivo);
  const limite = Math.floor((MAXIMO_DE_BYTES_DA_IMAGEM * 4) / 3) - 100;
  const canvas = document.createElement("canvas");
  // WebP guarda a transparência do recorte ocupando bem menos que PNG (onde não houver, sai PNG).
  const tipo = kind === "logo" || (kind === "foto" && arquivo.type !== "image/jpeg") ? "image/webp" : "image/jpeg";
  for (let lado = kind === "logo" ? 600 : 1600; lado > 80; lado = Math.round(lado * 0.75)) {
    const escala = Math.min(1, lado / Math.max(original.width, original.height));
    canvas.width = Math.max(1, Math.round(original.width * escala));
    canvas.height = Math.max(1, Math.round(original.height * escala));
    canvas.getContext("2d")!.drawImage(original, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL(tipo, 0.88);
    if (dataUrl.length <= limite) return { id: (await salvarImagem({ kind, dataUrl })).id, largura: canvas.width, altura: canvas.height };
  }
  throw new Error("Não foi possível reduzir esta imagem.");
}
