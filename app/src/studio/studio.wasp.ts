import { action, page, query, route, type Spec } from "@wasp.sh/spec";

import { InicioPage } from "../client/paginas/inicio" with { type: "ref" };
import { CriarPage } from "../client/paginas/modelos" with { type: "ref" };
import { CarrosseisPage } from "../client/paginas/carrosseis" with { type: "ref" };
import { EditorPage } from "../client/paginas/editor" with { type: "ref" };
import { DirecaoPage, RoteiroPage } from "../client/paginas/roteiro" with { type: "ref" };
import { MarcaPage, MarcaAntigaPage } from "../client/paginas/marca" with { type: "ref" };
import { ImagensPage } from "../client/paginas/imagens" with { type: "ref" };
import { ConfiguracoesPage } from "../client/paginas/configuracoes" with { type: "ref" };
import { CalendarioPage } from "../client/paginas/calendario" with { type: "ref" };
import { PlanoPage, ContaPage } from "../client/paginas/conta" with { type: "ref" };
import { getMinhaMarca, salvarMarca, listarCarrosseis, obterCarrossel, criarCarrossel, atualizarCarrossel, apagarCarrossel, listarImagens, salvarImagem, apagarImagem, moverCarrossel, gerarMes, listarMarcas, criarMarca, atualizarMarca, obterImagens, apagarImagensSemUso, editarFicha } from "./operations" with { type: "ref" };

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
  route("RoteiroRoute", "/criar/:id/roteiro", page(RoteiroPage, protegida)),
  route("DirecaoRoute", "/criar/:id/direcao", page(DirecaoPage, protegida)),
  route("ModelosRoute", "/modelos", page(CriarPage, protegida)),
  route("MarcasRoute", "/marcas", page(MarcaPage, protegida)),
  route("MarcaRoute", "/marca", page(MarcaAntigaPage, protegida)),
  route("ImagensRoute", "/imagens", page(ImagensPage, protegida)),
  route("MarcaDetalheRoute", "/marcas/:id", page(MarcaPage, protegida)),
  route("ConfiguracoesRoute", "/configuracoes/:secao", page(ConfiguracoesPage, protegida)),
  route("PlanoRoute", "/plano", page(PlanoPage, protegida)),
  route("ContaRoute", "/conta", page(ContaPage, protegida)),
  query(getMinhaMarca, marca),
  action(salvarMarca, marca),
  query(listarCarrosseis, carrossel),
  query(obterCarrossel, carrossel),
  action(criarCarrossel, carrossel),
  action(atualizarCarrossel, carrossel),
  action(editarFicha, carrossel),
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
