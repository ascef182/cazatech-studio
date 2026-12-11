// Quanto espaço as imagens ocupam e o que pode ser apagado sem quebrar nenhum carrossel.
import { useState } from "react";
import { apagarImagensSemUso, listarImagens, useQuery } from "wasp/client/operations";
import { MAXIMO_DE_BYTES_NA_CONTA } from "../studio/opcoes";
import { useImagens } from "./imagens";

const emMb = (bytes: number) => `${(bytes / 1_000_000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB`;

export function Armazenamento() {
  const { data } = useQuery(listarImagens);
  const [confirmar, setConfirmar] = useState(false);
  const [aviso, setAviso] = useState("");
  const todas = data ?? [];
  const livres = todas.filter((i) => i.podeApagar);
  const usado = todas.reduce((s, i) => s + i.tamanho, 0);
  const emUso = todas.filter((i) => i.usos.length).length;
  const recentes = todas.length - emUso - livres.length;
  const imagens = useImagens(livres.slice(0, 24).map((i) => i.id));

  async function apagar() {
    setConfirmar(false);
    try {
      const quantas = await apagarImagensSemUso({ ids: livres.slice(0, 500).map((i) => i.id) });
      setAviso(quantas === 1 ? "1 imagem apagada." : `${quantas} imagens apagadas.`);
    } catch (x) {
      setAviso(x instanceof Error ? x.message : "Não foi possível apagar.");
    }
  }

  return (
    <section className="cartao max-w-2xl space-y-3" aria-label="Imagens guardadas">
      <h2 className="text-base">Imagens guardadas</h2>
      <p className="text-sm">
        {emMb(usado)} de {emMb(MAXIMO_DE_BYTES_NA_CONTA)} em {todas.length} {todas.length === 1 ? "imagem" : "imagens"}.
      </p>
      {/* A barra nativa do navegador parecia cheia mesmo quase vazia. */}
      <div className="bg-borda h-2 overflow-hidden rounded-full" role="progressbar" aria-label="Espaço usado" aria-valuemin={0} aria-valuemax={MAXIMO_DE_BYTES_NA_CONTA} aria-valuenow={usado}>
        <div className="bg-controle h-full" style={{ width: `${Math.min(100, (usado / MAXIMO_DE_BYTES_NA_CONTA) * 100)}%` }} />
      </div>
      <p className="text-sm">
        {emUso} em uso em carrosséis ou logos, que não podem ser apagadas aqui. {livres.length} sem uso.
        {recentes > 0 && ` ${recentes} recém-enviadas ficam protegidas por 10 minutos.`}
      </p>
      {!!livres.length && (
        <>
          <div className="flex gap-2 overflow-x-auto pb-1" aria-label="Imagens sem uso">
            {livres.slice(0, 24).map((i) => imagens.has(i.id) && <img key={i.id} src={imagens.get(i.id)!.src} alt="" className="bg-superficie size-14 flex-none rounded-lg object-contain" />)}
          </div>
          {confirmar ? (
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-titulo text-sm">Apagar de vez? Não dá para desfazer.</p>
              <button type="button" className="btn btn-texto" onClick={() => setConfirmar(false)}>Manter</button>
              <button type="button" className="btn btn-secundaria text-erro" onClick={apagar}>Apagar {livres.length}</button>
            </div>
          ) : (
            <button type="button" className="btn btn-secundaria" onClick={() => setConfirmar(true)}>Apagar as sem uso</button>
          )}
        </>
      )}
      {aviso && <p className="text-sm" role="status">{aviso}</p>}
    </section>
  );
}
