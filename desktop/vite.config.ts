import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";

// As telas e as regras vêm de ../app/src, sem cópia: a versão web e a de desktop andam juntas.
const raiz = import.meta.dirname;
const APP = path.resolve(raiz, "../app/src");
const SHIMS: Record<string, string> = {
  "wasp/client/operations": "src/wasp/operations.ts",
  "wasp/client/router": "src/wasp/router.tsx",
  "wasp/client/auth": "src/wasp/auth.ts",
  "wasp/auth": "src/wasp/auth.ts",
  "wasp/entities": "src/wasp/entities.ts",
};

// Pacotes importados pelos arquivos de ../app/src são buscados no node_modules daqui.
function pacotesDoDesktop(): Plugin {
  return {
    name: "pacotes-do-desktop",
    enforce: "pre",
    async resolveId(fonte, quem, opcoes) {
      if (SHIMS[fonte]) return path.resolve(raiz, SHIMS[fonte]);
      if (fonte.startsWith("wasp/")) throw new Error(`Módulo do Wasp sem substituto no desktop: ${fonte} (em ${quem})`);
      if (!quem?.startsWith(APP) || fonte.startsWith(".") || fonte.startsWith("/") || fonte.startsWith("\0")) return null;
      return this.resolve(fonte, path.resolve(raiz, "src/main.tsx"), { ...opcoes, skipSelf: true });
    },
  };
}

const versao = JSON.parse(readFileSync(path.resolve(raiz, "package.json"), "utf8")).version ?? "0.0.0";

export default defineConfig({
  plugins: [pacotesDoDesktop(), react(), tailwindcss()],
  publicDir: path.resolve(raiz, "../app/public"),
  define: { __VERSAO__: JSON.stringify(versao) },
  resolve: {
    dedupe: ["react", "react-dom", "react-router", "@tanstack/react-query"],
    alias: [
      { find: /^@fontsource\/(.*)$/, replacement: path.resolve(raiz, "node_modules/@fontsource/$1") },
      { find: /^tailwindcss$/, replacement: path.resolve(raiz, "node_modules/tailwindcss/index.css") },
    ],
  },
  // O Tauri abre o app em http://localhost:1420 durante o desenvolvimento.
  server: { port: 1420, strictPort: true, fs: { allow: [path.resolve(raiz, "..")] } },
  clearScreen: false,
  build: { target: "es2022", outDir: "dist" },
  worker: { format: "es", plugins: () => [pacotesDoDesktop()] },
});
