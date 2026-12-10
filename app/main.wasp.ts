import { app, page, route } from "@wasp.sh/spec";

import { App } from "./src/client/App" with { type: "ref" };
import { NotFoundPage } from "./src/client/paginas/conta" with { type: "ref" };
import { serverEnvValidationSchema } from "./src/env" with { type: "ref" };
import { LandingPage } from "./src/client/LandingPage" with { type: "ref" };
import { configurarMiddleware, configurarServidor } from "./src/server/seguranca" with { type: "ref" };

import { authConfig, authSpec } from "./src/auth/auth.wasp";
import { studioSpec } from "./src/studio/studio.wasp";
import { iaSpec } from "./src/studio/ia/ia.wasp";

export default app({
  name: "CazaTechStudio",
  wasp: { version: "^0.26.1" },
  title: "CazaTech Studio",
  head: [
    "<link rel='icon' href='/marca-cazatech.png' />",
    "<meta name='description' content='Um mês de carrosséis com a cara da sua marca.' />",
    "<meta name='referrer' content='strict-origin-when-cross-origin' />",
  ],
  auth: authConfig,
  client: { rootComponent: App },
  server: {
    envValidationSchema: serverEnvValidationSchema,
    setupFn: configurarServidor,
    middlewareConfigFn: configurarMiddleware,
  },
  emailSender: {
    // "Dummy" só imprime o e-mail no terminal. Para produção: `CAZA_PRODUCAO=1 wasp build`
    // (envia pelo Resend; o servidor então exige RESEND_API_KEY). A instalação local
    // (`CAZA_LOCAL=1`, pasta instalar/) entrega numa caixa de mensagens do próprio computador.
    provider: process.env.CAZA_PRODUCAO === "1" ? "Resend" : process.env.CAZA_LOCAL === "1" ? "SMTP" : "Dummy",
    defaultFrom: { name: "CazaTech Studio", email: "nao-responda@caza-tech.com" },
  },
  spec: [
    route("LandingPageRoute", "/", page(LandingPage)),
    route("NotFoundRoute", "*", page(NotFoundPage)),
    authSpec,
    studioSpec,
    iaSpec,
  ],
});
