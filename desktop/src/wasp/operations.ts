// Substitui o servidor da versão web: as mesmas 12 operações, gravando no próprio computador (IndexedDB).
// As telas continuam importando de "wasp/client/operations"; o vite.config.ts aponta esse nome para cá.
import { QueryClient, useQuery as useQueryTanstack, type UseQueryOptions } from "@tanstack/react-query";
import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type * as z from "zod";

import {
  edicaoCarrosselSchema,
  gerarMesSchema,
  imagemSchema,
  marcaSchema,
  moverSchema,
  novoCarrosselSchema,
  porIdSchema,
} from "../../../app/src/studio/esquemas";
import { MAXIMO_DE_BYTES_DA_IMAGEM, MAXIMO_DE_IMAGENS, type ImagemSalva } from "../../../app/src/studio/opcoes";
import { type Brand, type Carousel, type Image, USUARIO_LOCAL } from "./entities";

const MAXIMO_DE_CARROSSEIS = 500;

interface Banco extends DBSchema {
  marcas: { key: string; value: Brand };
  carrosseis: { key: string; value: Carousel };
  imagens: { key: string; value: Image };
}

let conexao: Promise<IDBPDatabase<Banco>> | undefined;
export const banco = () =>
  (conexao ??= openDB<Banco>("cazatech-studio", 1, {
    upgrade(db) {
      db.createObjectStore("marcas", { keyPath: "id" });
      db.createObjectStore("carrosseis", { keyPath: "id" });
      db.createObjectStore("imagens", { keyPath: "id" });
    },
  }));

export class ErroDoEstudio extends Error {}
const naoEncontrado = (): never => {
  throw new ErroDoEstudio("Não encontrado.");
};
function validar<S extends z.ZodType>(schema: S, args: unknown): z.infer<S> {
  const r = schema.safeParse(args);
  if (!r.success) throw new ErroDoEstudio("Dados inválidos.");
  return r.data;
}
const paraData = (d: string | null) => (d ? new Date(`${d}T00:00:00Z`) : null);
const novoId = () => crypto.randomUUID();
const porData = <T extends { createdAt: Date }>(a: T, b: T) => a.createdAt.getTime() - b.createdAt.getTime();

// Depois de qualquer gravação, as telas releem tudo, como o Wasp fazia.
export const clienteDeConsultas = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } });

type Operacao<A, R> = ((args: A) => Promise<R>) & { nome: string };
function consulta<A, R>(nome: string, fn: (args: A) => Promise<R>): Operacao<A, R> {
  return Object.assign(fn, { nome });
}
function acao<A, R>(nome: string, fn: (args: A) => Promise<R>): Operacao<A, R> {
  return Object.assign(
    async (args: A) => {
      const r = await fn(args);
      await clienteDeConsultas.invalidateQueries();
      return r;
    },
    { nome },
  );
}

export function useQuery<A, R>(op: Operacao<A, R>, args?: A, opcoes?: Partial<UseQueryOptions<R>>) {
  return useQueryTanstack<R>({ queryKey: [op.nome, args ?? null], queryFn: () => op(args as A), ...opcoes });
}

async function primeiraMarca() {
  const marcas = await (await banco()).getAll("marcas");
  return marcas.sort(porData)[0] ?? null;
}

export const getMinhaMarca = consulta("getMinhaMarca", async (_?: void) => primeiraMarca());

export const salvarMarca = acao("salvarMarca", async (args: z.input<typeof marcaSchema>) => {
  const data = validar(marcaSchema, args);
  const db = await banco();
  if (data.logoId && !(await db.get("imagens", data.logoId))) naoEncontrado();
  const atual = await primeiraMarca();
  const marca: Brand = atual
    ? { ...atual, ...data, updatedAt: new Date() }
    : { ...data, id: novoId(), userId: USUARIO_LOCAL, createdAt: new Date(), updatedAt: new Date() };
  await db.put("marcas", marca);
  return marca;
});

export const listarCarrosseis = consulta("listarCarrosseis", async (_?: void) => {
  const todos = await (await banco()).getAll("carrosseis");
  return todos.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()).slice(0, MAXIMO_DE_CARROSSEIS);
});

export const obterCarrossel = consulta("obterCarrossel", async (args: z.input<typeof porIdSchema>) => {
  const { id } = validar(porIdSchema, args);
  return (await (await banco()).get("carrosseis", id)) ?? naoEncontrado();
});

async function confereEspaco(db: IDBPDatabase<Banco>, novos: number) {
  if ((await db.count("carrosseis")) + novos > MAXIMO_DE_CARROSSEIS) throw new ErroDoEstudio("Limite de carrosséis atingido.");
}

export const criarCarrossel = acao("criarCarrossel", async (args: z.input<typeof novoCarrosselSchema>) => {
  const { brandId, date, ...data } = validar(novoCarrosselSchema, args);
  const db = await banco();
  if (!(await db.get("marcas", brandId))) naoEncontrado();
  await confereEspaco(db, 1);
  const agora = new Date();
  const carrossel: Carousel = { ...data, id: novoId(), userId: USUARIO_LOCAL, brandId, date: paraData(date), createdAt: agora, updatedAt: agora };
  await db.put("carrosseis", carrossel);
  return carrossel;
});

export const atualizarCarrossel = acao("atualizarCarrossel", async (args: z.input<typeof edicaoCarrosselSchema>) => {
  const { id, date, ...data } = validar(edicaoCarrosselSchema, args);
  const db = await banco();
  const atual = (await db.get("carrosseis", id)) ?? naoEncontrado();
  await db.put("carrosseis", { ...atual, ...data, date: paraData(date), updatedAt: new Date() });
});

export const apagarCarrossel = acao("apagarCarrossel", async (args: z.input<typeof porIdSchema>) => {
  const { id } = validar(porIdSchema, args);
  const db = await banco();
  if (!(await db.get("carrosseis", id))) naoEncontrado();
  await db.delete("carrosseis", id);
});


export const listarImagens = consulta("listarImagens", async (_?: void): Promise<ImagemSalva[]> => {
  const todas = await (await banco()).getAll("imagens");
  return todas
    .sort((a, b) => porData(b, a))
    .slice(0, MAXIMO_DE_IMAGENS)
    .map(({ id, kind, dataUrl }) => ({ id, kind, dataUrl }));
});

export const salvarImagem = acao("salvarImagem", async (args: z.input<typeof imagemSchema>) => {
  const { kind, dataUrl } = validar(imagemSchema, args);
  if (Math.floor((dataUrl.length - dataUrl.indexOf(",") - 1) * 0.75) > MAXIMO_DE_BYTES_DA_IMAGEM) throw new ErroDoEstudio("Imagem inválida.");
  const db = await banco();
  if ((await db.count("imagens")) >= MAXIMO_DE_IMAGENS) throw new ErroDoEstudio("Limite de imagens atingido. Apague alguma para enviar outra.");
  const id = novoId();
  await db.put("imagens", { id, userId: USUARIO_LOCAL, kind, dataUrl, createdAt: new Date() });
  return { id };
});

export const apagarImagem = acao("apagarImagem", async (args: z.input<typeof porIdSchema>) => {
  const { id } = validar(porIdSchema, args);
  const db = await banco();
  if (!(await db.get("imagens", id))) naoEncontrado();
  await db.delete("imagens", id);
  for (const marca of await db.getAll("marcas")) {
    if (marca.logoId === id) await db.put("marcas", { ...marca, logoId: null });
  }
});

export const moverCarrossel = acao("moverCarrossel", async (args: z.input<typeof moverSchema>) => {
  const { id, date } = validar(moverSchema, args);
  const db = await banco();
  const atual = (await db.get("carrosseis", id)) ?? naoEncontrado();
  await db.put("carrosseis", { ...atual, date: paraData(date), updatedAt: new Date() });
});

export const gerarMes = acao("gerarMes", async (args: z.input<typeof gerarMesSchema>) => {
  const { brandId, posts } = validar(gerarMesSchema, args);
  const db = await banco();
  if (!(await db.get("marcas", brandId))) naoEncontrado();
  await confereEspaco(db, posts.length);
  const tx = db.transaction("carrosseis", "readwrite");
  const agora = new Date();
  // Mesmos valores padrão que o banco da versão web aplica.
  await Promise.all(
    posts.map(({ date, ...post }) =>
      tx.store.put({ ...post, id: novoId(), userId: USUARIO_LOCAL, brandId, date: paraData(date), format: "retrato", status: "rascunho", createdAt: agora, updatedAt: agora }),
    ),
  );
  await tx.done;
  return posts.length;
});
