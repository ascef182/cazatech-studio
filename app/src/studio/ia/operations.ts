import { HttpError, env } from "wasp/server";
import { type ApagarChaveIa, type GerarCarrosselIa, type GerarImagemIa, type GetIa, type SalvarChaveIa } from "wasp/server/operations";
import type { PrismaClient } from "@prisma/client";
import * as z from "zod";
import { exigirUsuario, naoEncontrado, validar } from "../dono";
import { type CarrosselDaIA, FORMATO_DA_RESPOSTA, INSTRUCOES, pedidoDaFoto, pedidoDoCarrossel, respostaSchema } from "./carrossel";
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
  if (!guardada) throw new HttpError(400, "Coloque a sua chave de IA em Conta antes de usar.");
  const provedor = guardada.provider as Provedor;
  const mestre = segredo();
  try {
    return { ...guardada, provedor, chave: destrancar(guardada.cofre, userId, mestre) };
  } catch {
    throw new HttpError(400, "Não foi possível abrir a chave guardada. Salve a chave de novo em Conta.");
  }
}

export const gerarCarrosselIa: GerarCarrosselIa<z.infer<typeof carrosselSchema>, CarrosselDaIA> = async (args, context) => {
  const userId = exigirUsuario(context);
  const { tema, quantos } = validar(carrosselSchema, args);
  const marca = await context.entities.Brand.findFirst({ where: { userId }, orderBy: { createdAt: "asc" } });
  if (!marca) throw new HttpError(400, "Defina a sua marca primeiro.");
  const { provedor, chave, modeloTexto } = await chaveDe(userId, context.entities.ChaveIA);
  const inicio = Date.now();
  const bruto = await pedirTexto(provedor, chave, {
    modelo: modeloTexto || SOBRE_O_PROVEDOR[provedor].texto,
    instrucoes: INSTRUCOES,
    pedido: pedidoDoCarrossel(tema, quantos, marca),
    formato: FORMATO_DA_RESPOSTA,
  }).catch((e) => explicar(e, provedor));
  console.log(`IA: ${provedor} escreveu em ${Math.round((Date.now() - inicio) / 1000)} s`);
  const resposta = respostaSchema.safeParse(bruto);
  if (!resposta.success) throw new HttpError(502, "A IA respondeu fora do formato. Tente de novo.");
  return { ...resposta.data, slides: resposta.data.slides.slice(0, quantos) };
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
