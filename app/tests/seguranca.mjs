// Ataca o servidor local em execução. Uso: LOG_SERVIDOR=arquivo.log node tests/seguranca.mjs
// O log é a saída de `wasp start`, de onde saem os links de confirmação (envio de e-mail simulado).
// Cria usuários de teste no banco LOCAL. O servidor só aceita um número limitado de rodadas
// a cada 15 minutos; reinicie-o para zerar os contadores.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const API = process.env.API ?? "http://localhost:3001";
const ORIGEM_DO_APP = process.env.ORIGEM_APP ?? "http://localhost:3200";
const LOG = process.env.LOG_SERVIDOR;
assert.ok(LOG, "Defina LOG_SERVIDOR com o arquivo de log do servidor.");
assert.match(API, /^http:\/\/(localhost|127\.0\.0\.1):/, "Este teste só roda contra um servidor local.");

const rodada = Date.now().toString(36);
const SENHA = "senha-de-teste-1";
let falhas = 0;

async function teste(nome, fn) {
  try {
    await fn();
    console.log("ok    ", nome);
  } catch (e) {
    falhas++;
    console.log("FALHOU", nome, "\n       ", e.message.split("\n")[0]);
  }
}

async function post(caminho, corpo, { sessao, cabecalhos, cru } = {}) {
  const r = await fetch(API + caminho, {
    method: "POST",
    headers: { "content-type": "application/json", ...(sessao && { authorization: `Bearer ${sessao}` }), ...cabecalhos },
    body: cru ?? JSON.stringify(corpo ?? {}),
  });
  const texto = await r.text();
  let dados = null;
  try { dados = JSON.parse(texto); } catch {}
  return { status: r.status, dados, texto, cabecalhos: r.headers };
}

const op = (nome, args, sessao) => post(`/operations/${nome}`, { json: args ?? null }, { sessao });

async function tokenDoEmail(email) {
  for (let i = 0; i < 50; i++) {
    const trecho = readFileSync(LOG, "utf8").split(email).slice(1).join(email);
    const achado = trecho.match(/email-verification\?token=([\w.-]+)/);
    if (achado) return achado[1];
    await new Promise((ok) => setTimeout(ok, 200));
  }
  throw new Error("Link de confirmação não apareceu no log.");
}

async function criarUsuario(apelido) {
  const email = `${apelido}-${rodada}@exemplo.test`;
  assert.equal((await post("/auth/email/signup", { email, password: SENHA })).status, 200, "cadastro");
  const antes = await post("/auth/email/login", { email, password: SENHA });
  assert.equal(antes.status, 401, "não pode entrar sem confirmar o e-mail");
  assert.equal((await post("/auth/email/verify-email", { token: await tokenDoEmail(email) })).status, 200, "confirmação");
  const entrada = await post("/auth/email/login", { email, password: SENHA });
  assert.equal(entrada.status, 200, "login");
  return { email, sessao: entrada.dados.sessionId };
}

const slide = { chamada: "a", titulo: "b", sub: "c", cta: "" };
const marca = { name: "Marca A", handle: "@a", area: "teste", tone: "Descontraído", color: "#112233", theme: "claro" };

let a, b, marcaA, carrosselA;

await teste("cadastro, confirmação obrigatória e login", async () => {
  a = await criarUsuario("ana");
  b = await criarUsuario("bia");
});
if (!a || !b) process.exit(1);

await teste("toda operação exige login", async () => {
  for (const nome of ["get-minha-marca", "salvar-marca", "listar-carrosseis", "obter-carrossel", "criar-carrossel", "atualizar-carrossel", "apagar-carrossel", "listar-imagens", "salvar-imagem", "apagar-imagem", "mover-carrossel", "gerar-mes", "listar-marcas", "criar-marca", "atualizar-marca", "obter-imagens", "apagar-imagens-sem-uso", "iniciar-geracao", "planejar-geracao", "gerar-imagem-do-slide", "concluir-slide-da-geracao", "cancelar-geracao"]) {
    assert.equal((await op(nome, {})).status, 401, nome);
    assert.equal((await op(nome, {}, "sessao-inventada")).status, 401, `${nome} com sessão falsa`);
  }
});

await teste("dono cria marca e carrossel", async () => {
  const m = await op("salvar-marca", marca, a.sessao);
  assert.equal(m.status, 200);
  marcaA = m.dados.json;
  const c = await op("criar-carrossel", { brandId: marcaA.id, title: "Segredo da Ana", format: "retrato", status: "rascunho", date: "2026-12-20", slides: [slide] }, a.sessao);
  assert.equal(c.status, 200, c.texto);
  carrosselA = c.dados.json;
});

await teste("outro usuário não vê, não muda e não apaga (IDOR / outro tenant)", async () => {
  assert.deepEqual((await op("listar-carrosseis", null, b.sessao)).dados.json, []);
  assert.equal((await op("get-minha-marca", null, b.sessao)).dados.json, null);
  assert.equal((await op("obter-carrossel", { id: carrosselA.id }, b.sessao)).status, 404);
  const edicao = { id: carrosselA.id, title: "invadido", format: "retrato", status: "postado", date: null, slides: [slide] };
  assert.equal((await op("atualizar-carrossel", edicao, b.sessao)).status, 404);
  assert.equal((await op("apagar-carrossel", { id: carrosselA.id }, b.sessao)).status, 404);
  const comMarcaAlheia = { brandId: marcaA.id, title: "x", format: "retrato", status: "rascunho", date: null, slides: [slide] };
  assert.equal((await op("criar-carrossel", comMarcaAlheia, b.sessao)).status, 404);
  assert.equal((await op("obter-carrossel", { id: carrosselA.id }, a.sessao)).dados.json.title, "Segredo da Ana");
});

await teste("renomear e mudar situação: só o dono, só esses campos", async () => {
  assert.equal((await op("editar-ficha", { id: carrosselA.id, title: "invadido" }, b.sessao)).status, 404);
  assert.equal((await op("editar-ficha", { id: carrosselA.id, status: "agendado" }, a.sessao)).status, 400);
  assert.equal((await op("editar-ficha", { id: carrosselA.id, title: " " }, a.sessao)).status, 400);
  assert.equal((await op("editar-ficha", { id: carrosselA.id, slides: [] }, a.sessao)).status, 400);
  assert.equal((await op("editar-ficha", { id: carrosselA.id, status: "pronto" }, a.sessao)).status, 200);
  const depois = (await op("obter-carrossel", { id: carrosselA.id }, a.sessao)).dados.json;
  assert.deepEqual([depois.title, depois.status, depois.slides.length], ["Segredo da Ana", "pronto", carrosselA.slides.length]);
});

await teste("o servidor recusa userId enviado pelo navegador", async () => {
  assert.equal((await op("salvar-marca", { ...marca, userId: "outro" }, b.sessao)).status, 400);
  assert.equal((await op("salvar-marca", { ...marca, id: marcaA.id }, b.sessao)).status, 400);
});

await teste("SQL Injection: id é recusado e texto é guardado como texto", async () => {
  for (const id of ["' OR '1'='1", "1; DROP TABLE \"User\";--", { not: null }]) {
    assert.equal((await op("obter-carrossel", { id }, a.sessao)).status, 400);
    assert.equal((await op("apagar-carrossel", { id }, a.sessao)).status, 400);
  }
  const nome = "'; DROP TABLE \"Brand\";--";
  assert.equal((await op("salvar-marca", { ...marca, name: nome }, a.sessao)).status, 200);
  assert.equal((await op("get-minha-marca", null, a.sessao)).dados.json.name, nome);
});

await teste("entradas grandes ou erradas são recusadas", async () => {
  assert.equal((await op("salvar-marca", { ...marca, name: "x".repeat(41) }, a.sessao)).status, 400);
  assert.equal((await op("salvar-marca", { ...marca, color: "red;background:url(//mal)" }, a.sessao)).status, 400);
  const base = { brandId: marcaA.id, title: "x", format: "retrato", status: "rascunho", date: null };
  assert.equal((await op("criar-carrossel", { ...base, slides: Array(13).fill(slide) }, a.sessao)).status, 400);
  assert.equal((await op("salvar-marca", { ...marca, area: "x".repeat(200_000) }, a.sessao)).status, 413);
});

await teste("fundo e layout só aceitam valores da lista", async () => {
  const base = { brandId: marcaA.id, title: "x", format: "retrato", status: "rascunho", date: null };
  for (const extra of [{ fundo: "url(https://mal.test/x)" }, { layout: "<script>" }, { imagem: "https://mal.test/x.svg" }]) {
    const r = await op("criar-carrossel", { ...base, slides: [{ ...slide, ...extra }] }, a.sessao);
    assert.equal(r.status, 400, JSON.stringify(extra));
  }
});

await teste("calendário: outro usuário não move nem gera posts na marca alheia", async () => {
  const post = { title: "x", date: "2026-12-22", caption: "", slides: [slide] };
  assert.equal((await op("mover-carrossel", { id: carrosselA.id, date: null }, b.sessao)).status, 404);
  assert.equal((await op("gerar-mes", { brandId: marcaA.id, posts: [post] }, b.sessao)).status, 404);
  assert.equal((await op("gerar-mes", { brandId: marcaA.id, posts: [post], userId: "x" }, a.sessao)).status, 400);
  assert.equal((await op("gerar-mes", { brandId: marcaA.id, posts: Array(32).fill(post) }, a.sessao)).status, 400);
  assert.equal((await op("mover-carrossel", { id: carrosselA.id, date: "2026-02-31" }, a.sessao)).status, 400);
  assert.equal((await op("gerar-mes", { brandId: marcaA.id, posts: [post] }, a.sessao)).dados.json, 1);
  assert.equal((await op("mover-carrossel", { id: carrosselA.id, date: "2026-12-23" }, a.sessao)).status, 200);
});

await teste("camadas: só tipos, cores, fontes e tamanhos previstos", async () => {
  const base = { brandId: marcaA.id, title: "x", format: "retrato", status: "rascunho", date: null };
  const camada = { id: crypto.randomUUID(), tipo: "texto", x: 10, y: 10, w: 500, h: 100, giro: 0, opacidade: 100, sombra: 0, atras: false, texto: "oi", fonte: "moderna", tamanho: 64, peso: 700, cor: "#000000", alinhar: "left" };
  const criar = (slideExtra) => op("criar-carrossel", { ...base, slides: [{ ...slide, ...slideExtra }] }, a.sessao);
  assert.equal((await criar({ camadas: [camada] })).status, 200);
  const comEstilo = { corFundo: "#f2ede3", fonteTexto: "classica", pesoTitulo: 500, italico: true, marcaTexto: true, botao: "bloco", moldura: { cor: "marca", largura: 8, recuo: 32 } };
  assert.equal((await criar(comEstilo)).status, 200);
  for (const ruim of [{ corFundo: "red; background:url(x)" }, { botao: "<script>" }, { moldura: { cor: "marca", largura: 9999, recuo: 0 } }]) {
    assert.equal((await criar(ruim)).status, 400, JSON.stringify(ruim));
  }
  assert.equal((await criar({ camadas: [{ ...camada, borda: { cor: "url(x)", largura: 4 } }] })).status, 400);
  const peca = { id: camada.id, tipo: "elemento", x: 0, y: 0, w: 400, h: 400, giro: 0, opacidade: 100, sombra: 0, atras: false, elemento: "rocket", acabamento: "clay", tingir: true };
  assert.equal((await criar({ camadas: [peca] })).status, 200);
  for (const ruim of [{ elemento: "../../.env.server" }, { elemento: "https://mal.test/x" }, { acabamento: "../x" }, { src: "https://mal.test/x.png" }]) {
    assert.equal((await criar({ camadas: [{ ...peca, ...ruim }] })).status, 400, JSON.stringify(ruim));
  }
  const moldura = { id: camada.id, tipo: "foto", x: 0, y: 0, w: 400, h: 400, giro: 0, opacidade: 100, sombra: 0, atras: false, raio: 0, imagem: "exemplo:fones-recorte", recorte: true, filtro: "pb", zoom: 120, foco: { x: 50, y: 100 } };
  assert.equal((await criar({ camadas: [moldura] })).status, 200);
  const social = { id: camada.id, tipo: "peca", x: 0, y: 0, w: 400, h: 100, giro: 0, opacidade: 100, sombra: 0, atras: false, peca: "notificacao", texto: "oi\nagora", cor: "marca" };
  assert.equal((await criar({ camadas: [social] })).status, 200);
  for (const ruim of [{ peca: "iframe" }, { texto: "a".repeat(161) }, { cor: "url(x)" }, { src: "https://mal.test" }]) {
    assert.equal((await criar({ camadas: [{ ...social, ...ruim }] })).status, 400, JSON.stringify(ruim));
  }
  const capa = { fonteDestaque: "display", textura: "amassado", focoDoFundo: 30, cabecalho: { mostrar: true, texto: "a / b", estilo: "pilulas" }, gigante: { texto: "IDEIA", contorno: false, fonte: "condensada", y: 27, cor: "marca" } };
  assert.equal((await criar(capa)).status, 200);
  for (const ruim of [{ fonteDestaque: "x" }, { textura: "url(x)" }, { focoDoFundo: 999 }, { cabecalho: { ...capa.cabecalho, estilo: "x" } }, { gigante: { ...capa.gigante, cor: "url(x)" } }, { gigante: { ...capa.gigante, fonte: "x" } }]) {
    assert.equal((await criar(ruim)).status, 400, JSON.stringify(ruim));
  }
  assert.equal((await criar({ ajustes: { titulo: { x: 40, y: -120, escala: 130 } }, camadas: [{ ...camada, travada: true }] })).status, 200);
  for (const ruim of [{ ajustes: { rodape: { x: 0, y: 0 } } }, { ajustes: { titulo: { x: 99999, y: 0 } } }, { ajustes: { titulo: { x: 0, y: 0, css: "a" } } }, { camadas: [{ ...camada, travada: "sim" }] }]) {
    assert.equal((await criar(ruim)).status, 400, JSON.stringify(ruim));
  }
  for (const ruim of [{ imagem: "exemplo:../../.env.server" }, { imagem: "https://mal.test/x.png" }, { imagem: "data:image/svg+xml,<svg/>" }, { filtro: "url(x)" }, { zoom: 99999 }, { foco: { x: 50, y: 50, z: 1 } }]) {
    assert.equal((await criar({ camadas: [{ ...moldura, ...ruim }] })).status, 400, JSON.stringify(ruim));
  }
  const ruins = [
    { camadas: [{ ...camada, tipo: "html" }] },
    { camadas: [{ ...camada, cor: "url(https://mal.test)" }] },
    { camadas: [{ ...camada, fonte: "https://mal.test/fonte" }] },
    { camadas: [{ ...camada, tamanho: 99999 }] },
    { camadas: [{ ...camada, onload: "alert(1)" }] },
    { camadas: Array(13).fill(camada) },
    { camadas: [{ id: camada.id, tipo: "foto", x: 0, y: 0, w: 10, h: 10, giro: 0, opacidade: 100, sombra: 0, atras: false, raio: 0, imagem: "https://mal.test/x.png" }] },
    { corTexto: "red" },
    { veu: 500 },
    { rodape: { mostrar: true, texto: "x".repeat(61) } },
  ];
  for (const extra of ruins) assert.equal((await criar(extra)).status, 400, JSON.stringify(extra).slice(0, 80));
  // Carrossel no tamanho máximo ainda cabe no limite do servidor.
  const cheio = { ...slide, camadas: Array(12).fill({ ...camada, texto: "ç".repeat(280) }) };
  assert.equal((await op("criar-carrossel", { ...base, slides: Array(12).fill(cheio) }, a.sessao)).status, 200);
});

const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const base64 = (texto) => Buffer.from(texto).toString("base64");
let imagemA;

await teste("envio de imagem: só PNG, JPEG ou WebP de verdade e dentro do tamanho", async () => {
  const ok = await op("salvar-imagem", { kind: "logo", dataUrl: PNG }, a.sessao);
  assert.equal(ok.status, 200, ok.texto);
  imagemA = ok.dados.json.id;
  const svg = `data:image/svg+xml;base64,${base64('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>')}`;
  const disfarcado = `data:image/png;base64,${base64("<html><script>alert(1)</script></html>")}`;
  const grande = `data:image/png;base64,${Buffer.concat([Buffer.from(PNG.split(",")[1], "base64"), Buffer.alloc(950_000)]).toString("base64")}`;
  for (const dataUrl of [svg, disfarcado, "https://mal.test/x.png", grande]) {
    assert.equal((await op("salvar-imagem", { kind: "fundo", dataUrl }, a.sessao)).status, 400, dataUrl.slice(0, 40));
  }
  assert.equal((await op("salvar-imagem", { kind: "fundo", dataUrl: PNG + "A".repeat(1_500_000) }, a.sessao)).status, 413);
});

await teste("imagem é privada: outro usuário não vê, não apaga e não usa como logo", async () => {
  assert.deepEqual((await op("listar-imagens", null, b.sessao)).dados.json, []);
  assert.equal((await op("apagar-imagem", { id: imagemA }, b.sessao)).status, 404);
  assert.equal((await op("salvar-marca", { ...marca, logoId: imagemA }, b.sessao)).status, 404);
  assert.equal((await op("salvar-marca", { ...marca, logoId: imagemA }, a.sessao)).status, 200);
  assert.equal((await op("apagar-imagem", { id: imagemA }, a.sessao)).status, 200);
  assert.equal((await op("get-minha-marca", null, a.sessao)).dados.json.logoId, null);
});

await teste("várias marcas: cada conta só enxerga e muda as suas", async () => {
  const segunda = await op("criar-marca", { ...marca, name: "Cliente 2" }, a.sessao);
  assert.equal(segunda.status, 200, segunda.texto);
  assert.equal((await op("listar-marcas", null, a.sessao)).dados.json.length, 2);
  assert.deepEqual((await op("listar-marcas", null, b.sessao)).dados.json, []);
  assert.equal((await op("atualizar-marca", { ...marca, id: marcaA.id, name: "invadida" }, b.sessao)).status, 404);
  const edicao = { id: carrosselA.id, title: "Segredo da Ana", format: "retrato", status: "rascunho", date: null, slides: [slide] };
  assert.equal((await op("atualizar-carrossel", { ...edicao, brandId: segunda.dados.json.id }, a.sessao)).status, 200);
  assert.equal((await op("obter-carrossel", { id: carrosselA.id }, a.sessao)).dados.json.brandId, segunda.dados.json.id);
  const deB = (await op("salvar-marca", { ...marca, name: "Marca B" }, b.sessao)).dados.json;
  assert.equal((await op("atualizar-carrossel", { ...edicao, brandId: deB.id }, a.sessao)).status, 404);
});

await teste("imagens: conteúdo é privado e foto em uso não é apagada", async () => {
  const foto = (await op("salvar-imagem", { kind: "foto", dataUrl: PNG }, a.sessao)).dados.json.id;
  assert.equal((await op("obter-imagens", { ids: [foto] }, a.sessao)).dados.json.length, 1);
  assert.deepEqual((await op("obter-imagens", { ids: [foto] }, b.sessao)).dados.json, []);
  const uso = { brandId: marcaA.id, title: "Usa a foto", format: "retrato", status: "rascunho", date: null, slides: [{ ...slide, fundo: "imagem", imagem: foto }] };
  assert.equal((await op("criar-carrossel", uso, a.sessao)).status, 200);
  const ficha = (await op("listar-imagens", null, a.sessao)).dados.json.find((i) => i.id === foto);
  assert.deepEqual(ficha.usos, ["Usa a foto"]);
  assert.equal(ficha.dataUrl, undefined, "a lista não leva o conteúdo");
  assert.equal((await op("apagar-imagem", { id: foto }, a.sessao)).status, 409);
  assert.equal((await op("apagar-imagens-sem-uso", { ids: [foto] }, a.sessao)).dados.json, 0);
  assert.equal((await op("apagar-imagens-sem-uso", { ids: [foto] }, b.sessao)).dados.json, 0);
});

await teste("geração com IA: outra conta não lê, não continua e não cancela", async () => {
  const pedido = { pedidoId: crypto.randomUUID(), brandId: marcaA.id, tema: "um tema", quantos: 5, visual: "x", comFotos: true };
  assert.equal((await op("iniciar-geracao", pedido, b.sessao)).status, 404, "marca alheia");
  assert.equal((await op("iniciar-geracao", { ...pedido, pedidoId: carrosselA.id }, b.sessao)).status, 404, "carrossel alheio");
  assert.equal((await op("iniciar-geracao", { ...pedido, userId: "x" }, a.sessao)).status, 400);
  const chave = crypto.randomUUID();
  assert.equal((await op("planejar-geracao", { id: carrosselA.id, slides: [{ ...slide, chave }] }, b.sessao)).status, 404);
  assert.equal((await op("gerar-imagem-do-slide", { id: carrosselA.id, chave, recorte: false }, b.sessao)).status, 404);
  assert.equal((await op("concluir-slide-da-geracao", { id: carrosselA.id, chave, slide }, b.sessao)).status, 404);
  assert.equal((await op("cancelar-geracao", { id: carrosselA.id }, b.sessao)).status, 404);
  const revisao = { id: carrosselA.id, caption: "", slides: [slide, slide, slide], roteiro: [1, 2, 3].map(() => ({ foto: "", objeto: "", destaque: "" })) };
  assert.equal((await op("atualizar-roteiro", revisao, b.sessao)).status, 404);
  assert.equal((await op("atualizar-roteiro", revisao)).status, 401);
  assert.equal((await op("atualizar-roteiro", { ...revisao, userId: "x" }, a.sessao)).status, 400);
});

await teste("IA: exige sessão, chave bem formada e não vaza nada", async () => {
  for (const nome of ["get-ia", "salvar-chave-ia", "apagar-chave-ia", "gerar-carrossel-ia", "gerar-imagem-ia"]) {
    assert.equal((await op(nome, {})).status, 401, nome);
  }
  const base = { provedor: "gemini", modeloTexto: "", modeloImagem: "" };
  for (const ruim of [
    { ...base, chave: "curta" },
    { ...base, chave: `${"a".repeat(30)}\r\nx-outro: 1` },
    { ...base, chave: "a".repeat(30), provedor: "http://interno" },
    { ...base, chave: "a".repeat(30), modeloTexto: "../x?y=1" },
    { ...base, chave: "a".repeat(30), userId: "outro" },
  ]) assert.equal((await op("salvar-chave-ia", ruim, a.sessao)).status, 400);
  assert.equal((await op("get-ia", null, a.sessao)).dados.json ?? null, null);
  const semChave = await op("gerar-carrossel-ia", { tema: "um tema", quantos: 5 }, a.sessao);
  assert.equal(semChave.status, 400, "sem chave guardada não gera");
  assert.equal((await op("gerar-imagem-ia", { descricao: "uma casa", formato: "retrato", recorte: false }, a.sessao)).status, 400);
  assert.equal((await op("apagar-chave-ia", null, a.sessao)).status, 404);
});

await teste("CORS libera somente o endereço do app", async () => {
  for (const origem of ["https://site-malicioso.test", "http://localhost:9999", "null"]) {
    const r = await fetch(`${API}/operations/listar-carrosseis`, { method: "OPTIONS", headers: { origin: origem, "access-control-request-method": "POST" } });
    assert.equal(r.headers.get("access-control-allow-origin"), ORIGEM_DO_APP, origem);
  }
});

await teste("CSRF: formulário de outro site não é lido e cookie não autentica", async () => {
  const form = await post("/auth/email/login", null, { cabecalhos: { "content-type": "application/x-www-form-urlencoded" }, cru: `email=${a.email}&password=${SENHA}` });
  assert.ok(form.status >= 400, `status ${form.status}`);
  const comCookie = await post("/operations/listar-carrosseis", { json: null }, { cabecalhos: { cookie: `sessionId=${a.sessao}` } });
  assert.equal(comCookie.status, 401);
});

await teste("cabeçalhos de proteção", async () => {
  const r = await fetch(`${API}/auth/me`);
  assert.equal(r.headers.get("x-content-type-options"), "nosniff");
  assert.ok(r.headers.get("strict-transport-security"));
  assert.ok(r.headers.get("content-security-policy"));
  assert.equal(r.headers.get("x-powered-by"), null);
});

await teste("não revela se um e-mail existe", async () => {
  const errada = await post("/auth/email/login", { email: a.email, password: "outra-senha-1" });
  const inexistente = await post("/auth/email/login", { email: `ninguem-${rodada}@exemplo.test`, password: "outra-senha-1" });
  assert.equal(errada.status, 401);
  assert.equal(inexistente.status, 401);
  assert.equal(errada.texto, inexistente.texto);
  assert.equal((await post("/auth/email/signup", { email: a.email, password: SENHA })).status, 200);
});

await teste("sair invalida a sessão", async () => {
  assert.equal((await post("/auth/logout", {}, { sessao: b.sessao })).status, 200);
  assert.equal((await op("listar-carrosseis", null, b.sessao)).status, 401);
});

await teste("rajada de senhas é bloqueada", async () => {
  const email = `alvo-${rodada}@exemplo.test`;
  const respostas = [];
  for (let i = 0; i < 12; i++) respostas.push((await post("/auth/email/login", { email, password: `chute-${i}-123` })).status);
  assert.ok(respostas.slice(0, 10).every((s) => s === 401), respostas.join());
  assert.equal(respostas.at(-1), 429, respostas.join());
  // variar maiúsculas não escapa do limite
  assert.equal((await post("/auth/email/login", { email: email.toUpperCase(), password: "chute-123" })).status, 429);
});

console.log(falhas ? `\n${falhas} teste(s) falharam.` : "\nTodos os testes passaram.");
process.exit(falhas ? 1 : 0);
