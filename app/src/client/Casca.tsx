import { CalendarDays, GalleryHorizontal, House, LayoutTemplate, Palette, Plus, Star, UserRound } from "lucide-react";
import { type ReactNode } from "react";
import { NavLink, useLocation } from "react-router";
import { type AuthUser } from "wasp/auth";
import { Link, routes } from "wasp/client/router";

const MENU = [
  { nome: "Início", rota: routes.InicioRoute.to, Icone: House, celular: true },
  { nome: "Modelos", rota: routes.CriarRoute.to, Icone: LayoutTemplate, celular: true },
  { nome: "Carrosséis", rota: routes.CarrosseisRoute.to, Icone: GalleryHorizontal, celular: true },
  { nome: "Calendário", rota: routes.CalendarioRoute.to, Icone: CalendarDays, celular: false, emBreve: true },
  { nome: "Minha marca", rota: routes.MarcaRoute.to, Icone: Palette, celular: true },
];
const RODAPE = [
  { nome: "Plano", rota: routes.PlanoRoute.to, Icone: Star, celular: false },
  { nome: "Conta", rota: routes.ContaRoute.to, Icone: UserRound, celular: true },
];

export const emailDe = (usuario: AuthUser) => Object.values(usuario.identities).find(Boolean)?.id ?? "";

export const ehDoEstudio = (caminho: string) =>
  caminho.startsWith("/editor/") || [...MENU, ...RODAPE].some((i) => i.rota === caminho);

function Item({ nome, rota, Icone, emBreve }: (typeof MENU)[number] | (typeof RODAPE)[number] & { emBreve?: boolean }) {
  const icone = <Icone size={20} strokeWidth={1.75} aria-hidden="true" />;
  return emBreve ? (
    <span className="item" role="link" aria-disabled="true" tabIndex={0} aria-label={`${nome} (em breve)`} data-dica={`${nome} (em breve)`}>{icone}</span>
  ) : (
    <NavLink className="item" to={rota} aria-label={nome} data-dica={nome}>{icone}</NavLink>
  );
}

// Casca de altura fixa: menu e barra do topo parados, só o conteúdo rola.
export function Casca({ usuario, children }: { usuario: AuthUser; children: ReactNode }) {
  const noEditor = useLocation().pathname.startsWith("/editor/");
  return (
    <div className="flex h-dvh overflow-hidden">
      <a href="#conteudo" className="btn btn-primaria sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50">Ir para o conteúdo</a>
      <aside className="hidden py-4 pl-4 md:flex">
        <div className="trilho">
          <nav aria-label="Principal" className="flex flex-col items-center gap-2">
            <img src="/marca-cazatech.png" alt="CazaTech Studio" width={30} className="mb-3" />
            {MENU.map((i) => <Item key={i.rota} {...i} />)}
          </nav>
          <nav aria-label="Conta" className="flex flex-col items-center gap-2">
            {RODAPE.map((i) => <Item key={i.rota} {...i} />)}
          </nav>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col gap-4 px-3 pt-3 md:px-4 md:pt-4">
        <header className="cartao flex flex-none items-center gap-3 !px-4 !py-2.5">
          <img src="/marca-cazatech.png" alt="" width={26} className="md:hidden" />
          <p className="text-titulo flex-1 truncate text-sm font-bold">CazaTech Studio</p>
          <Link to={routes.PlanoRoute.to} className="etiqueta hidden sm:inline-flex">Teste grátis</Link>
          {!noEditor && (
            <Link to={routes.CriarRoute.to} className="btn btn-primaria"><Plus size={16} aria-hidden="true" />Novo<span className="-ml-1 hidden sm:inline">carrossel</span></Link>
          )}
          <Link to={routes.ContaRoute.to} aria-label="Sua conta" className="bg-titulo flex size-9 flex-none items-center justify-center rounded-full text-sm font-bold text-white">
            {emailDe(usuario).charAt(0).toUpperCase()}
          </Link>
        </header>
        <main id="conteudo" tabIndex={-1} className="min-h-0 flex-1 overflow-y-auto pb-24 outline-none md:pb-4">{children}</main>
      </div>
      <nav className="barra-celular border-borda fixed inset-x-3 bottom-3 z-40 grid grid-cols-5 rounded-full border bg-white p-1.5 shadow-lg md:hidden" aria-label="Principal">
        {[...MENU, ...RODAPE].filter((i) => i.celular).map(({ nome, rota, Icone }) => (
          <NavLink key={rota} to={rota}>
            <Icone size={20} strokeWidth={1.75} aria-hidden="true" />
            {nome === "Minha marca" ? "Marca" : nome}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
