// Janela para vestir o carrossel com outro estilo, mantendo textos e fotos.
import { comporSlides } from "../studio/compor";
import { adaptarAoFormato, aplicarEstilo, ESTILOS } from "../studio/estilos";
import { type DadosDaMarca, type Formato, type Imagens, type Slide } from "../studio/opcoes";
import { Tela } from "./pecas";
import { Janela } from "./ui";

type Props = { aberta: boolean; aoFechar: () => void; aoAplicar: (slides: Slide[]) => void; slides: Slide[]; marca: DadosDaMarca; formato: Formato; imagens: Imagens };

export function TrocarEstilo({ aberta, aoFechar, aoAplicar, slides, marca, formato, imagens }: Props) {
  const opcoes = ESTILOS.flatMap((e) => (e.paletas.length ? e.paletas : [undefined]).map((paleta) => ({ estilo: e, paleta })));
  const vestir = ({ estilo, paleta }: (typeof opcoes)[number]) => adaptarAoFormato(aplicarEstilo(slides, estilo, paleta), "retrato", formato);

  return (
    <Janela aberta={aberta} aoMudar={(v) => !v && aoFechar()} titulo="Trocar estilo" descricao="Os seus textos e fotos ficam. Se não gostar, use Desfazer.">
      {aberta && (
        <ul className="mt-4 grid grid-cols-3 gap-3">
          {opcoes.map((o) => (
            <li key={o.estilo.nome + (o.paleta?.nome ?? "")}>
              <button type="button" className="border-borda hover:border-controle w-full rounded-lg border-2 p-1 text-left" onClick={() => { comporSlides(vestir(o), formato, marca).then(aoAplicar).finally(aoFechar); }}>
                <Tela slide={vestir(o)[0]} marca={marca} formato={formato} imagens={imagens} indice={0} total={slides.length} largura={240} className="h-auto w-full rounded" />
                <span className="text-titulo mt-1 block text-xs font-medium">{o.estilo.nome}{o.paleta ? `, ${o.paleta.nome.toLowerCase()}` : ""}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Janela>
  );
}
