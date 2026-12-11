// Caixa de pedido em vidro, adaptada do componente "Prompt Composer".
// Só tem o que o app faz de verdade: sem construção simulada, sem anexos e sem modelos fictícios.
// Enter envia; Shift + Enter pula linha.
import { ArrowUp, Check, ChevronDown, LoaderCircle, type LucideIcon } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { useEffect, useState, type FormEvent, type PointerEvent, type Ref } from "react";

export type Opcao = { valor: string; nome: string; Icone?: LucideIcon };

type Props = {
  valor: string;
  aoMudar: (valor: string) => void;
  aoEnviar: () => void;
  /** Exemplos que se digitam sozinhos enquanto o campo está vazio e sem foco. */
  exemplos: string[];
  /** Nome do campo para leitores de tela. */
  rotulo: string;
  rotuloDoEnvio: string;
  maximo?: number;
  /** Em andamento: o texto aparece no lugar dos controles. */
  andamento?: string;
  /** Botões de escolha única, à esquerda. */
  escolhas?: { rotulo: string; opcoes: Opcao[]; valor: string; aoMudar: (valor: string) => void };
  /** Menu de escolha, à direita. */
  menu?: { rotulo: string; Icone: LucideIcon; opcoes: Opcao[]; valor: string; aoMudar: (valor: string) => void };
  /** Liga e desliga uma opção, ao lado das escolhas. */
  chave?: { rotulo: string; Icone: LucideIcon; ligada: boolean; aoMudar: (ligada: boolean) => void };
  ref?: Ref<HTMLTextAreaElement>;
};

function useExemplos(exemplos: string[]) {
  const [digitado, setDigitado] = useState("");
  const chave = exemplos.join("|");
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setDigitado(exemplos[0] ?? "");
    let i = 0;
    let n = 0;
    let apagando = false;
    let espera = 0;
    const passo = () => {
      const frase = exemplos[i % exemplos.length];
      n = apagando ? Math.max(0, n - 3) : n + 1;
      setDigitado(frase.slice(0, n));
      let depois = apagando ? 14 : 30 + Math.random() * 40;
      if (!apagando && n >= frase.length) {
        apagando = true;
        depois = 2200;
      } else if (apagando && n === 0) {
        apagando = false;
        i++;
        depois = 380;
      }
      espera = window.setTimeout(passo, depois);
    };
    espera = window.setTimeout(passo, 600);
    return () => clearTimeout(espera);
  }, [chave]);
  return digitado;
}

// O brilho do vidro acompanha o ponteiro.
function brilho(e: PointerEvent<HTMLFormElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
}

export function PromptComposer({ valor, aoMudar, aoEnviar, exemplos, rotulo, rotuloDoEnvio, maximo, andamento, escolhas, menu, chave, ref }: Props) {
  const [comFoco, setComFoco] = useState(false);
  const [sacode, setSacode] = useState(false);
  const digitado = useExemplos(exemplos);
  const vazio = !valor.trim();

  function enviar(e: FormEvent) {
    e.preventDefault();
    if (andamento) return;
    if (!vazio) return aoEnviar();
    setSacode(true);
    setTimeout(() => setSacode(false), 450);
    (e.currentTarget as HTMLElement).closest("form")?.querySelector("textarea")?.focus();
  }

  return (
    <form onSubmit={enviar} onPointerMove={brilho} className={`vidro ${sacode ? "vidro-sacode" : ""}`} aria-label={rotulo}>
      <div className="relative">
        <textarea
          ref={ref}
          name="tema"
          rows={2}
          maxLength={maximo}
          aria-label={rotulo}
          value={valor}
          onChange={(e) => aoMudar(e.target.value)}
          onFocus={() => setComFoco(true)}
          onBlur={() => setComFoco(false)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) enviar(e);
          }}
          className="text-titulo field-sizing-content block max-h-40 min-h-13 w-full resize-none border-0 bg-transparent p-0 text-base outline-none"
        />
        {!valor && (
          <span className="text-texto pointer-events-none absolute inset-x-0 top-0 line-clamp-2 text-base" aria-hidden="true">
            {comFoco ? "Sobre o que é o carrossel?" : digitado}
            {!comFoco && <i className="vidro-cursor" />}
          </span>
        )}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {andamento ? (
          <p className="text-titulo flex flex-1 items-center gap-2 text-sm font-medium" role="status">
            <LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
            {andamento}
          </p>
        ) : (
          <>
            {escolhas && (
              <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={escolhas.rotulo}>
                {escolhas.opcoes.map(({ valor: v, nome, Icone }) => (
                  <button key={v} type="button" role="radio" aria-checked={escolhas.valor === v} className="vidro-botao" onClick={() => escolhas.aoMudar(v)}>
                    {Icone && <Icone size={14} aria-hidden="true" />}
                    {nome}
                  </button>
                ))}
              </div>
            )}
            {chave && (
              <button type="button" role="switch" aria-checked={chave.ligada} className="vidro-botao" onClick={() => chave.aoMudar(!chave.ligada)}>
                <chave.Icone size={14} aria-hidden="true" />
                {chave.rotulo}
                {chave.ligada && <Check size={14} aria-hidden="true" />}
              </button>
            )}
          </>
        )}
        <div className="ml-auto flex items-center gap-1.5">
          {menu && !andamento && (
            <DropdownMenu.Root>
              <DropdownMenu.Trigger className="vidro-botao" aria-label={`${menu.rotulo}: ${menu.opcoes.find((o) => o.valor === menu.valor)?.nome}`}>
                <menu.Icone size={14} aria-hidden="true" />
                <span className="max-w-36 truncate">{menu.opcoes.find((o) => o.valor === menu.valor)?.nome}</span>
                <ChevronDown size={14} aria-hidden="true" />
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content data-tema="escuro" align="end" sideOffset={8} className="cartao text-texto z-50 max-h-72 min-w-52 overflow-y-auto !p-1 shadow-xl">
                  <DropdownMenu.RadioGroup value={menu.valor} onValueChange={menu.aoMudar}>
                    {menu.opcoes.map((o) => (
                      <DropdownMenu.RadioItem key={o.valor} value={o.valor} className="item-menu data-[state=checked]:text-selecao-texto justify-between">
                        {o.nome}
                        <DropdownMenu.ItemIndicator><Check size={14} aria-hidden="true" /></DropdownMenu.ItemIndicator>
                      </DropdownMenu.RadioItem>
                    ))}
                  </DropdownMenu.RadioGroup>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          )}
          <button type="submit" className="vidro-envio" data-pronto={!vazio && !andamento} disabled={!!andamento} aria-label={rotuloDoEnvio} title={rotuloDoEnvio}>
            <ArrowUp size={18} strokeWidth={2.5} aria-hidden="true" />
          </button>
        </div>
      </div>
    </form>
  );
}
