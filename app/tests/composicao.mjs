// Regras de composição, sem navegador: onde o texto está, o que pode ficar embaixo dele e o que sai da frente.
// Uso: node tests/composicao.mjs
import assert from "node:assert/strict";
import { compor, conferir } from "../src/studio/geometria.ts";

let falhas = 0;
function teste(nome, fn) {
  try { fn(); console.log("ok    ", nome); } catch (e) { falhas++; console.log("FALHOU", nome, "\n       ", e.message.split("\n")[0]); }
}

const AREA = { altura: 1350, topo: 90, base: 90 };
const texto = (y, h, extra = {}) => ({ titulo: { x: 96, y, w: 888, h, corpo: 90, ...extra } });
const camada = (extra) => ({ id: "c", tipo: "elemento", x: 300, y: 300, w: 400, h: 400, giro: 0, opacidade: 100, sombra: 0, atras: true, ...extra });
const slide = (camadas, extra = {}) => ({ chamada: "", titulo: "t", sub: "", cta: "", fundo: "liso", layout: "base", camadas, ...extra });
const tipos = (s, caixas) => conferir(s, caixas, AREA).map((p) => p.tipo);
const cruza = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

teste("aponta objeto em cima do título", () => {
  assert.deepEqual(tipos(slide([camada()]), texto(500, 300)), ["coberto"]);
});
teste("não aponta o que não encosta", () => {
  assert.deepEqual(tipos(slide([camada({ y: 150, h: 250 })]), texto(800, 300)), []);
});
teste("linha fina, forma de fundo e degradê podem ficar sob o texto", () => {
  const camadas = [
    camada({ tipo: "forma", forma: "retangulo", x: 96, y: 600, w: 888, h: 2 }),
    camada({ tipo: "forma", forma: "retangulo", x: -120, y: 400, w: 1320, h: 800 }),
    camada({ tipo: "forma", forma: "degrade", x: 0, y: 400, w: 1080, h: 900 }),
  ];
  assert.deepEqual(tipos(slide(camadas), texto(500, 300)), []);
});
teste("textoSobre libera só a parte de baixo da camada", () => {
  const pessoa = camada({ tipo: "foto", y: 200, h: 1000, textoSobre: 50 });
  assert.deepEqual(tipos(slide([pessoa]), texto(800, 300)), []);
  assert.deepEqual(tipos(slide([pessoa]), texto(500, 300)), ["coberto"]);
});
teste("foto de fundo com véu fraco pede conferência de contraste", () => {
  assert.deepEqual(tipos(slide([], { fundo: "imagem", veu: 20 }), texto(500, 300)), ["contraste"]);
  assert.deepEqual(tipos(slide([], { fundo: "imagem", veu: 55 }), texto(500, 300)), []);
});
teste("letra abaixo do mínimo e texto fora do slide são avisados", () => {
  assert.deepEqual(tipos(slide([]), texto(500, 300, { corpo: 40 })), ["pequeno"]);
  assert.deepEqual(tipos(slide([]), texto(1200, 300)), ["fora"]);
});
teste("compor tira o objeto de cima do texto e mantém a proporção", () => {
  const novo = compor(slide([camada({ y: 600 })]), texto(700, 400), AREA);
  const c = novo.camadas[0];
  assert.ok(!cruza(c, texto(700, 400).titulo), JSON.stringify(c));
  assert.ok(Math.abs(c.w / c.h - 1) < 0.02, "distorceu");
  assert.ok(c.y >= AREA.topo);
});
teste("compor não mexe no que já está livre nem altera o original", () => {
  const original = slide([camada({ y: 150, h: 250 })]);
  const copia = structuredClone(original);
  assert.deepEqual(compor(original, texto(800, 300), AREA), copia);
  compor(original, texto(200, 300), AREA);
  assert.deepEqual(original, copia);
});
teste("peças juntas andam juntas", () => {
  const arco = camada({ id: "a", tipo: "forma", forma: "arco", x: 250, y: 450, w: 580, h: 660 });
  const foto = camada({ id: "f", tipo: "foto", x: 280, y: 490, w: 520, h: 620 });
  const [a, f] = compor(slide([arco, foto]), texto(800, 350), AREA).camadas;
  assert.ok(f.x >= a.x - 1 && f.y >= a.y - 1 && f.x + f.w <= a.x + a.w + 1 && f.y + f.h <= a.y + a.h + 1, "a foto saiu do arco");
});
teste("foto de ponta a ponta encurta em vez de encolher", () => {
  const foto = camada({ tipo: "foto", x: 0, y: 0, w: 1080, h: 900 });
  const c = compor(slide([foto]), texto(700, 400), AREA).camadas[0];
  assert.equal(c.w, 1080);
  assert.equal(c.x, 0);
  assert.ok(c.y + c.h <= 700, `${c.y + c.h}`);
});
teste("título no topo empurra o objeto para baixo", () => {
  const c = compor(slide([camada({ y: 300 })], { layout: "topo" }), texto(200, 400), AREA).camadas[0];
  assert.ok(c.y >= 600, `${c.y}`);
});
teste("sem espaço, o objeto não some: sobra o aviso", () => {
  const novo = compor(slide([camada()]), texto(150, 1100), AREA);
  assert.ok(novo.camadas[0].w >= 150);
  assert.deepEqual(tipos(novo, texto(150, 1100)), ["coberto"]);
});
teste("camada travada não se move", () => {
  const travada = camada({ travada: true });
  assert.deepEqual(compor(slide([travada]), texto(500, 300), AREA).camadas[0], travada);
});

teste("palavra gigante cheia sob o título é problema; em contorno, não", () => {
  const caixas = { ...texto(300, 300), gigante: { x: 40, y: 250, w: 1000, h: 200 } };
  assert.deepEqual(tipos(slide([], { gigante: { texto: "A", contorno: false } }), caixas), ["contraste"]);
  assert.deepEqual(tipos(slide([], { gigante: { texto: "A", contorno: true } }), caixas), []);
});

console.log(falhas ? `\n${falhas} teste(s) falharam.` : "\nTodos os testes passaram.");
process.exit(falhas ? 1 : 0);
