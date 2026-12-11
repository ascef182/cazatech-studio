// Componentes no padrão shadcn: o código fica no projeto, a acessibilidade vem do Radix.
import { ContextMenu, Dialog, DropdownMenu, Slider, Switch, Tabs, Toast, Tooltip } from "radix-ui";
import { X } from "lucide-react";
import { useSyncExternalStore, type ReactNode } from "react";

export function Abas({ abas, ativa, aoMudar }: { abas: { id: string; nome: string; conteudo: ReactNode }[]; ativa?: string; aoMudar?: (id: string) => void }) {
  return (
    <Tabs.Root defaultValue={abas[0].id} value={ativa} onValueChange={aoMudar}>
      <Tabs.List className="segmentado flex w-full">
        {abas.map((a) => (
          <Tabs.Trigger key={a.id} value={a.id} className="text-texto data-[state=active]:text-titulo data-[state=active]:shadow-suave flex-1 data-[state=active]:bg-elevado data-[state=active]:font-semibold">
            {a.nome}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      {abas.map((a) => (
        <Tabs.Content key={a.id} value={a.id} className="mt-4 space-y-4 outline-none">
          {a.conteudo}
        </Tabs.Content>
      ))}
    </Tabs.Root>
  );
}

export function Deslizante({ rotulo, valor, min = 0, max = 100, aoMudar }: { rotulo: string; valor: number; min?: number; max?: number; aoMudar: (v: number) => void }) {
  return (
    <div>
      <span className="rotulo flex justify-between">
        {rotulo}
        <span className="text-texto font-normal">{Math.round(valor)}</span>
      </span>
      <Slider.Root className="relative flex h-5 touch-none items-center select-none" min={min} max={max} value={[valor]} onValueChange={([v]) => aoMudar(v)}>
        <Slider.Track className="bg-superficie relative h-1.5 grow rounded-full">
          <Slider.Range className="bg-primaria-hover absolute h-full rounded-full" />
        </Slider.Track>
        <Slider.Thumb aria-label={rotulo} className="border-controle block size-4 rounded-full border-2 bg-white" />
      </Slider.Root>
    </div>
  );
}

export function Chave({ rotulo, ligada, aoMudar }: { rotulo: string; ligada: boolean; aoMudar: (v: boolean) => void }) {
  return (
    <label className="text-titulo flex items-center justify-between gap-3 text-sm font-medium">
      {rotulo}
      <Switch.Root checked={ligada} onCheckedChange={aoMudar} className="bg-borda-campo data-[state=checked]:bg-controle h-6 w-10 flex-none rounded-full p-0.5">
        <Switch.Thumb className="block size-5 rounded-full bg-white transition-transform data-[state=checked]:translate-x-4" />
      </Switch.Root>
    </label>
  );
}

export function Janela({ aberta, aoMudar, titulo, descricao, children }: { aberta: boolean; aoMudar: (v: boolean) => void; titulo: string; descricao: string; children: ReactNode }) {
  return (
    <Dialog.Root open={aberta} onOpenChange={aoMudar}>
      <Dialog.Portal>
        <Dialog.Overlay className="bg-black/40 fixed inset-0 z-50" />
        <Dialog.Content className="cartao fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[min(28rem,92vw)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto !p-6">
          <div className="flex items-start justify-between gap-3">
            <Dialog.Title className="text-titulo text-lg font-bold">{titulo}</Dialog.Title>
            <Dialog.Close className="btn btn-texto btn-icone -mt-1 -mr-2" aria-label="Fechar"><X size={16} aria-hidden="true" /></Dialog.Close>
          </div>
          <Dialog.Description className="mt-1 text-sm">{descricao}</Dialog.Description>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export type ItemDeMenu = { nome: string; Icone?: typeof X; aoEscolher: () => void; desligado?: boolean };

// `aoFechar` permite não devolver o foco ao botão quando a escolha abre um campo.
export function Menu({ itens, titulo, lado = "bottom", aoFechar, children }: { itens: ItemDeMenu[]; titulo?: string; lado?: "top" | "bottom"; aoFechar?: (e: Event) => void; children: ReactNode }) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>{children}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content side={lado} align="end" sideOffset={6} onCloseAutoFocus={aoFechar} className="cartao text-texto z-50 min-w-52 !p-1 shadow-xl">
          {titulo && <DropdownMenu.Label className="truncate px-2.5 py-1.5 text-xs">{titulo}</DropdownMenu.Label>}
          {itens.map(({ nome, Icone, aoEscolher, desligado }) => (
            <DropdownMenu.Item key={nome} className="item-menu" disabled={desligado} onSelect={aoEscolher}>
              {Icone && <Icone size={16} strokeWidth={1.75} aria-hidden="true" />}
              {nome}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

/** As mesmas opções no botão direito. */
export function MenuDeContexto({ itens, aoFechar, children }: { itens: ItemDeMenu[]; aoFechar?: (e: Event) => void; children: ReactNode }) {
  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger asChild>{children}</ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Content onCloseAutoFocus={aoFechar} className="cartao text-texto z-50 min-w-52 !p-1 shadow-xl">
          {itens.map(({ nome, Icone, aoEscolher, desligado }) => (
            <ContextMenu.Item key={nome} className="item-menu" disabled={desligado} onSelect={aoEscolher}>
              {Icone && <Icone size={16} strokeWidth={1.75} aria-hidden="true" />}
              {nome}
            </ContextMenu.Item>
          ))}
        </ContextMenu.Content>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  );
}

/** Nome ao lado de um botão que só tem ícone. */
export function Dica({ texto, className = "", children }: { texto: string; className?: string; children: ReactNode }) {
  return (
    <Tooltip.Provider delayDuration={200}>
      <Tooltip.Root>
        <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Content side="right" sideOffset={8} className={`bg-titulo text-cartao z-50 rounded-md px-2 py-1 text-xs ${className}`}>{texto}</Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
}

// Resultado de uma ação, mesmo que a tela que a disparou já tenha sumido.
type Notificacao = { id: number; texto: string };
let notificacoes: Notificacao[] = [];
let proxima = 0;
const ouvintes = new Set<() => void>();
const publicar = (novas: Notificacao[]) => {
  notificacoes = novas;
  ouvintes.forEach((ouvir) => ouvir());
};
const assinar = (ouvir: () => void) => {
  ouvintes.add(ouvir);
  return () => void ouvintes.delete(ouvir);
};
export const notificar = (texto: string) => publicar([...notificacoes, { id: ++proxima, texto }]);

export function Notificacoes() {
  const lista = useSyncExternalStore(assinar, () => notificacoes, () => notificacoes);
  return (
    <Toast.Provider duration={4000} label="Aviso">
      {lista.map((n) => (
        <Toast.Root key={n.id} className="cartao text-titulo flex items-center gap-3 !py-2 !pr-2 text-sm shadow-xl" onOpenChange={(aberta) => !aberta && publicar(notificacoes.filter((x) => x.id !== n.id))}>
          <Toast.Title className="flex-1">{n.texto}</Toast.Title>
          <Toast.Close className="btn btn-texto btn-icone" aria-label="Fechar"><X size={14} aria-hidden="true" /></Toast.Close>
        </Toast.Root>
      ))}
      <Toast.Viewport label="Avisos ({hotkey})" className="fixed right-3 bottom-24 z-50 flex w-[min(22rem,calc(100vw-1.5rem))] flex-col gap-2 md:bottom-4" />
    </Toast.Provider>
  );
}
