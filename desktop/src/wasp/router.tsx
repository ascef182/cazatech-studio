// Imita o `Link` e o `routes` do Wasp sobre o react-router.
import { type ComponentProps } from "react";
import { Link as LinkDoRouter } from "react-router";

type Params = Record<string, string>;
const montar = (to: string, params?: Params) => to.replace(/:(\w+)/g, (_, k: string) => encodeURIComponent(params?.[k] ?? ""));
const rota = <T extends string>(to: T) => ({ to, build: ({ params }: { params?: Params } = {}) => montar(to, params) });

export const routes = {
  LandingPageRoute: rota("/"),
  LoginRoute: rota("/inicio"),
  SignupRoute: rota("/inicio"),
  InicioRoute: rota("/inicio"),
  CriarRoute: rota("/criar"),
  CalendarioRoute: rota("/calendario"),
  CarrosseisRoute: rota("/carrosseis"),
  EditorRoute: rota("/editor/:id"),
  MarcaRoute: rota("/marca"),
  PlanoRoute: rota("/plano"),
  ContaRoute: rota("/conta"),
};

export function Link({ to, params, ...resto }: Omit<ComponentProps<typeof LinkDoRouter>, "to"> & { to: string; params?: Params }) {
  return <LinkDoRouter to={montar(to, params)} {...resto} />;
}
