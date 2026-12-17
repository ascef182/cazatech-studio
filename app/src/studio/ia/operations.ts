import { HttpError, env } from "wasp/server";
import { type ApagarChaveIa, type CancelarGeracao, type ConcluirSlideDaGeracao, type GerarCarrosselIa, type GerarImagemDoSlide, type GerarImagemIa, type GetIa, type IniciarGeracao, type AtualizarRoteiro, PlanejarGeracao, type SalvarChaveIa } from "wasp/server/operations";
import type { PrismaClient } from "@prisma/client";
import { slideSchema, id as uuid } from "../esquemas";
import { type Slide } from "../opcoes";
import { BRUTA } from "../operations";
import { criarGeracao, type Geracao, planejar, registrar, revisar, reservar } from "./geracao";
import * as z from "zod";
import { exigirUsuario, naoEncontrado, validar } from "../dono";
import { type CarrosselDaIA, FORMATO_DA_RESPOSTA, INSTRUCOES, pedidoDaFoto, OBJETIVOS, pedidoDoCarrossel, type Intencao, respostaSchema } from "./carrossel";
import { destrancar, trancar } from "./cofre";
import { PROPORCOES, PROVEDORES, type Provedor, SOBRE_O_PROVEDOR } from "./opcoes";
import { conferirChave, ErroDoProvedor, pedirImagem, pedirTexto } from "./provedores";

// Só letras, números e os sinais usados em nomes de modelos e chaves: nada de espaço ou quebra de linha.
const modelo = z.string().trim().max(80).regex(/^[A-Za-z0-9._:/-]*$/);
const chaveSchema = z.strictObject({ provedor: z.enum(PROVEDORES), chave: z.string().trim().regex(/^[A-Za-z0-9._-]{20,300}$/), modeloTexto: modelo, modeloImagem: modelo });
const carrosselSchema = z.strictObject({ tema: z.string().trim().min(3).max(600), quantos: z.number().int().min(3).max(10) });
const imagemSchema = z.strictObject({ descricao: z.string().trim().min(3).max(600), formato: z.enum(Object.keys(PROPORCOES) as [keyof typeof PROPORCOES]), recorte: z.boolean() });

function segredo(): string {
  if (!env.SEGREDO_DAS_CHAVES) throw new HttpError(503, "A IA não está ligada nesta instalação (falta SEGREDO_DAS_CHAVES no servidor).");
  return env.SEGREDO_DAS_CHAVES;
}

// Nunca registra a chave nem o pedido: só o provedor e o número da resposta.
function explicar(erro: unknown, provedor: Provedor): never {
  const status = erro instanceof ErroDoProvedor ? erro.status : 0;
  console.warn(`IA: ${provedor} respondeu ${status || "sem resposta"}`);
  const nome = SOBRE_O_PROVEDOR[provedor].nome;
  const detalhe = erro instanceof ErroDoProvedor && erro.detalhe ? ` (${erro.detalhe})` : "";
  // Nunca devolve 401: o app entenderia que a sessão caiu.
  if (status === 401 || status === 403) throw new HttpError(400, `O ${nome} recusou a chave ou ela não tem acesso a este modelo.${detalhe}`);
  // "limit: 0" quer dizer que o plano não inclui este modelo: esperar não resolve.
  if (status === 429 && erro instanceof ErroDoProvedor && /limit: 0\b/.test(erro.detalhe)) {
    throw new HttpError(429, `O seu plano no ${nome} não inclui este modelo (limite zero). Para fotos, ative o faturamento no provedor ou use outro; os textos continuam funcionando.`);
  }
  if (status === 429) throw new HttpError(429, `O ${nome} informou limite de uso ou falta de créditos.${detalhe}`);
  if (status) throw new HttpError(502, `O ${nome} não conseguiu atender.${detalhe}`);
  throw new HttpError(502, `Sem resposta do ${nome}. Confira a internet e tente de novo.`);
}

export const getIa: GetIa<void, { provedor: Provedor; final: string; modeloTexto: string; modeloImagem: string } | null> = async (_args, context) => {
  const userId = exigirUsuario(context);
  const guardada = await context.entities.ChaveIA.findUnique({ where: { userId } });
  // A chave em si nunca volta para o navegador.
  return guardada && { provedor: guardada.provider as Provedor, final: guardada.final, modeloTexto: guardada.modeloTexto, modeloImagem: guardada.modeloImagem };
};

export const salvarChaveIa: SalvarChaveIa<z.infer<typeof chaveSchema>, void> = async (args, context) => {
  const userId = exigirUsuario(context);
  const { provedor, chave, modeloTexto, modeloImagem } = validar(chaveSchema, args);
  const cofre = trancar(chave, userId, segredo());
  await conferirChave(provedor, chave).catch((e) => explicar(e, provedor));
  const data = { provider: provedor, cofre, final: chave.slice(-4), modeloTexto, modeloImagem };
  await context.entities.ChaveIA.upsert({ where: { userId }, create: { userId, ...data }, update: data });
};

export const apagarChaveIa: ApagarChaveIa<void, void> = async (_args, context) => {
  const userId = exigirUsuario(context);
  const { count } = await context.entities.ChaveIA.deleteMany({ where: { userId } });
  if (!count) naoEncontrado();
};

async function chaveDe(userId: string, chaves: PrismaClient["chaveIA"]) {
  const guardada = await chaves.findUnique({ where: { userId } });
  if (!guardada) throw new HttpError(400, "Coloque a sua chave de IA em Configurações antes de usar.");
  const provedor = guardada.provider as Provedor;
  const mestre = segredo();
  try {
    return { ...guardada, provedor, chave: destrancar(guardada.cofre, userId, mestre) };
  } catch {
    throw new HttpError(400, "Não foi possível abrir a chave guardada. Salve a chave de novo em Configurações.");
  }
}

type Contexto = { entities: { Brand: PrismaClient["brand"]; ChaveIA: PrismaClient["chaveIA"] } };
type Marca = { name: string; area: string; tone: string };

async function escreverRoteiro(userId: string, tema: string, quantos: number, marca: Marca, chaves: Contexto["entities"]["ChaveIA"], intencao?: Intencao): Promise<CarrosselDaIA> {
  const { provedor, chave, modeloTexto } = await chaveDe(userId, chaves);
  const inicio = Date.now();
  const bruto = await pedirTexto(provedor, chave, {
    modelo: modeloTexto || SOBRE_O_PROVEDOR[provedor].texto,
    instrucoes: INSTRUCOES,
    pedido: pedidoDoCarrossel(tema, quantos, marca, intencao),
    formato: FORMATO_DA_RESPOSTA,
  }).catch((e) => explicar(e, provedor));
  console.log(`IA: ${provedor} escreveu em ${Math.round((Date.now() - inicio) / 1000)} s`);
  const resposta = respostaSchema.safeParse(bruto);
  if (!resposta.success) throw new HttpError(502, "A IA respondeu fora do formato. Tente de novo.");
  return { ...resposta.data, slides: resposta.data.slides.slice(0, quantos) };
}

export const gerarCarrosselIa: GerarCarrosselIa<z.infer<typeof carrosselSchema>, CarrosselDaIA> = async (args, context) => {
  const userId = exigirUsuario(context);
  const { tema, quantos } = validar(carrosselSchema, args);
  const marca = await context.entities.Brand.findFirst({ where: { userId }, orderBy: { createdAt: "asc" } });
  if (!marca) throw new HttpError(400, "Defina a sua marca primeiro.");
  return escreverRoteiro(userId, tema, quantos, marca, context.entities.ChaveIA);
};

// Pedidos de texto em andamento: um duplo clique não cobra duas vezes.
const escrevendo = new Set<string>();
const inicioSchema = z.strictObject({ ...carrosselSchema.shape, pedidoId: uuid, brandId: uuid, visual: z.string().trim().min(1).max(60), comFotos: z.boolean(), objetivo: z.enum(OBJETIVOS).optional(), publico: z.string().trim().max(120).optional() });

export const iniciarGeracao: IniciarGeracao<z.infer<typeof inicioSchema>, { id: string }> = async (args, context) => {
  const userId = exigirUsuario(context);
  const { pedidoId, brandId, tema, quantos, visual, comFotos, objetivo, publico } = validar(inicioSchema, args);
  // O mesmo pedido repetido devolve o rascunho que já existe.
  const existente = await context.entities.Carousel.findUnique({ where: { id: pedidoId }, select: { userId: true } });
  if (existente) return existente.userId === userId ? { id: pedidoId } : naoEncontrado();
  const marca = await context.entities.Brand.findFirst({ where: { id: brandId, userId } });
  if (!marca) naoEncontrado();
  if ((await context.entities.Carousel.count({ where: { userId } })) >= 500) throw new HttpError(403, "Limite de carrosséis atingido.");
  if (escrevendo.has(pedidoId)) throw new HttpError(409, "Este carrossel já está sendo escrito.");
  escrevendo.add(pedidoId);
  try {
    const resposta = await escreverRoteiro(userId, tema, quantos, marca, context.entities.ChaveIA, { objetivo, publico });
    // O rascunho nasce aqui, no servidor: fechar a aba depois deste pedido não perde o texto.
    const slides = resposta.slides.map(({ chamada, titulo, sub, cta }) => ({ chamada, titulo, sub, cta, fundo: "liso", layout: "base" }));
    const roteiro = resposta.slides.map(({ foto, objeto, destaque, titulo }) => ({ foto: foto || titulo, objeto, destaque }));
    const geracao = criarGeracao({ tema, visual, quantos, comFotos }, roteiro, Date.now());
    await context.entities.Carousel.create({ data: { id: pedidoId, userId, brandId, title: resposta.nome || "Carrossel com IA", caption: resposta.legenda, slides, geracao } });
    return { id: pedidoId };
  } finally {
    escrevendo.delete(pedidoId);
  }
};

type Carrosseis = PrismaClient["carousel"];

async function minhaGeracao(carrosseis: Carrosseis, id: string, userId: string) {
  const carrossel = await carrosseis.findFirst({ where: { id, userId } });
  if (!carrossel?.geracao) naoEncontrado();
  return { carrossel, geracao: carrossel.geracao as unknown as Geracao };
}

const revisaoSchema = z.strictObject({
  id: uuid,
  caption: z.string().max(2200),
  slides: z.array(slideSchema).min(3).max(10),
  roteiro: z.array(z.strictObject({ foto: z.string().max(300), objeto: z.string().max(40), destaque: z.string().max(40) })).min(3).max(10),
  visual: z.string().trim().min(1).max(60).optional(),
  comFotos: z.boolean().optional(),
  direcao: z.string().trim().max(300).optional(),
  paleta: z.number().int().min(0).max(9).optional(),
});

// Texto e descrição de imagem andam juntos: o roteiro é por posição.
export const atualizarRoteiro: AtualizarRoteiro<z.infer<typeof revisaoSchema>, void> = async (args, context) => {
  const userId = exigirUsuario(context);
  const { id, slides, caption, ...revisao } = validar(revisaoSchema, args);
  if (slides.length !== revisao.roteiro.length) throw new HttpError(400, "Dados inválidos.");
  const { geracao } = await minhaGeracao(context.entities.Carousel, id, userId);
  const nova = revisar(geracao, revisao, Date.now());
  if (!nova) throw new HttpError(409, "Este carrossel já foi montado. Edite os textos no editor.");
  await context.entities.Carousel.updateMany({ where: { id, userId }, data: { slides, caption, geracao: nova } });
};

const planoSchema = z.strictObject({ id: uuid, slides: z.array(slideSchema).min(1).max(12) });

export const planejarGeracao: PlanejarGeracao<z.infer<typeof planoSchema>, void> = async (args, context) => {
  const userId = exigirUsuario(context);
  const { id, slides } = validar(planoSchema, args);
  const { geracao } = await minhaGeracao(context.entities.Carousel, id, userId);
  // Já planejada (outra aba chegou antes): não mexe.
  if (geracao.estado !== "roteiro") return;
  const chaves = slides.map((s) => s.chave).filter((c): c is string => !!c);
  if (chaves.length !== slides.length) throw new HttpError(400, "Dados inválidos.");
  await context.entities.Carousel.updateMany({ where: { id, userId }, data: { slides, geracao: planejar(geracao, chaves, Date.now()) } });
};

const doSlideSchema = z.strictObject({ id: uuid, chave: uuid, recorte: z.boolean() });

export const gerarImagemDoSlide: GerarImagemDoSlide<z.infer<typeof doSlideSchema>, { dataUrl: string }> = async (args, context) => {
  const userId = exigirUsuario(context);
  const { id, chave, recorte } = validar(doSlideSchema, args);
  const { carrossel, geracao } = await minhaGeracao(context.entities.Carousel, id, userId);
  const reserva = reservar(geracao, chave, Date.now());
  if (reserva.acao === "esperar") throw new HttpError(409, "Esta imagem ainda está sendo criada. Aguarde um pouco e continue.");
  if (reserva.acao === "desistir") throw new HttpError(409, "Não há imagem a criar para este slide.");
  if (reserva.acao === "usar") {
    const guardada = await context.entities.Image.findFirst({ where: { id: reserva.imagem, userId } });
    if (guardada) return { dataUrl: `data:image/${guardada.mime};base64,${Buffer.from(guardada.data).toString("base64")}` };
    throw new HttpError(409, "A imagem guardada sumiu. Cancele a geração e crie a foto pelo editor.");
  }
  const posicao = geracao.itens.findIndex((i) => i.chave === chave);
  // Só uma aba ganha a reserva: a gravação exige que nada tenha mudado desde a leitura.
  const { count } = await context.entities.Carousel.updateMany({ where: { id, userId, updatedAt: carrossel.updatedAt }, data: { geracao: reserva.geracao } });
  if (!count) throw new HttpError(409, "O carrossel mudou agora há pouco. Tente de novo.");
  const anotar = async (registro: Parameters<typeof registrar>[2]) => {
    const atual = await minhaGeracao(context.entities.Carousel, id, userId);
    await context.entities.Carousel.updateMany({ where: { id, userId }, data: { geracao: registrar(atual.geracao, chave, registro, Date.now()) } });
  };
  try {
    const { provedor, chave: segredoDoProvedor, modeloImagem } = await chaveDe(userId, context.entities.ChaveIA);
    const dataUrl = await pedirImagem(provedor, segredoDoProvedor, {
      modelo: modeloImagem || SOBRE_O_PROVEDOR[provedor].imagem,
      descricao: pedidoDaFoto(geracao.roteiro[posicao]?.foto || geracao.briefing.tema, recorte, geracao.briefing.direcao),
      proporcao: PROPORCOES.retrato,
    }).catch((e) => explicar(e, provedor));
    // Guarda antes de responder: se a aba fechar agora, a imagem paga não se perde.
    const [cabecalho, base64] = dataUrl.split(",");
    const data = Buffer.from(base64, "base64");
    if (data.length > 12_000_000) throw new HttpError(502, "A imagem veio grande demais.");
    const imagem = await context.entities.Image.create({ data: { userId, kind: BRUTA, mime: cabecalho.slice("data:image/".length, -";base64".length), data, tamanho: data.length }, select: { id: true } });
    await anotar({ estado: "gerada", imagem: imagem.id });
    return { dataUrl };
  } catch (erro) {
    await anotar({ estado: "falhou", erro: erro instanceof HttpError ? erro.message : "Não foi possível criar a imagem." });
    throw erro;
  }
};

const conclusaoSchema = z.strictObject({ id: uuid, chave: uuid, slide: slideSchema.optional(), erro: z.string().trim().max(300).optional() });

export const concluirSlideDaGeracao: ConcluirSlideDaGeracao<z.infer<typeof conclusaoSchema>, void> = async (args, context) => {
  const userId = exigirUsuario(context);
  const { id, chave, slide, erro } = validar(conclusaoSchema, args);
  const { carrossel, geracao } = await minhaGeracao(context.entities.Carousel, id, userId);
  const slides = (carrossel.slides as unknown as Slide[]).map((s) => (slide && s.chave === chave ? slide : s));
  const bruta = geracao.itens.find((i) => i.chave === chave)?.imagem;
  const registro = slide ? { estado: "feita" as const, imagem: undefined } : { estado: "falhou" as const, erro: erro || "Não foi possível usar a imagem." };
  await context.entities.Carousel.updateMany({ where: { id, userId }, data: { slides, geracao: registrar(geracao, chave, registro, Date.now()) } });
  if (slide && bruta) await context.entities.Image.deleteMany({ where: { id: bruta, userId, kind: BRUTA } });
};

export const cancelarGeracao: CancelarGeracao<{ id: string }, void> = async (args, context) => {
  const userId = exigirUsuario(context);
  const { id } = validar(z.strictObject({ id: uuid }), args);
  const { geracao } = await minhaGeracao(context.entities.Carousel, id, userId);
  const brutas = geracao.itens.flatMap((i) => (i.imagem ? [i.imagem] : []));
  await context.entities.Carousel.updateMany({ where: { id, userId }, data: { geracao: { ...geracao, estado: "cancelada", itens: geracao.itens.map((i) => ({ ...i, imagem: undefined })), atualizacao: Date.now() } } });
  if (brutas.length) await context.entities.Image.deleteMany({ where: { id: { in: brutas }, userId, kind: BRUTA } });
};

export const gerarImagemIa: GerarImagemIa<z.infer<typeof imagemSchema>, { dataUrl: string }> = async (args, context) => {
  const userId = exigirUsuario(context);
  const { descricao, formato, recorte } = validar(imagemSchema, args);
  const { provedor, chave, modeloImagem } = await chaveDe(userId, context.entities.ChaveIA);
  const dataUrl = await pedirImagem(provedor, chave, {
    modelo: modeloImagem || SOBRE_O_PROVEDOR[provedor].imagem,
    descricao: pedidoDaFoto(descricao, recorte),
    proporcao: PROPORCOES[formato],
  }).catch((e) => explicar(e, provedor));
  return { dataUrl };
};
