import * as z from "zod";
import { ACABAMENTOS, ELEMENTOS, type Acabamento, type Elemento } from "./elementos";
import { FOTOS_DE_EXEMPLO } from "./fotos";
import { BOTOES, CABECALHOS, FILTROS, FONTES, FORMAS, FUNDOS, LAYOUTS, MASCARAS, PECAS, TEXTURAS, MAXIMO_DE_BYTES_DA_IMAGEM, MAXIMO_DE_CAMADAS } from "./opcoes";

const texto = (max: number) => z.string().trim().max(max);
export const id = z.string().uuid();

export const marcaSchema = z.strictObject({
  name: texto(40).min(1),
  handle: texto(60),
  area: texto(200),
  tone: texto(40),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  theme: z.enum(["claro", "escuro"]),
  font: z.enum(Object.keys(FONTES) as [keyof typeof FONTES]).default("moderna"),
  logoId: id.nullable().default(null),
});

// Só PNG, JPEG e WebP em base64. SVG fica de fora porque pode carregar script.
export const imagemSchema = z.strictObject({
  kind: z.enum(["logo", "fundo", "foto"]),
  dataUrl: z
    .string()
    .max(Math.ceil((MAXIMO_DE_BYTES_DA_IMAGEM * 4) / 3) + 40)
    .regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/),
});

const cor = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const corOuMarca = z.union([cor, z.literal("marca")]);
const fonte = z.enum(Object.keys(FONTES) as [keyof typeof FONTES]);
const entre = (min: number, max: number) => z.number().min(min).max(max);
// Uma foto enviada pela própria pessoa ou uma das que vêm com o app.
const imagemDoSlide = z.union([id, z.enum(FOTOS_DE_EXEMPLO)]);
const base = {
  id,
  x: entre(-1080, 2160),
  y: entre(-1920, 3840),
  w: entre(10, 2160),
  h: entre(2, 3840),
  giro: entre(-180, 180),
  opacidade: entre(0, 100),
  sombra: entre(0, 100),
  atras: z.boolean(),
  borda: z.strictObject({ cor: corOuMarca, largura: entre(1, 40) }).optional(),
  sombraDura: z.boolean().optional(),
  adesivo: z.boolean().optional(),
  travada: z.boolean().optional(),
  textoSobre: entre(0, 100).optional(),
};
const camadaSchema = z.discriminatedUnion("tipo", [
  z.strictObject({ ...base, tipo: z.literal("texto"), texto: texto(280), fonte, tamanho: entre(12, 320), peso: z.union([z.literal(300), z.literal(500), z.literal(700)]), cor: corOuMarca, alinhar: z.enum(["left", "center", "right"]), caixa: corOuMarca.optional() }),
  z.strictObject({ ...base, tipo: z.literal("foto"), imagem: imagemDoSlide, raio: entre(0, 1080), brilho: entre(0, 100).optional(), mascara: z.enum(MASCARAS).optional(), recorte: z.boolean().optional(), filtro: z.enum(FILTROS).optional(), zoom: entre(100, 300).optional(), foco: z.strictObject({ x: entre(0, 100), y: entre(0, 100) }).optional() }),
  z.strictObject({ ...base, tipo: z.literal("forma"), forma: z.enum(FORMAS), cor: corOuMarca, raio: entre(0, 1080) }),
  z.strictObject({ ...base, tipo: z.literal("elemento"), elemento: z.enum(Object.keys(ELEMENTOS) as [Elemento]), acabamento: z.enum(Object.keys(ACABAMENTOS) as [Acabamento]), tingir: z.boolean().optional(), brilho: entre(0, 100).optional() }),
  z.strictObject({ ...base, tipo: z.literal("peca"), peca: z.enum(PECAS), texto: texto(160), cor: corOuMarca }),
]);

const ajuste = z.strictObject({ x: entre(-2160, 2160), y: entre(-3840, 3840), escala: entre(40, 250).optional() }).optional();

export const slideSchema = z.strictObject({
  chave: id.optional(),
  ajustes: z.strictObject({ chamada: ajuste, titulo: ajuste, sub: ajuste, cta: ajuste }).optional(),
  chamada: texto(60),
  titulo: texto(140),
  sub: texto(280),
  cta: texto(40),
  // Só nomes de uma lista: o navegador nunca manda endereço de imagem nem CSS.
  fundo: z.enum(FUNDOS).default("liso"),
  layout: z.enum(LAYOUTS).default("base"),
  imagem: imagemDoSlide.optional(),
  veu: entre(0, 90).optional(),
  sombraTexto: z.boolean().optional(),
  fonteTitulo: fonte.optional(),
  escalaTitulo: entre(60, 100).optional(),
  corTexto: cor.optional(),
  rodape: z.strictObject({ mostrar: z.boolean(), texto: texto(60) }).optional(),
  camadas: z.array(camadaSchema).max(MAXIMO_DE_CAMADAS).optional(),
  caixaAlta: z.boolean().optional(),
  gigante: z.strictObject({ texto: texto(30), contorno: z.boolean(), fonte: fonte.optional(), y: entre(0, 100).optional(), cor: corOuMarca.optional() }).optional(),
  granulado: z.boolean().optional(),
  cabecalho: z.strictObject({ mostrar: z.boolean(), texto: texto(60), estilo: z.enum(CABECALHOS).optional() }).optional(),
  fonteDestaque: fonte.optional(),
  textura: z.enum(TEXTURAS).optional(),
  focoDoFundo: entre(0, 100).optional(),
  corFundo: cor.optional(),
  fonteTexto: fonte.optional(),
  pesoTitulo: z.union([z.literal(300), z.literal(500), z.literal(700)]).optional(),
  italico: z.boolean().optional(),
  marcaTexto: z.boolean().optional(),
  botao: z.enum(BOTOES).optional(),
  moldura: z.strictObject({ cor: corOuMarca, largura: entre(1, 40), recuo: entre(0, 80) }).optional(),
});

const campos = {
  title: texto(80).min(1),
  format: z.enum(["retrato", "quadrado", "stories", "linkedin"]),
  status: z.enum(["rascunho", "pronto", "postado"]),
  date: z.iso.date().nullable(),
  caption: texto(2200).default(""),
  slides: z.array(slideSchema).min(1).max(12),
};

export const novoCarrosselSchema = z.strictObject({ brandId: id, ...campos });
// `brandId` é opcional: quem não manda continua com a marca que o carrossel já tinha.
export const edicaoCarrosselSchema = z.strictObject({ id, brandId: id.optional(), ...campos });
export const edicaoDeMarcaSchema = marcaSchema.extend({ id });
export const idsSchema = z.strictObject({ ids: z.array(id).max(24) });
export const limpezaSchema = z.strictObject({ ids: z.array(id).min(1).max(500) });
export const porIdSchema = z.strictObject({ id });

// Renomear e mudar a situação pela lista, sem reenviar os slides.
export const fichaSchema = z.strictObject({ id, title: campos.title.optional(), status: campos.status.optional() });
export const moverSchema = z.strictObject({ id, date: z.iso.date().nullable() });
export const gerarMesSchema = z.strictObject({
  brandId: id,
  posts: z.array(z.strictObject({ title: campos.title, date: z.iso.date(), caption: texto(2200), slides: campos.slides })).min(1).max(31),
});
