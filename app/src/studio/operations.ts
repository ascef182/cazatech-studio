import { type Brand, type Carousel } from "wasp/entities";
import { HttpError } from "wasp/server";
import {
  type ApagarCarrossel,
  type ApagarImagem,
  type ApagarImagensSemUso,
  type AtualizarMarca,
  type CriarMarca,
  type ListarMarcas,
  type ObterImagens,
  type AtualizarCarrossel,
  type CriarCarrossel,
  type EditarFicha,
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
import { edicaoCarrosselSchema, edicaoDeMarcaSchema, fichaSchema, gerarMesSchema, idsSchema, limpezaSchema, imagemSchema, marcaSchema, moverSchema, novoCarrosselSchema, porIdSchema } from "./esquemas";
import { MAXIMO_DE_BYTES_DA_IMAGEM, MAXIMO_DE_BYTES_NA_CONTA, MAXIMO_DE_IMAGENS } from "./opcoes";
import { ondeSaoUsadas, podeApagar } from "./uso";

// Os tipos descrevem o que o app envia; quem garante é `validar`, no servidor.
type Marca = z.infer<typeof marcaSchema>;
type NovoCarrossel = z.infer<typeof novoCarrosselSchema>;
type EdicaoCarrossel = z.infer<typeof edicaoCarrosselSchema>;
type PorId = z.infer<typeof porIdSchema>;

const MAXIMO_DE_CARROSSEIS = 500;
const MAXIMO_DE_MARCAS = 50;
// Imagem como veio do provedor, guardada só até virar a imagem do slide.
export const BRUTA = "bruta";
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

export const listarMarcas: ListarMarcas<void, Brand[]> = async (_args, context) => {
  const userId = exigirUsuario(context);
  return context.entities.Brand.findMany({ where: { userId }, orderBy: { createdAt: "asc" } });
};

export const criarMarca: CriarMarca<Marca, Brand> = async (args, context) => {
  const userId = exigirUsuario(context);
  const data = validar(marcaSchema, args);
  if (data.logoId && !(await context.entities.Image.findFirst({ where: { id: data.logoId, userId }, select: { id: true } }))) naoEncontrado();
  if ((await context.entities.Brand.count({ where: { userId } })) >= MAXIMO_DE_MARCAS) throw new HttpError(403, "Limite de marcas atingido.");
  return context.entities.Brand.create({ data: { ...data, userId } });
};

export const atualizarMarca: AtualizarMarca<z.infer<typeof edicaoDeMarcaSchema>, Brand> = async (args, context) => {
  const userId = exigirUsuario(context);
  const { id, ...data } = validar(edicaoDeMarcaSchema, args);
  if (data.logoId && !(await context.entities.Image.findFirst({ where: { id: data.logoId, userId }, select: { id: true } }))) naoEncontrado();
  if (!(await context.entities.Brand.findFirst({ where: { id, userId }, select: { id: true } }))) naoEncontrado();
  return context.entities.Brand.update({ where: { id, userId }, data });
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
  if (data.brandId && !(await context.entities.Brand.findFirst({ where: { id: data.brandId, userId }, select: { id: true } }))) naoEncontrado();
  const { count } = await context.entities.Carousel.updateMany({ where: { id, userId }, data: { ...data, date: paraData(date) } });
  if (!count) naoEncontrado();
};

export const editarFicha: EditarFicha<z.infer<typeof fichaSchema>, void> = async (args, context) => {
  const userId = exigirUsuario(context);
  const { id, ...data } = validar(fichaSchema, args);
  const { count } = await context.entities.Carousel.updateMany({ where: { id, userId }, data });
  if (!count) naoEncontrado();
};

export const apagarCarrossel: ApagarCarrossel<PorId, void> = async (args, context) => {
  const userId = exigirUsuario(context);
  const { id } = validar(porIdSchema, args);
  const atual = await context.entities.Carousel.findFirst({ where: { id, userId }, select: { geracao: true } });
  const { count } = await context.entities.Carousel.deleteMany({ where: { id, userId } });
  if (!count) naoEncontrado();
  // Só as imagens intermediárias da IA saem junto; as fotos que aparecem na biblioteca ficam.
  const brutas = ((atual?.geracao as { itens?: { imagem?: string }[] } | null)?.itens ?? []).flatMap((i) => (i.imagem ? [i.imagem] : []));
  if (brutas.length) await context.entities.Image.deleteMany({ where: { id: { in: brutas }, userId, kind: BRUTA } });
};

type NovaImagem = z.infer<typeof imagemSchema>;
export type ImagemSalva = { id: string; kind: string; dataUrl: string };
// A lista não leva o conteúdo: cada tela pede só as imagens que vai desenhar.
export type FichaDeImagem = { id: string; kind: string; tamanho: number; usos: string[]; podeApagar: boolean };

// Confere os primeiros bytes: o que o navegador declara não basta.
const ASSINATURAS: Record<string, (b: Buffer) => boolean> = {
  png: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  jpeg: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  webp: (b) => b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP",
};

const emDataUrl = (i: { id: string; kind: string; mime: string; data: Uint8Array }): ImagemSalva => ({ id: i.id, kind: i.kind, dataUrl: `data:image/${i.mime};base64,${Buffer.from(i.data).toString("base64")}` });

export const listarImagens: ListarImagens<void, FichaDeImagem[]> = async (_args, context) => {
  const userId = exigirUsuario(context);
  const [imagens, carrosseis, marcas] = await Promise.all([
    context.entities.Image.findMany({ where: { userId, kind: { not: BRUTA } }, orderBy: { createdAt: "desc" }, take: MAXIMO_DE_IMAGENS, select: { id: true, kind: true, tamanho: true, createdAt: true } }),
    context.entities.Carousel.findMany({ where: { userId }, select: { title: true, slides: true, geracao: true } }),
    context.entities.Brand.findMany({ where: { userId }, select: { name: true, logoId: true } }),
  ]);
  const usos = ondeSaoUsadas(carrosseis, marcas);
  return imagens.map((i) => ({ id: i.id, kind: i.kind, tamanho: i.tamanho ?? 0, usos: usos.get(i.id) ?? [], podeApagar: podeApagar(i, usos, Date.now()) }));
};

export const obterImagens: ObterImagens<z.infer<typeof idsSchema>, ImagemSalva[]> = async (args, context) => {
  const userId = exigirUsuario(context);
  const { ids } = validar(idsSchema, args);
  return (await context.entities.Image.findMany({ where: { id: { in: ids }, userId } })).map(emDataUrl);
};

export const salvarImagem: SalvarImagem<NovaImagem, { id: string }> = async (args, context) => {
  const userId = exigirUsuario(context);
  const { kind, dataUrl } = validar(imagemSchema, args);
  const [cabecalho, base64] = dataUrl.split(",");
  const mime = cabecalho.slice("data:image/".length, -";base64".length);
  const data = Buffer.from(base64, "base64");
  if (data.length > MAXIMO_DE_BYTES_DA_IMAGEM || !ASSINATURAS[mime](data)) throw new HttpError(400, "Imagem inválida.");
  const { _count, _sum } = await context.entities.Image.aggregate({ where: { userId }, _count: true, _sum: { tamanho: true } });
  if (_count >= MAXIMO_DE_IMAGENS || (_sum.tamanho ?? 0) + data.length > MAXIMO_DE_BYTES_NA_CONTA) {
    throw new HttpError(403, "O espaço de imagens acabou. Em Imagens, apague as que não estão em uso.");
  }
  const { id } = await context.entities.Image.create({ data: { userId, kind, mime, data, tamanho: data.length } });
  return { id };
};

export const apagarImagem: ApagarImagem<PorId, void> = async (args, context) => {
  const userId = exigirUsuario(context);
  const { id } = validar(porIdSchema, args);
  if (!(await context.entities.Image.findFirst({ where: { id, userId }, select: { id: true } }))) naoEncontrado();
  // Foto que aparece em algum carrossel não sai. O logo sai, e a marca fica sem ele.
  const usos = ondeSaoUsadas(await context.entities.Carousel.findMany({ where: { userId }, select: { title: true, slides: true, geracao: true } }), []).get(id);
  if (usos) throw new HttpError(409, `Esta imagem está em uso em: ${usos.slice(0, 3).join(", ")}.`);
  await context.entities.Image.deleteMany({ where: { id, userId } });
  await context.entities.Brand.updateMany({ where: { userId, logoId: id }, data: { logoId: null } });
};

export const apagarImagensSemUso: ApagarImagensSemUso<z.infer<typeof limpezaSchema>, number> = async (args, context) => {
  const userId = exigirUsuario(context);
  const { ids } = validar(limpezaSchema, args);
  const [imagens, carrosseis, marcas] = await Promise.all([
    context.entities.Image.findMany({ where: { id: { in: ids }, userId }, select: { id: true, createdAt: true } }),
    context.entities.Carousel.findMany({ where: { userId }, select: { title: true, slides: true, geracao: true } }),
    context.entities.Brand.findMany({ where: { userId }, select: { name: true, logoId: true } }),
  ]);
  const usos = ondeSaoUsadas(carrosseis, marcas);
  // O navegador sugere; quem decide o que está sem uso é o servidor.
  const livres = imagens.filter((i) => podeApagar(i, usos, Date.now())).map((i) => i.id);
  return (await context.entities.Image.deleteMany({ where: { id: { in: livres }, userId } })).count;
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
