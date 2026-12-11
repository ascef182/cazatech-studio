import cors from "cors";
import express from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import { config, type ServerSetupFn } from "wasp/server";
import { type MiddlewareConfigFn } from "wasp/server/middleware";

const QUINZE_MINUTOS = 15 * 60 * 1000;
const mensagem = { message: "Muitas tentativas. Espere alguns minutos." };
const comum = { standardHeaders: "draft-8" as const, legacyHeaders: false, message: mensagem };

const ehPostDeAcesso = (req: { baseUrl: string; method: string; path: string }) =>
  req.baseUrl === "/auth" && req.method === "POST" && req.path !== "/logout";

// Contadores ficam na memória de cada instância do servidor (ver docs/SEGURANCA.md).
const porIp = rateLimit({
  ...comum,
  windowMs: QUINZE_MINUTOS,
  limit: 50,
  skip: (req) => !ehPostDeAcesso(req),
});

const porEmail = rateLimit({
  ...comum,
  windowMs: QUINZE_MINUTOS,
  limit: 10,
  skip: (req) => !ehPostDeAcesso(req) || typeof req.body?.email !== "string",
  keyGenerator: (req) =>
    typeof req.body?.email === "string"
      ? `${req.path}:${req.body.email.trim().toLowerCase().slice(0, 200)}`
      : ipKeyGenerator(req.ip ?? ""),
});

const geral = rateLimit({ ...comum, windowMs: 60 * 1000, limit: 300 });

// Só o envio de imagem aceita corpo grande; o resto fica no limite padrão (100 KB).
const ehEnvioDeImagem = (url: string) => url.split("?")[0] === "/operations/salvar-imagem";
const jsonPadrao = express.json();
const jsonDeImagem = express.json({ limit: "1300kb" });
// Um carrossel cheio de camadas, ou um mês inteiro, passa de 100 KB.
const ehCarrossel = (url: string) => /^\/operations\/(criar-carrossel|atualizar-carrossel|gerar-mes|planejar-geracao|concluir-slide-da-geracao)$/.test(url.split("?")[0]);
const jsonDeCarrossel = express.json({ limit: "500kb" });
const limiteDeEnvio = rateLimit({ ...comum, windowMs: QUINZE_MINUTOS, limit: 120, skip: (req) => !ehEnvioDeImagem(req.originalUrl) });

// Cada geração custa dinheiro na conta da pessoa: segura um laço ou um abuso.
const limiteDeIa = rateLimit({ ...comum, windowMs: QUINZE_MINUTOS, limit: 60, skip: (req) => !/^\/operations\/(gerar-carrossel-ia|gerar-imagem-ia|salvar-chave-ia|iniciar-geracao|gerar-imagem-do-slide)$/.test(req.originalUrl.split("?")[0]) });

export const configurarMiddleware: MiddlewareConfigFn = (middleware) => {
  // O Wasp libera qualquer origem em desenvolvimento; aqui vale só o endereço do app.
  middleware.set("cors", cors({ origin: new URL(config.frontendUrl).origin }));
  // O app só fala JSON: formulários de outros sites não são interpretados.
  middleware.delete("express.urlencoded");
  middleware.set("express.json", (req, res, next) => (ehEnvioDeImagem(req.originalUrl) ? jsonDeImagem : ehCarrossel(req.originalUrl) ? jsonDeCarrossel : jsonPadrao)(req, res, next));
  middleware.set("limiteGeral", geral);
  middleware.set("limiteDeEnvio", limiteDeEnvio);
  middleware.set("limiteDeIa", limiteDeIa);
  middleware.set("limitePorIp", porIp);
  middleware.set("limitePorEmail", porEmail);
  return middleware;
};

export const configurarServidor: ServerSetupFn = async ({ app }) => {
  // Em produção há um proxy na frente; sem isto todos teriam o mesmo IP.
  if (!config.isDevelopment) app.set("trust proxy", 1);
  app.disable("x-powered-by");
};
