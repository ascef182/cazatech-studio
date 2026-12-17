import { action, query, type Spec } from "@wasp.sh/spec";

import { apagarChaveIa, atualizarRoteiro, cancelarGeracao, concluirSlideDaGeracao, gerarCarrosselIa, gerarImagemDoSlide, gerarImagemIa, getIa, iniciarGeracao, planejarGeracao, salvarChaveIa } from "./operations" with { type: "ref" };

const chave = { entities: ["ChaveIA"] };

export const iaSpec: Spec = [
  query(getIa, chave),
  action(salvarChaveIa, chave),
  action(apagarChaveIa, chave),
  action(gerarCarrosselIa, { entities: ["ChaveIA", "Brand"] }),
  action(gerarImagemIa, chave),
  action(iniciarGeracao, { entities: ["ChaveIA", "Brand", "Carousel"] }),
  action(atualizarRoteiro, { entities: ["Carousel"] }),
  action(planejarGeracao, { entities: ["Carousel"] }),
  action(gerarImagemDoSlide, { entities: ["ChaveIA", "Carousel", "Image"] }),
  action(concluirSlideDaGeracao, { entities: ["Carousel", "Image"] }),
  action(cancelarGeracao, { entities: ["Carousel", "Image"] }),
];
