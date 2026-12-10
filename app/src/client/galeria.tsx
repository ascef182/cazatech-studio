// Escolha de uma peça 3D, com busca em português.
import { useState } from "react";
import { ACABAMENTOS, ELEMENTOS, urlDoElemento, type Acabamento, type Elemento } from "../studio/elementos";
import { Janela } from "./ui";

const semAcento = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function Galeria({ aberta, aoFechar, aoEscolher }: { aberta: boolean; aoFechar: () => void; aoEscolher: (elemento: Elemento, acabamento: Acabamento) => void }) {
  const [busca, setBusca] = useState("");
  const [acabamento, setAcabamento] = useState<Acabamento>("color");
  const termo = semAcento(busca.trim());
  const achados = (Object.keys(ELEMENTOS) as Elemento[]).filter((e) => semAcento(ELEMENTOS[e].join(" ")).includes(termo));

  return (
    <Janela aberta={aberta} aoMudar={(v) => !v && aoFechar()} titulo="Elementos 3D" descricao="Escolha o acabamento e clique na peça. O acabamento branco pode ganhar a cor da sua marca.">
      <div className="mt-4 space-y-3">
        <input className="campo" type="search" aria-label="Buscar elemento" placeholder="Buscar: dinheiro, ideia, agenda…" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <div className="segmentado flex w-full" role="group" aria-label="Acabamento">
          {(Object.keys(ACABAMENTOS) as Acabamento[]).map((a) => (
            <button key={a} type="button" className="flex-1" aria-pressed={a === acabamento} onClick={() => setAcabamento(a)}>{ACABAMENTOS[a]}</button>
          ))}
        </div>
        {achados.length ? (
          <ul className="grid max-h-[46dvh] grid-cols-4 gap-2 overflow-y-auto">
            {achados.map((e) => (
              <li key={e}>
                <button type="button" title={ELEMENTOS[e][0]} onClick={() => aoEscolher(e, acabamento)} className="border-borda hover:border-controle aspect-square w-full rounded-xl border bg-[#2a2233] p-1">
                  <img src={urlDoElemento(e, acabamento)} alt={ELEMENTOS[e][0]} loading="lazy" className="size-full object-contain" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm">Nada encontrado. Tente outra palavra.</p>
        )}
      </div>
    </Janela>
  );
}
