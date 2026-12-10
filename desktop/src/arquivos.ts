// Dentro do app de desktop (Tauri), o download do navegador não existe: abrimos o "Salvar como" do sistema.
import { open, save } from "@tauri-apps/plugin-dialog";
import { readFile, writeFile } from "@tauri-apps/plugin-fs";

export const noDesktop = () => typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

const extensao = (nome: string) => nome.split(".").pop() ?? "";

export async function salvarNoComputador(blob: Blob, nome: string) {
  if (!noDesktop()) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = nome;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }
  const caminho = await save({ defaultPath: nome, filters: [{ name: extensao(nome).toUpperCase(), extensions: [extensao(nome)] }] });
  if (caminho) await writeFile(caminho, new Uint8Array(await blob.arrayBuffer()));
}

export async function abrirDoComputador(extensoes: string[]): Promise<Blob | null> {
  if (!noDesktop()) {
    return new Promise((ok) => {
      const campo = document.createElement("input");
      campo.type = "file";
      campo.accept = extensoes.map((e) => `.${e}`).join(",");
      campo.onchange = () => ok(campo.files?.[0] ?? null);
      campo.click();
    });
  }
  const caminho = await open({ multiple: false, directory: false, filters: [{ name: "Backup", extensions: extensoes }] });
  return caminho ? new Blob([await readFile(caminho)]) : null;
}
