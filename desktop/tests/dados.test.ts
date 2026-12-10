import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";

import { NICHOS, slidesDoModelo } from "../../app/src/studio/modelos";
import { gerarBackup, restaurarBackup } from "../src/backup";
import {
  apagarCarrossel,
  apagarImagem,
  atualizarCarrossel,
  banco,
  criarCarrossel,
  gerarMes,
  getMinhaMarca,
  listarCarrosseis,
  listarImagens,
  moverCarrossel,
  obterCarrossel,
  salvarImagem,
  salvarMarca,
} from "../src/wasp/operations";

const slides = slidesDoModelo(NICHOS[0].modelos[0]);
const marca = { name: "Doce da Vila", handle: "@docedavila", area: "", tone: "", color: "#C2410C", theme: "claro" as const, font: "moderna" as const, logoId: null };
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

async function limpar() {
  const db = await banco();
  await Promise.all((["marcas", "carrosseis", "imagens"] as const).map((l) => db.clear(l)));
}

describe("operações locais", () => {
  beforeEach(limpar);

  it("cria e atualiza a única marca", async () => {
    expect(await getMinhaMarca()).toBeNull();
    const criada = await salvarMarca(marca);
    const editada = await salvarMarca({ ...marca, name: "Outra" });
    expect(editada.id).toBe(criada.id);
    expect((await getMinhaMarca())?.name).toBe("Outra");
  });

  it("recusa dados inválidos, como a versão web", async () => {
    await expect(salvarMarca({ ...marca, color: "vermelho" })).rejects.toThrow("Dados inválidos.");
    await expect(obterCarrossel({ id: crypto.randomUUID() })).rejects.toThrow("Não encontrado.");
  });

  it("cria, edita, move e apaga carrossel", async () => {
    const { id: brandId } = await salvarMarca(marca);
    const c = await criarCarrossel({ brandId, title: "Dicas", format: "retrato", status: "rascunho", date: null, caption: "", slides });
    await atualizarCarrossel({ id: c.id, title: "Dicas novas", format: "quadrado", status: "pronto", date: "2026-12-15", caption: "Legenda", slides });
    await moverCarrossel({ id: c.id, date: "2026-12-20" });
    const salvo = await obterCarrossel({ id: c.id });
    expect(salvo.title).toBe("Dicas novas");
    expect(salvo.date?.toISOString().slice(0, 10)).toBe("2026-12-20");
    await apagarCarrossel({ id: c.id });
    expect(await listarCarrosseis()).toHaveLength(0);
  });

  it("gera o mês com os valores padrão", async () => {
    const { id: brandId } = await salvarMarca(marca);
    const posts = [1, 2, 3].map((d) => ({ title: `Post ${d}`, date: `2026-12-0${d}`, caption: "", slides }));
    expect(await gerarMes({ brandId, posts })).toBe(3);
    const lista = await listarCarrosseis();
    expect(lista).toHaveLength(3);
    expect(lista.every((c) => c.format === "retrato" && c.status === "rascunho")).toBe(true);
  });

  it("apagar a imagem do logo tira o logo da marca", async () => {
    const { id } = await salvarImagem({ kind: "logo", dataUrl: PNG });
    await salvarMarca({ ...marca, logoId: id });
    expect(await listarImagens()).toHaveLength(1);
    await apagarImagem({ id });
    expect((await getMinhaMarca())?.logoId).toBeNull();
    expect(await listarImagens()).toHaveLength(0);
  });
});

describe("backup", () => {
  beforeEach(limpar);

  it("volta tudo, com as datas, depois de apagar", async () => {
    const { id: brandId } = await salvarMarca(marca);
    await salvarImagem({ kind: "foto", dataUrl: PNG });
    await criarCarrossel({ brandId, title: "Dicas", format: "retrato", status: "pronto", date: "2026-12-15", caption: "Oi", slides });
    const arquivo = await gerarBackup();
    await limpar();

    expect(await restaurarBackup(arquivo)).toEqual({ restaurados: 3, ignorados: 0 });
    const [c] = await listarCarrosseis();
    expect(c.title).toBe("Dicas");
    expect(c.date).toBeInstanceOf(Date);
    expect(c.date?.toISOString().slice(0, 10)).toBe("2026-12-15");
    expect((await getMinhaMarca())?.name).toBe("Doce da Vila");
  });

  it("recusa arquivo que não é backup", async () => {
    await expect(restaurarBackup(new Blob(["oi"]))).rejects.toThrow("não é um backup");
    await expect(restaurarBackup(new Blob([JSON.stringify({ formato: "outro" })]))).rejects.toThrow("não é um backup");
  });

  it("deixa de fora itens que não passam nas regras", async () => {
    const backup = {
      formato: "cazatech-studio-backup",
      versao: 1,
      marcas: [{ ...marca, id: crypto.randomUUID(), userId: "x", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }],
      carrosseis: [{ id: crypto.randomUUID(), title: "", slides: "<script>" }],
      imagens: [{ id: crypto.randomUUID(), kind: "logo", dataUrl: "data:image/svg+xml;base64,PHN2Zz4=" }],
    };
    expect(await restaurarBackup(new Blob([JSON.stringify(backup)]))).toEqual({ restaurados: 1, ignorados: 2 });
  });
});
