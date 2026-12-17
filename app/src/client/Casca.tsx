import { CalendarDays, ChevronsUpDown, Ellipsis, GalleryHorizontal, House, Image, LayoutTemplate, LogOut, Palette, Plus, Settings, Star } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { NavLink, useLocation, useNavigate } from "react-router";
import { type AuthUser } from "wasp/auth";
import { logout } from "wasp/client/auth";
import { routes } from "wasp/client/router";

import { VERSAO_ABERTA } from "../studio/opcoes";
import { Dica, Menu, type ItemDeMenu } from "./ui";

const TRABALHO = [
  { nome: "Início", rota: routes.InicioRoute.to, Icone: House },
  { nome: "Carrosséis", rota: routes.CarrosseisRoute.to, Icone: GalleryHorizontal },
  { nome: "Calendário", rota: routes.CalendarioRoute.to, Icone: CalendarDays },
  { nome: "Modelos", rota: routes.ModelosRoute.to, Icone: LayoutTemplate },
];
const RECURSOS = [
  { nome: "Marcas", rota: routes.MarcasRoute.to, Icone: Palette },
  { nome: "Imagens", rota: routes.ImagensRoute.to, Icone: Image },
];
// Rotas do estúdio fora do menu, mais os começos de rota que levam parâmetro.
const FORA_DO_MENU: string[] = [routes.CriarRoute.to, routes.ContaRoute.to, routes.PlanoRoute.to, routes.MarcaRoute.to];
const COM_PARAMETRO = ["/editor/", "/criar/", "/marcas/", "/configuracoes/"];
type Destino = { nome: string; rota: string; Icone: typeof Plus };

export const emailDe = (usuario: AuthUser) => Object.values(usuario.identities).find(Boolean)?.id ?? "";

export const ehDoEstudio = (caminho: string) =>
  COM_PARAMETRO.some((c) => caminho.startsWith(c)) || FORA_DO_MENU.includes(caminho) || [...TRABALHO, ...RECURSOS].some((i) => i.rota === caminho);

// Entre 768 e 1199 px o menu vira só ícones, e o nome aparece numa dica.
const SO_NA_LARGA = "max-[1199px]:sr-only";

function Item({ nome, rota, Icone }: Destino) {
  return (
    <Dica texto={nome} className="min-[1200px]:hidden">
      <NavLink className="item-menu max-[1199px]:justify-center" to={rota}>
        <Icone size={18} strokeWidth={1.75} aria-hidden="true" />
        <span className={SO_NA_LARGA}>{nome}</span>
      </NavLink>
    </Dica>
  );
}

const Grupo = ({ nome, itens }: { nome: string; itens: Destino[] }) => (
  <nav aria-label={nome} className="space-y-0.5">
    <p className={`mb-1 px-2.5 text-[11px] font-semibold tracking-wider uppercase ${SO_NA_LARGA}`}>{nome}</p>
    {itens.map((i) => <Item key={i.rota} {...i} />)}
  </nav>
);

// Casca de altura fixa: menu parado, só o conteúdo rola. O editor e os passos de criação usam a tela inteira.
export function Casca({ usuario, children }: { usuario: AuthUser; children: ReactNode }) {
  const { pathname } = useLocation();
  const navegar = useNavigate();
  const noEditor = pathname.startsWith("/editor/");
  // Roteiro e direção visual são passos de um fluxo: sem menu para distrair.
  const semMenu = noEditor || pathname.startsWith("/criar/");
  const email = emailDe(usuario);
  const conta: ItemDeMenu[] = [
    { nome: "Configurações", Icone: Settings, aoEscolher: () => navegar(routes.ConfiguracoesRoute.build({ params: { secao: "perfil" } })) },
    ...(VERSAO_ABERTA ? [] : [{ nome: "Plano", Icone: Star, aoEscolher: () => navegar(routes.ConfiguracoesRoute.build({ params: { secao: "plano" } })) }]),
    { nome: "Sair", Icone: LogOut, aoEscolher: () => void logout() },
  ];

  // Atalho "C": criar de qualquer tela, menos no editor e enquanto se digita.
  useEffect(() => {
    if (noEditor) return;
    const atalho = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "c" || e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.target as HTMLElement).closest("input, textarea, select, [contenteditable], [role=dialog], [role=menu]")) return;
      navegar(routes.CriarRoute.to);
    };
    addEventListener("keydown", atalho);
    return () => removeEventListener("keydown", atalho);
  }, [noEditor, navegar]);

  return (
    <div className="flex h-dvh overflow-hidden">
      <a href="#conteudo" className="btn btn-primaria sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50">Ir para o conteúdo</a>
      {!semMenu && (
        <aside className="bg-cartao border-borda hidden w-16 flex-none flex-col gap-5 overflow-y-auto border-r p-3 md:flex min-[1200px]:w-58">
          <NavLink to={routes.InicioRoute.to} className="flex items-center gap-2.5 px-1 py-1 max-[1199px]:justify-center" aria-label="CazaTech Studio, início">
            <img src="/marca-cazatech.png" alt="" width={28} />
            <span className={`text-titulo text-sm font-semibold ${SO_NA_LARGA}`}>CazaTech Studio</span>
          </NavLink>
          <Dica texto="Criar carrossel (C)" className="min-[1200px]:hidden">
            <NavLink to={routes.CriarRoute.to} className="btn btn-primaria max-[1199px]:!px-0">
              <Plus size={18} aria-hidden="true" />
              <span className={SO_NA_LARGA}>Criar carrossel</span>
            </NavLink>
          </Dica>
          <Grupo nome="Trabalho" itens={TRABALHO} />
          <Grupo nome="Recursos" itens={RECURSOS} />
          <div className="border-borda mt-auto border-t pt-3">
            <Menu itens={conta} titulo={email} lado="top">
              <button type="button" className="item-menu max-[1199px]:justify-center" aria-label="Sua conta">
                <span className="bg-selecao-fundo text-selecao-texto flex size-7 flex-none items-center justify-center rounded-full text-xs font-semibold">{email.charAt(0).toUpperCase()}</span>
                <span className={`min-w-0 flex-1 truncate ${SO_NA_LARGA}`}>{email}</span>
                <ChevronsUpDown size={14} aria-hidden="true" className="flex-none max-[1199px]:hidden" />
              </button>
            </Menu>
          </div>
        </aside>
      )}
      <main id="conteudo" tabIndex={-1} className={`min-h-0 min-w-0 flex-1 overflow-y-auto outline-none ${noEditor ? "" : semMenu ? "px-4 py-4 md:px-6 md:py-5" : "px-4 pt-4 pb-24 md:px-6 md:pt-5 md:pb-6"}`}>{children}</main>
      {!semMenu && (
        <nav className="barra-celular border-borda bg-cartao fixed inset-x-3 bottom-3 z-40 grid grid-cols-5 rounded-2xl border p-1.5 shadow-lg md:hidden" aria-label="Principal">
          {[TRABALHO[0], TRABALHO[1], { nome: "Criar", rota: routes.CriarRoute.to, Icone: Plus }, TRABALHO[2]].map(({ nome, rota, Icone }) => (
            <NavLink key={rota} to={rota} className={nome === "Criar" ? "text-selecao-texto" : ""}>
              <Icone size={20} strokeWidth={nome === "Criar" ? 2.5 : 1.75} aria-hidden="true" />
              {nome}
            </NavLink>
          ))}
          <Menu lado="top" itens={[...[TRABALHO[3], ...RECURSOS].map((i) => ({ nome: i.nome, Icone: i.Icone, aoEscolher: () => navegar(i.rota) })), ...conta]}>
            <button type="button">
              <Ellipsis size={20} aria-hidden="true" />
              Mais
            </button>
          </Menu>
        </nav>
      )}
    </div>
  );
}
