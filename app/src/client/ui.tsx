// Componentes no padrão shadcn: o código fica no projeto, a acessibilidade vem do Radix.
import { Dialog, Slider, Switch, Tabs } from "radix-ui";
import { X } from "lucide-react";
import { type ReactNode } from "react";

export function Abas({ abas, ativa, aoMudar }: { abas: { id: string; nome: string; conteudo: ReactNode }[]; ativa?: string; aoMudar?: (id: string) => void }) {
  return (
    <Tabs.Root defaultValue={abas[0].id} value={ativa} onValueChange={aoMudar}>
      <Tabs.List className="segmentado flex w-full">
        {abas.map((a) => (
          <Tabs.Trigger key={a.id} value={a.id} className="text-texto data-[state=active]:text-titulo data-[state=active]:shadow-suave flex-1 data-[state=active]:bg-white data-[state=active]:font-bold">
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
        <Dialog.Overlay className="bg-titulo/30 fixed inset-0 z-50" />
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
