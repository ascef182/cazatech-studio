import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { wasp } from "wasp/client/vite";

export default defineConfig({
  plugins: [wasp(), tailwindcss()],
  // O worker do recorte de fundo é um módulo ES.
  worker: { format: "es" },
  // Sem o `include`, o primeiro acesso recarrega a página no meio de um clique.
  optimizeDeps: { include: ["fflate", "radix-ui", "@dnd-kit/core"], exclude: ["onnxruntime-web"] },
  server: {
    open: false,
  },
});
