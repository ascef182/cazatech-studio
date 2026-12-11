import { action, page, query, route, type Spec } from "@wasp.sh/spec";

import { InicioPage } from "../client/paginas/inicio" with { type: "ref" };
import { CriarPage } from "../client/paginas/modelos" with { type: "ref" };
import { CarrosseisPage } from "../client/paginas/carrosseis" with { type: "ref" };
import { EditorPage } from "../client/paginas/editor" with { type: "ref" };
import { MarcaPage } from "../client/paginas/marca" with { type: "ref" };
import { CalendarioPage } from "../client/paginas/calendario" with { type: "ref" };
import { PlanoPage, ContaPage } from "../client/paginas/conta" with { type: "ref" };
import { getMinhaMarca, salvarMarca, listarCarrosseis, obterCarrossel, criarCarrossel, atualizarCarrossel, apagarCarrossel, listarImagens, salvarImagem, apagarImagem, moverCarrossel, gerarMes, listarMarcas, criarMarca, atualizarMarca, obterImagens, apagarImagensSemUso } from "./operations" with { type: "ref" };

const protegida = { authRequired: true };
const marca = { entities: ["Brand", "Image"] };
const biblioteca = { entities: ["Image", "Carousel", "Brand"] };
const imagem = { entities: ["Image"] };
const carrossel = { entities: ["Carousel", "Brand"] };

export const studioSpec: Spec = [
  route("InicioRoute", "/inicio", page(InicioPage, protegida)),
  route("CriarRoute", "/criar", page(CriarPage, protegida)),
  route("CalendarioRoute", "/calendario", page(CalendarioPage, protegida)),
  route("CarrosseisRoute", "/carrosseis", page(CarrosseisPage, protegida)),
  route("EditorRoute", "/editor/:id", page(EditorPage, protegida)),
  route("MarcaRoute", "/marca", page(MarcaPage, protegida)),
  route("PlanoRoute", "/plano", page(PlanoPage, protegida)),
  route("ContaRoute", "/conta", page(ContaPage, protegida)),
  query(getMinhaMarca, marca),
  action(salvarMarca, marca),
  query(listarCarrosseis, carrossel),
  query(obterCarrossel, carrossel),
  action(criarCarrossel, carrossel),
  action(atualizarCarrossel, carrossel),
  action(apagarCarrossel, { entities: ["Carousel", "Brand", "Image"] }),
  query(listarImagens, biblioteca),
  query(obterImagens, imagem),
  action(salvarImagem, imagem),
  action(apagarImagem, biblioteca),
  action(apagarImagensSemUso, biblioteca),
  // Só a tabela de marcas: salvar uma imagem não precisa recarregar esta lista.
  query(listarMarcas, { entities: ["Brand"] }),
  action(criarMarca, marca),
  action(atualizarMarca, marca),
  action(moverCarrossel, carrossel),
  action(gerarMes, carrossel),
];
