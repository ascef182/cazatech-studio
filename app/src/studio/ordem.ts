// Quem fica na frente de quem. A pilha de um slide é: camadas atrás, texto do modelo, camadas na frente.
import { type Camada } from "./opcoes";

export type Ordem = "frente" | "avancar" | "recuar" | "fundo";
export type Caixa = { x: number; y: number; w: number; h: number };

export const emOrdem = (camadas: Camada[]) => [...camadas.filter((c) => c.atras), ...camadas.filter((c) => !c.atras)];

export function reordenar(camadas: Camada[], id: string, ordem: Ordem): Camada[] {
  // O `null` marca onde o texto do modelo está na pilha: passar por ele troca `atras`.
  const fila: (Camada | null)[] = [...camadas.filter((c) => c.atras), null, ...camadas.filter((c) => !c.atras)];
  const i = fila.findIndex((c) => c?.id === id);
  if (i < 0) return camadas;
  const [camada] = fila.splice(i, 1);
  const destino = { frente: fila.length, avancar: Math.min(fila.length, i + 1), recuar: Math.max(0, i - 1), fundo: 0 }[ordem];
  fila.splice(destino, 0, camada);
  const texto = fila.indexOf(null);
  return fila.flatMap((c, n) => (c ? [{ ...c, atras: n < texto }] : []));
}

// Leva um texto para a frente (ou para trás) só dos objetos que encostam nele.
export function ordenarTexto(camadas: Camada[], caixa: Caixa, naFrente: boolean): Camada[] {
  const encosta = (c: Camada) => c.x < caixa.x + caixa.w && c.x + c.w > caixa.x && c.y < caixa.y + caixa.h && c.y + c.h > caixa.y;
  return camadas.map((c) => (encosta(c) ? { ...c, atras: naFrente } : c));
}
