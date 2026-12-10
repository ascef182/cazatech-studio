// Gera o arquivo `_headers` (Cloudflare Pages) do site estático, com a política de segurança.
// Uso, depois de `wasp build` e `npx vite build`:
//   REACT_APP_API_URL=https://api.exemplo.com node scripts/cabecalhos.mjs
//   node scripts/cabecalhos.mjs --servir 4300      (serve o site com os mesmos cabeçalhos)
// A instalação local (pasta instalar/) usa o `--servir` dentro do Docker.
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { extname, join, normalize } from "node:path";

const pasta = process.env.PASTA_DO_SITE ?? ".wasp/out/web-app/build";
const api = new URL(process.env.REACT_APP_API_URL ?? "http://localhost:3001").origin;

const htmls = readdirSync(pasta, { recursive: true }).filter((f) => f.endsWith(".html"));
const hashes = new Set();
for (const arquivo of htmls) {
  const html = readFileSync(join(pasta, arquivo), "utf8");
  for (const [, atributos, codigo] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (!/\bsrc=/.test(atributos) && codigo) hashes.add(`'sha256-${createHash("sha256").update(codigo).digest("base64")}'`);
  }
}

const cabecalhos = {
  "Content-Security-Policy": [
    "default-src 'self'",
    // 'wasm-unsafe-eval' só libera WebAssembly (o recorte de fundo); não libera eval de JavaScript.
    `script-src 'self' 'wasm-unsafe-eval' ${[...hashes].join(" ")}`.trim(),
    "worker-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src 'self' ${api}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; "),
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
};

const i = process.argv.indexOf("--servir");
if (i < 0) {
  writeFileSync(join(pasta, "_headers"), "/*\n" + Object.entries(cabecalhos).map(([k, v]) => `  ${k}: ${v}`).join("\n") + "\n");
  console.log(`_headers gerado (${hashes.size} script(s) embutido(s) liberado(s) por hash).`);
}

if (i > 0) {
  const tipos = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".webp": "image/webp", ".onnx": "application/octet-stream", ".css": "text/css", ".png": "image/png", ".woff2": "font/woff2", ".json": "application/json" };
  const reserva = ["200.html", "index.html"].find((f) => existsSync(join(pasta, f)));
  createServer((req, res) => {
    let caminho;
    try {
      caminho = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^(\.\.[/\\])+/, "");
    } catch {
      // Endereço malformado não pode derrubar o servidor.
      return res.writeHead(400).end();
    }
    let alvo = join(pasta, caminho);
    if (existsSync(alvo) && statSync(alvo).isDirectory()) alvo = join(alvo, "index.html");
    if (!existsSync(alvo)) alvo = join(pasta, reserva);
    res.writeHead(200, { ...cabecalhos, "Content-Type": tipos[extname(alvo)] ?? "application/octet-stream" });
    res.end(readFileSync(alvo));
  }).listen(Number(process.argv[i + 1]), process.env.HOST_DO_SITE ?? "127.0.0.1");
}
