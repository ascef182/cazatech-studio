import { type Brand, type Carousel } from "wasp/entities";
import { HttpError } from "wasp/server";
import {
  type ApagarCarrossel,
  type AtualizarCarrossel,
  type CriarCarrossel,
  type GetMinhaMarca,
  type ListarCarrosseis,
  type ObterCarrossel,
  type SalvarMarca,
} from "wasp/server/operations";
import type * as z from "zod";
import { exigirUsuario, naoEncontrado, validar } from "./dono";
import { edicaoCarrosselSchema, marcaSchema, novoCarrosselSchema, porIdSchema } from "./esquemas";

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
