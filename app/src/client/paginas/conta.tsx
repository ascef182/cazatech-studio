import { type AuthUser } from "wasp/auth";
import { logout } from "wasp/client/auth";
import { Link, routes } from "wasp/client/router";
import { VERSAO_ABERTA } from "../../studio/opcoes";
import { emailDe } from "../Casca";
import { Armazenamento } from "../armazenamento";
import { ConfigurarIa } from "../ia";
import { Pagina, Vazio } from "../pecas";

export function ContaPage({ user }: { user: AuthUser }) {
  return (
    <Pagina titulo="Conta">
      <div className="cartao max-w-2xl divide-y divide-borda !py-1">
        <div className="flex flex-wrap items-center justify-between gap-3 py-4">
          <div><p className="rotulo !mb-0">E-mail</p><p className="text-sm">{emailDe(user)}</p></div>
        </div>
        {!VERSAO_ABERTA && (
          <div className="flex flex-wrap items-center justify-between gap-3 py-4">
            <div><p className="rotulo !mb-0">Plano</p><p className="text-sm">Teste grátis, com marca d'água.</p></div>
            <Link to={routes.PlanoRoute.to} className="btn btn-secundaria">Ver plano</Link>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 py-4">
          <div><p className="rotulo !mb-0">Sessão</p><p className="text-sm">Encerra o acesso neste navegador.</p></div>
          <button type="button" className="btn btn-secundaria" onClick={() => logout()}>Sair</button>
        </div>
      </div>
      <ConfigurarIa />
      <Armazenamento />
    </Pagina>
  );
}

export const PlanoPage = () => (
  <Pagina titulo="Plano">
    <Vazio titulo="Você está no teste grátis" texto="Modelos, marca e download liberados, com marca d'água. As assinaturas ainda não abriram." />
  </Pagina>
);

export const NotFoundPage = () => (
  <main className="p-8 text-center">
    <h1 className="text-3xl">Página não encontrada</h1>
    <Link to={routes.LandingPageRoute.to} className="btn btn-primaria mt-5">Voltar ao início</Link>
  </main>
);
