import { action, query, type Spec } from "@wasp.sh/spec";

import { apagarChaveIa, gerarCarrosselIa, gerarImagemIa, getIa, salvarChaveIa } from "./operations" with { type: "ref" };

const chave = { entities: ["ChaveIA"] };

export const iaSpec: Spec = [
  query(getIa, chave),
  action(salvarChaveIa, chave),
  action(apagarChaveIa, chave),
  action(gerarCarrosselIa, { entities: ["ChaveIA", "Brand"] }),
  action(gerarImagemIa, chave),
];
