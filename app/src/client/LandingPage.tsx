import { Link, routes } from "wasp/client/router";
import { NICHOS, slidesDoModelo } from "../studio/modelos";
import { Tela } from "./pecas";

const AMOSTRAS = [
  { modelo: NICHOS[1].modelos[0], marca: { name: "Doce da Vila", handle: "@docedavila", color: "#C2410C", theme: "claro", font: "moderna", logoId: null } },
  { modelo: NICHOS[0].modelos[0], marca: { name: "Clínica Aurora", handle: "@clinicaaurora", color: "#0F766E", theme: "claro", font: "moderna", logoId: null } },
  { modelo: NICHOS[3].modelos[0], marca: { name: "Prado Contábil", handle: "@pradocontabil", color: "#1D4ED8", theme: "escuro", font: "moderna", logoId: null } },
];

export function LandingPage() {
  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex max-w-5xl items-center gap-3 px-5 py-4">
        <img src="/marca-cazatech.png" alt="" width={30} />
        <b className="text-titulo flex-1 text-sm whitespace-nowrap sm:text-base">CazaTech<span className="max-sm:hidden"> Studio</span></b>
        <Link to={routes.LoginRoute.to} className="btn btn-texto">Entrar</Link>
        <Link to={routes.SignupRoute.to} className="btn btn-primaria">Criar conta</Link>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-14 text-center">
        <h1 className="mx-auto max-w-2xl text-4xl text-balance md:text-5xl">Carrosséis com a cara da sua marca</h1>
        <p className="mx-auto mt-4 max-w-xl text-lg">Escolha um modelo do seu ramo, troque os textos e baixe pronto para postar.</p>
        <Link to={routes.SignupRoute.to} className="btn btn-primaria mt-6">Começar grátis</Link>
        <div className="mt-12 flex items-center justify-center gap-4">
          {AMOSTRAS.map(({ modelo, marca }, i) => (
            <Tela key={marca.name} slide={slidesDoModelo(modelo)[0]} marca={marca} formato="retrato" indice={0} total={modelo.slides.length} largura={600}
              className={`border-borda w-1/3 max-w-72 rounded-2xl border shadow-lg ${i === 1 ? "" : "mt-12"}`} />
          ))}
        </div>
      </main>
    </div>
  );
}
