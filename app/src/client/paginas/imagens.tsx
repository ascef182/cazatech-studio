// Espaço usado e limpeza. A galeria completa é a etapa 7 de docs/redesign/PROPOSTA.md.
import { Armazenamento } from "../armazenamento";
import { Pagina } from "../pecas";

export const ImagensPage = () => (
  <Pagina titulo="Imagens" resumo="As fotos e logos guardados na sua conta.">
    <Armazenamento />
  </Pagina>
);
