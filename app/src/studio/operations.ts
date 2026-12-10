import { type Brand, type Carousel } from "wasp/entities";
import { HttpError } from "wasp/server";
import {
  type ApagarCarrossel,
  type ApagarImagem,
  type AtualizarCarrossel,
  type CriarCarrossel,
  type GerarMes,
  type GetMinhaMarca,
  type ListarCarrosseis,
  type ListarImagens,
  type MoverCarrossel,
  type ObterCarrossel,
  type SalvarImagem,
  type SalvarMarca,
} from "wasp/server/operations";
import type * as z from "zod";
import { exigirUsuario, naoEncontrado, validar } from "./dono";
import { edicaoCarrosselSchema, gerarMesSchema, imagemSchema, marcaSchema, moverSchema, novoCarrosselSchema, porIdSchema } from "./esquemas";
import { MAXIMO_DE_BYTES_DA_IMAGEM, MAXIMO_DE_IMAGENS } from "./opcoes";

// Os tipos descrevem o que o app envia; quem garante é `validar`, no servidor.
type Marca = z.infer<typeof marcaSchema>;
type NovoCarrossel = z.infer<typeof novoCarrosselSchema>;
type EdicaoCarrossel = z.infer<typeof edicaoCarrosselSchema>;
type PorId = z.infer<typeof porIdSchema>;

const MAXIMO_DE_CARROSSEIS = 500;
const paraData = (d: string | null) => (d ? new Date(`${d}T00:00:00Z`) : null);

export const getMinhaMarca: GetMinhaMarca<void, Brand | null> = async (_args, context) => {
  const userId = exigirUsuario(context);
  return context.entities.Brand.findFirst({ where: { userId }, orderBy: { createdAt: "asc" } });
};

export const salvarMarca: SalvarMarca<Marca, Brand> = async (args, context) => {
  const userId = exigirUsuario(context);
  const data = validar(marcaSchema, args);
  // O logo precisa ser uma imagem da própria pessoa.
  if (data.logoId && !(await context.entities.Image.findFirst({ where: { id: data.logoId, userId }, select: { id: true } }))) naoEncontrado();
  const atual = await context.entities.Brand.findFirst({ where: { userId }, orderBy: { createdAt: "asc" } });
  return atual
    ? context.entities.Brand.update({ where: { id: atual.id, userId }, data })
    : context.entities.Brand.create({ data: { ...data, userId } });
};

export const listarCarrosseis: ListarCarrosseis<void, Carousel[]> = async (_args, context) => {
  const userId = exigirUsuario(context);
  return context.entities.Carousel.findMany({ where: { userId }, orderBy: { updatedAt: "desc" }, take: MAXIMO_DE_CARROSSEIS });
};

export const obterCarrossel: ObterCarrossel<PorId, Carousel> = async (args, context) => {
  const userId = exigirUsuario(context);
  const { id } = validar(porIdSchema, args);
  return (await context.entities.Carousel.findFirst({ where: { id, userId } })) ?? naoEncontrado();
};

export const criarCarrossel: CriarCarrossel<NovoCarrossel, Carousel> = async (args, context) => {
  const userId = exigirUsuario(context);
  const { brandId, date, ...data } = validar(novoCarrosselSchema, args);
  if (!(await context.entities.Brand.findFirst({ where: { id: brandId, userId } }))) naoEncontrado();
  if ((await context.entities.Carousel.count({ where: { userId } })) >= MAXIMO_DE_CARROSSEIS) {
    throw new HttpError(403, "Limite de carrosséis atingido.");
  }
  return context.entities.Carousel.create({ data: { ...data, date: paraData(date), brandId, userId } });
};

export const atualizarCarrossel: AtualizarCarrossel<EdicaoCarrossel, void> = async (args, context) => {
  const userId = exigirUsuario(context);
  const { id, date, ...data } = validar(edicaoCarrosselSchema, args);
  const { count } = await context.entities.Carousel.updateMany({ where: { id, userId }, data: { ...data, date: paraData(date) } });
  if (!count) naoEncontrado();
};

export const apagarCarrossel: ApagarCarrossel<PorId, void> = async (args, context) => {
  const userId = exigirUsuario(context);
  const { id } = validar(porIdSchema, args);
  const { count } = await context.entities.Carousel.deleteMany({ where: { id, userId } });
  if (!count) naoEncontrado();
};

type NovaImagem = z.infer<typeof imagemSchema>;
export type ImagemSalva = { id: string; kind: string; dataUrl: string };

// Confere os primeiros bytes: o que o navegador declara não basta.
const ASSINATURAS: Record<string, (b: Buffer) => boolean> = {
  png: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  jpeg: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  webp: (b) => b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP",
};

export const listarImagens: ListarImagens<void, ImagemSalva[]> = async (_args, context) => {
  const userId = exigirUsuario(context);
  const imagens = await context.entities.Image.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: MAXIMO_DE_IMAGENS });
  return imagens.map((i) => ({ id: i.id, kind: i.kind, dataUrl: `data:image/${i.mime};base64,${Buffer.from(i.data).toString("base64")}` }));
};

export const salvarImagem: SalvarImagem<NovaImagem, { id: string }> = async (args, context) => {
  const userId = exigirUsuario(context);
  const { kind, dataUrl } = validar(imagemSchema, args);
  const [cabecalho, base64] = dataUrl.split(",");
  const mime = cabecalho.slice("data:image/".length, -";base64".length);
  const data = Buffer.from(base64, "base64");
  if (data.length > MAXIMO_DE_BYTES_DA_IMAGEM || !ASSINATURAS[mime](data)) throw new HttpError(400, "Imagem inválida.");
  if ((await context.entities.Image.count({ where: { userId } })) >= MAXIMO_DE_IMAGENS) {
    throw new HttpError(403, "Limite de imagens atingido. Apague alguma para enviar outra.");
  }
  const { id } = await context.entities.Image.create({ data: { userId, kind, mime, data } });
  return { id };
};

export const apagarImagem: ApagarImagem<PorId, void> = async (args, context) => {
  const userId = exigirUsuario(context);
  const { id } = validar(porIdSchema, args);
  const { count } = await context.entities.Image.deleteMany({ where: { id, userId } });
  if (!count) naoEncontrado();
  await context.entities.Brand.updateMany({ where: { userId, logoId: id }, data: { logoId: null } });
};

export const moverCarrossel: MoverCarrossel<z.infer<typeof moverSchema>, void> = async (args, context) => {
  const userId = exigirUsuario(context);
  const { id, date } = validar(moverSchema, args);
  const { count } = await context.entities.Carousel.updateMany({ where: { id, userId }, data: { date: paraData(date) } });
  if (!count) naoEncontrado();
};

export const gerarMes: GerarMes<z.infer<typeof gerarMesSchema>, number> = async (args, context) => {
  const userId = exigirUsuario(context);
  const { brandId, posts } = validar(gerarMesSchema, args);
  if (!(await context.entities.Brand.findFirst({ where: { id: brandId, userId } }))) naoEncontrado();
  if ((await context.entities.Carousel.count({ where: { userId } })) + posts.length > MAXIMO_DE_CARROSSEIS) {
    throw new HttpError(403, "Limite de carrosséis atingido.");
  }
  const { count } = await context.entities.Carousel.createMany({
    data: posts.map(({ date, ...post }) => ({ ...post, date: paraData(date), brandId, userId })),
  });
  return count;
};
