// Os pedidos prontos precisam caber no limite do servidor e apontar para estilos que existem.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { PROMPTS } from "../src/studio/ia/prompts.ts";

const pasta = new URL("../src/studio/", import.meta.url);
const estilos = readdirSync(pasta).filter((f) => f.startsWith("estilos")).map((f) => readFileSync(new URL(f, pasta), "utf8")).join("\n");
const todos = PROMPTS.flatMap((n) => n.prompts);
for (const p of todos) {
  assert.ok(p.tema.length <= 600, `${p.nome}: ${p.tema.length} caracteres`);
  assert.match(p.tema, /\[[^\]]+\]/, `${p.nome}: sem lacuna`);
  assert.ok(estilos.includes(`"${p.visual}"`), `${p.nome}: estilo ${p.visual} não existe`);
}
console.log(`${todos.length} pedidos prontos conferidos.`);
