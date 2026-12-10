// Usado pelo navegador (tela de configuração) e pelo servidor (validação).
export const PROVEDORES = ["gemini", "openai", "openrouter"] as const;
export type Provedor = (typeof PROVEDORES)[number];

export const SOBRE_O_PROVEDOR: Record<Provedor, { nome: string; link: string; passos: string[]; custo: string; texto: string; imagem: string }> = {
  gemini: {
    nome: "Google Gemini",
    link: "https://aistudio.google.com/apikey",
    passos: ["Entre no Google AI Studio com a sua conta Google.", "Clique em criar chave de API (Create API key).", "Copie a chave e cole no campo abaixo."],
    custo: "Os textos têm faixa gratuita com limite de uso. As imagens exigem faturamento ativado na conta Google.",
    texto: "gemini-4-hydrogen",
    imagem: "gemini-3.1-flash-lite-image",
  },
  openai: {
    nome: "OpenAI",
    link: "https://platform.openai.com/api-keys",
    passos: ["Entre na plataforma de API da OpenAI (é separada da assinatura do ChatGPT).", "Adicione créditos em Billing.", "Crie uma chave em API keys, copie e cole abaixo."],
    custo: "Textos e imagens são cobrados dos seus créditos. Para imagens, a OpenAI pode pedir verificação da organização.",
    texto: "gpt-6-luna",
    imagem: "gpt-image-2.5-flare",
  },
  openrouter: {
    nome: "OpenRouter",
    link: "https://openrouter.ai/keys",
    passos: ["Crie uma conta no OpenRouter.", "Adicione créditos.", "Crie uma chave, defina um limite de gasto para ela, copie e cole abaixo."],
    custo: "Textos e imagens são cobrados dos seus créditos. O limite por chave evita surpresas.",
    texto: "google/gemini-4-hydrogen",
    imagem: "google/gemini-3.1-flash-lite-image",
  },
};

export const PROPORCOES = { retrato: "4:5", quadrado: "1:1", stories: "9:16", linkedin: "4:5" } as const;
