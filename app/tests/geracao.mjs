// Estados de uma geração com IA: o que falta, o que pode ser pedido de novo e o que nunca cobra duas vezes.
// Uso: node tests/geracao.mjs
import assert from "node:assert/strict";
import { criarGeracao, pendentes, planejar, registrar, reservar, resumir, revisar } from "../src/studio/ia/geracao.ts";

let falhas = 0;
function teste(nome, fn) {
  try { fn(); console.log("ok    ", nome); } catch (e) { falhas++; console.log("FALHOU", nome, "\n       ", e.message.split("\n")[0]); }
}

const AGORA = 1_000_000;
const briefing = { tema: "t", visual: "Clínica", quantos: 3, comFotos: true };
const roteiro = [1, 2, 3].map((n) => ({ foto: `foto ${n}`, objeto: "bulb", destaque: "" }));
const nova = () => planejar(criarGeracao(briefing, roteiro, AGORA), ["a", "b", "c"], AGORA);

teste("começa em roteiro e, planejada, passa a gerar", () => {
  assert.equal(criarGeracao(briefing, roteiro, AGORA).estado, "roteiro");
  const g = nova();
  assert.equal(g.estado, "gerando");
  assert.deepEqual(g.itens.map((i) => i.chave), ["a", "b", "c"]);
  assert.deepEqual(resumir(g), { total: 3, feitas: 0, falhas: 0 });
});
teste("sem fotos, o planejamento já conclui", () => {
  const g = planejar(criarGeracao({ ...briefing, comFotos: false }, roteiro, AGORA), ["a", "b", "c"], AGORA);
  assert.equal(g.estado, "concluida");
  assert.deepEqual(pendentes(g), []);
});
teste("revisar troca roteiro e escolhas, e acompanha o número de slides", () => {
  const g = criarGeracao(briefing, roteiro, AGORA);
  const menor = roteiro.slice(0, 2);
  const nova = revisar(g, { roteiro: menor, visual: "Editorial", comFotos: false, direcao: "tons quentes", paleta: 1 }, AGORA + 5);
  assert.deepEqual(nova.roteiro, menor);
  assert.deepEqual(nova.briefing, { tema: "t", visual: "Editorial", quantos: 2, comFotos: false, direcao: "tons quentes", paleta: 1 });
  assert.equal(nova.estado, "roteiro");
  // Sem escolhas novas, ficam as anteriores.
  assert.equal(revisar(g, { roteiro }, AGORA).briefing.visual, "Clínica");
});
teste("depois de começar a gerar, o roteiro não muda mais", () => {
  assert.equal(revisar(nova(), { roteiro }, AGORA), null);
});
teste("reservar bloqueia um segundo pedido da mesma imagem", () => {
  const um = reservar(nova(), "a", AGORA);
  assert.equal(um.acao, "pedir");
  assert.equal(reservar(um.geracao, "a", AGORA + 1000).acao, "esperar");
});
teste("pedido que sumiu há muito tempo pode ser refeito", () => {
  const um = reservar(nova(), "a", AGORA);
  assert.equal(reservar(um.geracao, "a", AGORA + 5 * 60_000).acao, "pedir");
});
teste("imagem já criada é reaproveitada, sem novo pedido", () => {
  const g = registrar(reservar(nova(), "a", AGORA).geracao, "a", { estado: "gerada", imagem: "img-1" }, AGORA);
  const r = reservar(g, "a", AGORA + 1);
  assert.equal(r.acao, "usar");
  assert.equal(r.imagem, "img-1");
});
teste("falha guarda o motivo, mantém as outras e deixa tentar de novo", () => {
  let g = registrar(nova(), "a", { estado: "feita" }, AGORA);
  g = registrar(g, "b", { estado: "falhou", erro: "sem créditos" }, AGORA);
  g = registrar(g, "c", { estado: "feita" }, AGORA);
  assert.equal(g.estado, "parcial");
  assert.deepEqual(resumir(g), { total: 3, feitas: 2, falhas: 1 });
  assert.equal(g.itens[1].erro, "sem créditos");
  assert.deepEqual(pendentes(g).map((i) => i.chave), ["b"]);
  assert.equal(reservar(g, "b", AGORA).acao, "pedir");
});
teste("tudo feito conclui", () => {
  let g = nova();
  for (const chave of ["a", "b", "c"]) g = registrar(g, chave, { estado: "feita" }, AGORA);
  assert.equal(g.estado, "concluida");
});
teste("depois de 5 tentativas não insiste", () => {
  let g = nova();
  for (let i = 0; i < 5; i++) g = registrar(reservar(g, "a", AGORA).geracao, "a", { estado: "falhou", erro: "x" }, AGORA);
  assert.equal(reservar(g, "a", AGORA).acao, "desistir");
});
teste("cancelada não pede mais nada", () => {
  const g = { ...nova(), estado: "cancelada" };
  assert.equal(reservar(g, "a", AGORA).acao, "desistir");
  assert.deepEqual(pendentes(g), []);
});

console.log(falhas ? `\n${falhas} teste(s) falharam.` : "\nTodos os testes passaram.");
process.exit(falhas ? 1 : 0);
