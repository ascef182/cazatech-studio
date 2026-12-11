// Onde cada imagem é usada. É o que impede apagar uma foto que ainda aparece em algum lugar.
// Uso: node tests/uso.mjs
import assert from "node:assert/strict";
import { ondeSaoUsadas, podeApagar } from "../src/studio/uso.ts";

let falhas = 0;
function teste(nome, fn) {
  try { fn(); console.log("ok    ", nome); } catch (e) { falhas++; console.log("FALHOU", nome, "\n       ", e.message.split("\n")[0]); }
}

const carrosseis = [
  { title: "Um", slides: [{ imagem: "fundo-1" }, { camadas: [{ tipo: "foto", imagem: "foto-1" }, { tipo: "forma" }] }], geracao: null },
  { title: "Dois", slides: [{ camadas: [{ tipo: "foto", imagem: "foto-1" }] }], geracao: { estado: "parcial", itens: [{ imagem: "bruta-1" }] } },
];
const marcas = [{ name: "Marca", logoId: "logo-1" }];
const usos = ondeSaoUsadas(carrosseis, marcas);

teste("acha fundo, camada, logo e imagem de geração pendente", () => {
  for (const id of ["fundo-1", "foto-1", "logo-1", "bruta-1"]) assert.ok(usos.has(id), id);
});
teste("lista todos os lugares de uma imagem compartilhada, sem repetir", () => {
  assert.deepEqual(usos.get("foto-1"), ["Um", "Dois"]);
});
teste("só apaga sem uso e com mais de dez minutos (pode haver gravação a caminho)", () => {
  const agora = Date.now();
  const velha = new Date(agora - 3_600_000);
  assert.equal(podeApagar({ id: "solta", createdAt: velha }, usos, agora), true);
  assert.equal(podeApagar({ id: "foto-1", createdAt: velha }, usos, agora), false);
  assert.equal(podeApagar({ id: "solta", createdAt: new Date(agora) }, usos, agora), false);
});

console.log(falhas ? `\n${falhas} teste(s) falharam.` : "\nTodos os testes passaram.");
process.exit(falhas ? 1 : 0);
