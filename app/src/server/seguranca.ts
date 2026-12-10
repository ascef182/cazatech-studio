import cors from "cors";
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

export const configurarMiddleware: MiddlewareConfigFn = (middleware) => {
  // O Wasp libera qualquer origem em desenvolvimento; aqui vale só o endereço do app.
  middleware.set("cors", cors({ origin: new URL(config.frontendUrl).origin }));
  // O app só fala JSON: formulários de outros sites não são interpretados.
  middleware.delete("express.urlencoded");
  middleware.set("limiteGeral", geral);
  middleware.set("limitePorIp", porIp);
  middleware.set("limitePorEmail", porEmail);
  return middleware;
};

export const configurarServidor: ServerSetupFn = async ({ app }) => {
  // Em produção há um proxy na frente; sem isto todos teriam o mesmo IP.
  if (!config.isDevelopment) app.set("trust proxy", 1);
  app.disable("x-powered-by");
};
