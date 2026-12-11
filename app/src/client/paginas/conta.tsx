// Endereços antigos, que agora levam às configurações, e a página não encontrada.
import { Navigate } from "react-router";
import { Link, routes } from "wasp/client/router";

const para = (secao: string) => <Navigate to={routes.ConfiguracoesRoute.build({ params: { secao } })} replace />;
export const ContaPage = () => para("perfil");
export const PlanoPage = () => para("plano");

export const NotFoundPage = () => (
  <main className="p-8 text-center">
    <h1 className="text-3xl">Página não encontrada</h1>
    <Link to={routes.LandingPageRoute.to} className="btn btn-primaria mt-5">Voltar ao início</Link>
  </main>
);
