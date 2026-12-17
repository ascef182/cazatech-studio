// Faz as imagens de um carrossel criado com IA, um slide por vez, gravando cada um.
// Fechar a aba não perde nada: ao voltar, continua do slide que falta.
import { useEffect, useRef, useState } from "react";
import { type Carousel } from "wasp/entities";
import { cancelarGeracao, concluirSlideDaGeracao, planejarGeracao } from "wasp/client/operations";
import { comporSlides } from "../studio/compor";
import { ESTILOS } from "../studio/estilos";
import { pendentes, resumir, type Geracao } from "../studio/ia/geracao";
import { type DadosDaMarca, type Slide } from "../studio/opcoes";
import { fotoDoSlide, ilustrar, motivo, vestir } from "./ia";

type Props = { carrossel: Carousel; marca: DadosDaMarca; slides: () => Slide[]; aplicar: (fn: (s: Slide[]) => Slide[]) => void; recarregar: () => void; comecarJa: boolean };

export function AndamentoDaGeracao({ carrossel, marca, slides, aplicar, recarregar, comecarJa }: Props) {
  const geracao = carrossel.geracao as unknown as Geracao | null;
  const [andamento, setAndamento] = useState("");
  const [aviso, setAviso] = useState("");
  const rodando = useRef(false);
  const parar = useRef(false);

  async function continuar() {
    if (rodando.current || !geracao) return;
    rodando.current = true;
    parar.current = false;
    setAviso("");
    try {
      let itens = pendentes(geracao);
      if (geracao.estado === "roteiro") {
        setAndamento("Montando o desenho…");
        const estilo = ESTILOS.find((e) => e.nome === geracao.briefing.visual) ?? ESTILOS[0];
        const vestidos = vestir(slides(), geracao.roteiro, estilo, marca.name, geracao.briefing.paleta).map((s) => ({ ...s, chave: crypto.randomUUID() }));
        const prontos = await comporSlides(vestidos, "retrato", marca);
        await planejarGeracao({ id: carrossel.id, slides: prontos });
        aplicar(() => prontos);
        itens = geracao.briefing.comFotos ? prontos.map((s) => ({ chave: s.chave!, estado: "pendente", tentativas: 0 })) : [];
        // O estado do React só atualiza no próximo quadro; o laço usa a lista nova direto.
        await ilustrarTodos(itens, prontos);
      } else await ilustrarTodos(itens, slides());
    } catch (x) {
      setAviso(motivo(x));
    }
    recarregar();
    setAndamento("");
    rodando.current = false;
  }

  async function ilustrarTodos(itens: Geracao["itens"], atuais: Slide[]) {
    let seguidas = 0;
    let falhas = 0;
    for (const [n, item] of itens.entries()) {
      if (parar.current) return;
      const slide = slides().find((s) => s.chave === item.chave) ?? atuais.find((s) => s.chave === item.chave);
      if (!slide) continue;
      setAndamento(`Criando a imagem ${n + 1} de ${itens.length}…`);
      let recebida = false;
      try {
        const novo = await ilustrar(slide, async (recorte) => {
          const arquivo = await fotoDoSlide(carrossel.id, item.chave, recorte);
          recebida = true;
          return arquivo;
        });
        aplicar((todos) => todos.map((s) => (s.chave === item.chave ? novo : s)));
        await concluirSlideDaGeracao({ id: carrossel.id, chave: item.chave, slide: novo });
        seguidas = 0;
      } catch (x) {
        falhas++;
        setAviso(motivo(x));
        // Falha do provedor o servidor já anotou; aqui só a que aconteceu depois de a imagem chegar.
        if (recebida) await concluirSlideDaGeracao({ id: carrossel.id, chave: item.chave, erro: motivo(x).slice(0, 300) }).catch(() => {});
        // Duas seguidas costumam ser falta de créditos ou de acesso: não insiste.
        if (++seguidas === 2) break;
      }
    }
    if (!falhas) setAviso("");
  }

  useEffect(() => {
    // Em desenvolvimento o React monta, desmonta e monta de novo: volta a valer.
    parar.current = false;
    if (comecarJa) continuar();
    return () => {
      parar.current = true;
    };
  }, []);

  if (!geracao || geracao.estado === "concluida" || geracao.estado === "cancelada") return null;
  const { total, feitas, falhas } = resumir(geracao);
  return (
    <div className="cartao flex flex-wrap items-center gap-3 !p-3" role="status" aria-label="Geração com IA">
      <p className="text-titulo flex-1 text-sm">
        {andamento || (geracao.estado === "roteiro" ? "O texto está salvo. Falta montar o desenho." : `Geração incompleta: ${feitas} de ${total} imagens prontas${falhas ? `, ${falhas} com falha` : ""}.`)}
        {aviso && <span className="text-erro block text-xs">{aviso}</span>}
      </p>
      {!andamento && <button type="button" className="btn btn-primaria" onClick={continuar}>Continuar</button>}
      {geracao.estado !== "roteiro" && (
        <button type="button" className="btn btn-secundaria" onClick={() => { parar.current = true; cancelarGeracao({ id: carrossel.id }).catch((x) => setAviso(motivo(x))); }}>
          Parar e ficar assim
        </button>
      )}
    </div>
  );
}
