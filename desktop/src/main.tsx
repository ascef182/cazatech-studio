import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createHashRouter, Navigate, RouterProvider } from "react-router";

import { App } from "../../app/src/client/App";
import { CalendarioPage } from "../../app/src/client/paginas/calendario";
import { CarrosseisPage } from "../../app/src/client/paginas/carrosseis";
import { NotFoundPage, PlanoPage } from "../../app/src/client/paginas/conta";
import { EditorPage } from "../../app/src/client/paginas/editor";
import { InicioPage } from "../../app/src/client/paginas/inicio";
import { MarcaPage } from "../../app/src/client/paginas/marca";
import { CriarPage } from "../../app/src/client/paginas/modelos";
import { definirSalvarArquivo } from "../../app/src/studio/exportar";
import { salvarNoComputador } from "./arquivos";
import "./estilo.css";
import { SobrePage } from "./Sobre";
import { clienteDeConsultas } from "./wasp/operations";

definirSalvarArquivo(salvarNoComputador);

// Rotas com # funcionam igual no navegador e dentro do app de desktop.
const roteador = createHashRouter([
  {
    element: <App />,
    children: [
      { path: "/", element: <Navigate to="/inicio" replace /> },
      { path: "/inicio", element: <InicioPage /> },
      { path: "/criar", element: <CriarPage /> },
      { path: "/calendario", element: <CalendarioPage /> },
      { path: "/carrosseis", element: <CarrosseisPage /> },
      { path: "/editor/:id", element: <EditorPage /> },
      { path: "/marca", element: <MarcaPage /> },
      { path: "/plano", element: <PlanoPage /> },
      { path: "/conta", element: <SobrePage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);

createRoot(document.getElementById("raiz")!).render(
  <StrictMode>
    <QueryClientProvider client={clienteDeConsultas}>
      <RouterProvider router={roteador} />
    </QueryClientProvider>
  </StrictMode>,
);
