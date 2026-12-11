import { Navigate, NavLink, useParams } from "react-router";
import { type AuthUser } from "wasp/auth";
import { logout } from "wasp/client/auth";
import { Link, routes } from "wasp/client/router";
import { VERSAO_ABERTA } from "../../studio/opcoes";
import { Armazenamento } from "../armazenamento";
import { emailDe } from "../Casca";
import { ConfigurarIa } from "../ia";
import { Pagina } from "../pecas";

const SECOES = { perfil: "Perfil", ia: "Inteligência artificial", armazenamento: "Armazenamento", plano: "Plano e uso", seguranca: "Segurança", privacidade: "Privacidade" };
type Secao = keyof typeof SECOES;

const Bloco = ({ titulo, texto, children }: { titulo: string; texto: string; children?: React.ReactNode }) => (
  <section className="cartao flex flex-wrap items-center justify-between gap-3">
    <div className="min-w-0">
      <h2 className="text-base">{titulo}</h2>
      <p className="mt-1 text-sm">{texto}</p>
    </div>
    {children}
  </section>
);

function Conteudo({ secao, user }: { secao: Secao; user: AuthUser }) {
  if (secao === "perfil") return <Bloco titulo="E-mail" texto={emailDe(user)} />;
  if (secao === "ia") return <ConfigurarIa />;
  if (secao === "armazenamento") return <Armazenamento />;
  if (secao === "plano") {
    return VERSAO_ABERTA
      ? <Bloco titulo="Versão aberta" texto="Sem plano, sem cobrança e sem marca d'água." />
      : <Bloco titulo="Teste grátis" texto="Modelos, marca e download liberados, com marca d'água. As assinaturas ainda não abriram." />;
  }
  if (secao === "seguranca") {
    return (
      <>
        <Bloco titulo="Senha" texto="Enviamos um link para o seu e-mail para você criar outra.">
          <Link to={routes.RequestPasswordResetRoute.to} className="btn btn-secundaria">Trocar a senha</Link>
        </Bloco>
        <Bloco titulo="Sessão" texto="Encerra o acesso neste navegador.">
          <button type="button" className="btn btn-secundaria" onClick={() => logout()}>Sair</button>
        </Bloco>
      </>
    );
  }
  return (
    <>
      <Bloco titulo="O que sai do app" texto="Só quando você pede uma criação com IA: o tema, o nome, o ramo e o tom da marca e a descrição das imagens vão para o provedor da sua chave. A remoção de fundo acontece no seu computador." />
      <Bloco titulo="Exportar ou excluir a conta" texto="Ainda não está disponível pelo app." />
    </>
  );
}

export function ConfiguracoesPage({ user }: { user: AuthUser }) {
  const { secao = "" } = useParams();
  if (!Object.hasOwn(SECOES, secao)) return <Navigate to={routes.ConfiguracoesRoute.build({ params: { secao: "perfil" } })} replace />;
  return (
    <Pagina titulo="Configurações">
      <div className="grid items-start gap-4 md:grid-cols-[13rem_minmax(0,42rem)]">
        <nav aria-label="Configurações" className="flex gap-1 overflow-x-auto md:flex-col">
          {Object.entries(SECOES).map(([id, nome]) => (
            <NavLink key={id} to={routes.ConfiguracoesRoute.build({ params: { secao: id } })} className="item-menu !w-auto flex-none md:!w-full">{nome}</NavLink>
          ))}
        </nav>
        <div className="min-w-0 space-y-4">
          <Conteudo secao={secao as Secao} user={user} />
        </div>
      </div>
    </Pagina>
  );
}
