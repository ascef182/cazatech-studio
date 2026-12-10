// Fila de pedidos para o worker de recorte. O modelo só é carregado no primeiro uso.
let worker: Worker | undefined;
let contador = 0;
const espera = new Map<number, { ok: (arquivo: File) => void; falha: (erro: Error) => void }>();

export async function removerFundo(origem: Blob | HTMLImageElement) {
  const foto = await createImageBitmap(origem);
  if (!worker) {
    worker = new Worker(new URL("./recorte.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = ({ data }) => {
      const pedido = espera.get(data.pedido);
      espera.delete(data.pedido);
      if (data.blob) pedido?.ok(new File([data.blob], "recorte", { type: data.blob.type }));
      else pedido?.falha(new Error(data.erro));
    };
    worker.onerror = () => {
      espera.forEach((p) => p.falha(new Error("O recorte não funcionou neste navegador.")));
      espera.clear();
      worker?.terminate();
      worker = undefined;
    };
  }
  return new Promise<File>((ok, falha) => {
    espera.set(++contador, { ok, falha });
    worker!.postMessage({ pedido: contador, foto }, [foto]);
  });
}
