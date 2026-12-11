// A conta pode ter várias marcas. A "ativa" é a que vale para o que for criado agora;
// cada carrossel continua com a sua.
import { useSyncExternalStore } from "react";
import { type Brand } from "wasp/entities";
import { listarMarcas, useQuery } from "wasp/client/operations";
import { MARCA_DE_EXEMPLO } from "./pecas";

const GUARDADA = "marcaAtiva";
const ouvintes = new Set<() => void>();
const assinar = (ouvir: () => void) => {
  ouvintes.add(ouvir);
  return () => void ouvintes.delete(ouvir);
};
const ler = () => {
  try {
    return localStorage.getItem(GUARDADA);
  } catch {
    return null;
  }
};

export function escolherMarca(id: string) {
  try {
    localStorage.setItem(GUARDADA, id);
  } catch {
    // Sem armazenamento no navegador, vale a primeira marca.
  }
  ouvintes.forEach((ouvir) => ouvir());
}

export function useMarcas() {
  const consulta = useQuery(listarMarcas);
  const escolhida = useSyncExternalStore(assinar, ler, () => null);
  const marcas: Brand[] = consulta.data ?? [];
  const ativa = marcas.find((m) => m.id === escolhida) ?? marcas[0] ?? null;
  const marcaDe = (brandId: string) => marcas.find((m) => m.id === brandId) ?? ativa ?? MARCA_DE_EXEMPLO;
  return { marcas, ativa, marcaDe, isLoading: consulta.isLoading, error: consulta.error };
}
