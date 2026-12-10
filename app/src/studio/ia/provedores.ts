// As chamadas aos provedores, só no servidor. Os endereços são fixos: nada do que a pessoa
// digita vira parte de um endereço.
import type { Provedor } from "./opcoes";

export class ErroDoProvedor extends Error {
  status: number;
  detalhe: string;
  constructor(status: number, detalhe: string) {
    super(`provedor respondeu ${status}`);
    this.status = status;
    this.detalhe = detalhe;
  }
}

// Tira da mensagem do provedor qualquer coisa com cara de chave antes de mostrar.
export const semSegredos = (texto: string, chave: string) =>
  texto.split(chave).join("…").replace(/[A-Za-z0-9_\-*.]{24,}/g, (t) => (/^(gemini|gpt)-/.test(t) ? t : "…")).slice(0, 200);

async function pedir(provedor: Provedor, caminho: string, chave: string, corpo?: unknown, espera = 90_000): Promise<any> {
  const bases = { gemini: "https://generativelanguage.googleapis.com/v1beta", openai: "https://api.openai.com/v1", openrouter: "https://openrouter.ai/api/v1" };
  const resposta = await fetch(bases[provedor] + caminho, {
    method: corpo ? "POST" : "GET",
    headers: {
      "content-type": "application/json",
      ...(provedor === "gemini" ? { "x-goog-api-key": chave } : { authorization: `Bearer ${chave}` }),
    },
    body: corpo ? JSON.stringify(corpo) : undefined,
    redirect: "error",
    signal: AbortSignal.timeout(espera),
  });
  const dados: any = await resposta.json().catch(() => null);
  if (!resposta.ok) {
    // O Gemini às vezes devolve o erro dentro de uma lista, e chave errada como 400.
    const corpoDoErro = Array.isArray(dados) ? dados[0] : dados;
    const mensagem = String(corpoDoErro?.error?.message ?? corpoDoErro?.message ?? "");
    const status = resposta.status === 400 && /api key not valid|API_KEY_INVALID/i.test(mensagem) ? 401 : resposta.status;
    throw new ErroDoProvedor(status, semSegredos(mensagem, chave));
  }
  return dados;
}

/** Confere a chave sem gastar créditos. */
export async function conferirChave(provedor: Provedor, chave: string): Promise<void> {
  await pedir(provedor, provedor === "openrouter" ? "/key" : "/models", chave, undefined, 20_000);
}

type PedidoDeTexto = { modelo: string; instrucoes: string; pedido: string; formato: object };

export async function pedirTexto(provedor: Provedor, chave: string, { modelo, instrucoes, pedido, formato }: PedidoDeTexto): Promise<unknown> {
  let texto: string | undefined;
  if (provedor === "gemini") {
    // Escrever um carrossel não pede muito raciocínio: menos espera e menos consumo.
    const raciocinio = /^gemini-[34]/.test(modelo) ? { generation_config: { thinking_level: "low" } } : {};
    const r = await pedir(provedor, "/interactions", chave, { model: modelo, system_instruction: instrucoes, input: pedido, response_format: { type: "text", mime_type: "application/json", schema: formato }, store: false, ...raciocinio }, 120_000);
    texto = conteudoGemini(r, "text").map((c) => c.text).join("");
  } else if (provedor === "openai") {
    const r = await pedir(provedor, "/responses", chave, { model: modelo, instructions: instrucoes, input: pedido, text: { format: { type: "json_schema", name: "carrossel", strict: true, schema: formato } }, store: false });
    texto = r?.output?.flatMap((o: any) => (o.type === "message" ? o.content : [])).find((c: any) => c.type === "output_text")?.text;
  } else {
    const r = await pedir(provedor, "/chat/completions", chave, { model: modelo, messages: [{ role: "system", content: instrucoes }, { role: "user", content: pedido }], response_format: { type: "json_schema", json_schema: { name: "carrossel", strict: true, schema: formato } } });
    texto = r?.choices?.[0]?.message?.content;
  }
  try {
    // Alguns modelos embrulham o JSON em ```.
    return JSON.parse(String(texto).replace(/^\s*```(json)?|```\s*$/g, ""));
  } catch {
    throw new ErroDoProvedor(502, "A resposta não veio no formato esperado.");
  }
}

const conteudoGemini = (r: any, tipo: string): any[] =>
  r?.steps?.flatMap((s: any) => (s.type === "model_output" ? (s.content ?? []) : [])).filter((c: any) => c.type === tipo) ?? [];

type PedidoDeImagem = { modelo: string; descricao: string; proporcao: "4:5" | "1:1" | "9:16" };

export async function pedirImagem(provedor: Provedor, chave: string, { modelo, descricao, proporcao }: PedidoDeImagem): Promise<string> {
  let dados: string | undefined;
  let tipo: string | undefined;
  if (provedor === "gemini") {
    const r = await pedir(provedor, "/interactions", chave, { model: modelo, input: descricao, response_format: { type: "image", aspect_ratio: proporcao, image_size: "1K" }, store: false }, 180_000);
    const imagem = conteudoGemini(r, "image")[0];
    [dados, tipo] = [imagem?.data, imagem?.mime_type];
  } else if (provedor === "openai") {
    const tamanho = { "4:5": "1024x1280", "1:1": "1024x1024", "9:16": "1024x1824" }[proporcao];
    const r = await pedir(provedor, "/images/generations", chave, { model: modelo, prompt: descricao, size: tamanho, quality: "medium" }, 180_000);
    [dados, tipo] = [r?.data?.[0]?.b64_json, "image/png"];
  } else {
    const r = await pedir(provedor, "/images", chave, { model: modelo, prompt: descricao, aspect_ratio: proporcao }, 180_000);
    [dados, tipo] = [r?.data?.[0]?.b64_json, r?.data?.[0]?.media_type ?? "image/png"];
  }
  // SVG fica de fora: pode carregar script.
  if (!dados || !/^[A-Za-z0-9+/]+={0,2}$/.test(dados) || !/^image\/(png|jpeg|webp)$/.test(tipo ?? "")) {
    throw new ErroDoProvedor(502, "O modelo não devolveu uma imagem.");
  }
  return `data:${tipo};base64,${dados}`;
}
