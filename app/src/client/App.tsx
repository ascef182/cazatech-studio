import { Outlet, useLocation } from "react-router";
import { useAuth } from "wasp/client/auth";
import "./Main.css";
import { Casca, ehDoEstudio } from "./Casca";
import { Notificacoes } from "./ui";

export function App() {
  const { pathname } = useLocation();
  const { data: usuario } = useAuth();
  return usuario && ehDoEstudio(pathname) ? (
    <>
      <Casca usuario={usuario}>
        <Outlet />
      </Casca>
      <Notificacoes />
    </>
  ) : (
    <Outlet />
  );
}
