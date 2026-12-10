// Confere a parte de IA sem chave nem internet: o fetch é simulado. Uso: node tests/ia.mjs
import assert from "node:assert/strict";
import { destrancar, trancar } from "../src/studio/ia/cofre.ts";
import { conferirChave, ErroDoProvedor, pedirImagem, pedirTexto } from "../src/studio/ia/provedores.ts";

const CHAVE = "AIzaFalsa-1234567890abcdefghij";
const SEGREDO = "s".repeat(64);
let falhas = 0;
async function teste(nome, fn) {
  try { await fn(); console.log("ok    ", nome); } catch (e) { falhas++; console.log("FALHOU", nome, "\n       ", e.message.split("\n")[0]); }
}
let pedidos = [];
function responder(status, corpo) {
  globalThis.fetch = async (url, opcoes) => {
    pedidos.push({ url, ...opcoes, corpo: opcoes.body && JSON.parse(opcoes.body) });
    return new Response(JSON.stringify(corpo), { status });
  };
}
const conteudo = { nome: "n", legenda: "l", slides: [] };
const texto = JSON.stringify(conteudo);
const respostas = {
  gemini: { steps: [{ type: "thought" }, { type: "model_output", content: [{ type: "text", text: texto }] }] },
  openai: { output: [{ type: "reasoning" }, { type: "message", content: [{ type: "output_text", text: texto }] }] },
  openrouter: { choices: [{ message: { content: "```json\n" + texto + "\n```" } }] },
};
const hosts = { gemini: "https://generativelanguage.googleapis.com/", openai: "https://api.openai.com/", openrouter: "https://openrouter.ai/" };
const pedido = { modelo: "m", instrucoes: "i", pedido: "p", formato: { type: "object" } };

await teste("a chave cifrada não aparece e só abre para o dono, com o mesmo segredo", () => {
  const guardado = trancar(CHAVE, "ana", SEGREDO);
  assert.ok(!guardado.includes(CHAVE) && !Buffer.from(guardado.split(".")[2], "base64").toString().includes("AIza"));
  assert.notEqual(guardado, trancar(CHAVE, "ana", SEGREDO));
  assert.equal(destrancar(guardado, "ana", SEGREDO), CHAVE);
  assert.throws(() => destrancar(guardado, "bia", SEGREDO));
  assert.throws(() => destrancar(guardado, "ana", "x".repeat(64)));
});
for (const [provedor, corpo] of Object.entries(respostas)) {
  await teste(`${provedor}: texto vai para o endereço certo, chave só no cabeçalho`, async () => {
    pedidos = [];
    responder(200, corpo);
    assert.deepEqual(await pedirTexto(provedor, CHAVE, pedido), conteudo);
    const [p] = pedidos;
    assert.ok(p.url.startsWith(hosts[provedor]));
    assert.ok(!p.url.includes(CHAVE) && !p.body.includes(CHAVE));
    assert.ok(Object.values(p.headers).some((v) => v.includes(CHAVE)));
    assert.equal(p.redirect, "error");
    if (provedor === "gemini") assert.equal(p.corpo.generation_config, undefined, "modelo desconhecido não recebe opção de raciocínio");
  });
}
await teste("gemini 4: pede raciocínio curto", async () => {
  pedidos = [];
  responder(200, respostas.gemini);
  await pedirTexto("gemini", CHAVE, { ...pedido, modelo: "gemini-4-hydrogen" });
  assert.deepEqual(pedidos[0].corpo.generation_config, { thinking_level: "low" });
});
await teste("imagem: lê a resposta dos três provedores", async () => {
  const png = "iVBORw0KGgo=";
  for (const [provedor, corpo] of Object.entries({
    gemini: { steps: [{ type: "model_output", content: [{ type: "image", data: png, mime_type: "image/png" }] }] },
    openai: { data: [{ b64_json: png }] },
    openrouter: { data: [{ b64_json: png, media_type: "image/png" }] },
  })) {
    responder(200, corpo);
    assert.equal(await pedirImagem(provedor, CHAVE, { modelo: "m", descricao: "d", proporcao: "4:5" }), `data:image/png;base64,${png}`);
  }
});
await teste("imagem em SVG ou vazia é recusada", async () => {
  responder(200, { data: [{ b64_json: "PHN2Zz4=", media_type: "image/svg+xml" }] });
  await assert.rejects(pedirImagem("openrouter", CHAVE, { modelo: "m", descricao: "d", proporcao: "1:1" }), ErroDoProvedor);
  responder(200, {});
  await assert.rejects(pedirImagem("gemini", CHAVE, { modelo: "m", descricao: "d", proporcao: "1:1" }), ErroDoProvedor);
});
await teste("mensagem de erro do provedor não devolve a chave", async () => {
  responder(401, { error: { message: `Incorrect API key provided: ${CHAVE}. Também sk-proj-abcdefgh****************wxyz` } });
  const erro = await conferirChave("openai", CHAVE).catch((e) => e);
  assert.equal(erro.status, 401);
  assert.ok(!erro.detalhe.includes(CHAVE) && !erro.detalhe.includes("sk-proj") && !erro.message.includes(CHAVE));
});
await teste("gemini: chave errada (400, dentro de lista) vira chave recusada", async () => {
  responder(400, [{ error: { message: "API key not valid. Please pass a valid API key." } }]);
  const erro = await pedirTexto("gemini", CHAVE, pedido).catch((e) => e);
  assert.equal(erro.status, 401);
  assert.match(erro.detalhe, /not valid/);
});
console.log(falhas ? `\n${falhas} teste(s) falharam.` : "\nTodos os testes passaram.");
process.exit(falhas ? 1 : 0);
