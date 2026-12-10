import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { login, requestPasswordReset, resetPassword, signup, useAuth, verifyEmail } from "wasp/client/auth";
import { Link, routes } from "wasp/client/router";

// Mude junto com `GOOGLE_ATIVO` em auth.wasp.ts.
const GOOGLE_ATIVO = false;
// Na instalação local as mensagens não saem para a internet: ficam nesta caixa, no próprio computador.
const CAIXA_LOCAL: string | undefined = import.meta.env.REACT_APP_CAIXA_LOCAL;

function Cartao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <main className="flex min-h-dvh items-center justify-center p-5">
      <div className="cartao w-full max-w-sm !p-8">
        <Link to={routes.LandingPageRoute.to} className="flex items-center gap-3">
          <img src="/marca-cazatech.png" alt="" width={34} />
          <span className="text-titulo text-sm font-bold">CazaTech Studio</span>
        </Link>
        <h1 className="mt-6 text-xl">{titulo}</h1>
        {children}
      </div>
    </main>
  );
}

function useEnvio() {
  const [aviso, setAviso] = useState("");
  const [enviando, setEnviando] = useState(false);
  async function enviar(evento: FormEvent<HTMLFormElement>, acao: (dados: Record<string, string>) => Promise<string | void>, erro: string) {
    evento.preventDefault();
    setAviso("");
    setEnviando(true);
    const dados = Object.fromEntries(new FormData(evento.currentTarget)) as Record<string, string>;
    try {
      setAviso((await acao(dados)) || "");
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode;
      setAviso(status === 429 ? "Muitas tentativas. Espere alguns minutos." : erro);
    } finally {
      setEnviando(false);
    }
  }
  return { aviso, enviando, enviar };
}

function Campo({ rotulo, ...resto }: { rotulo: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="mt-4 block">
      <span className="rotulo">{rotulo}</span>
      <input className="campo" required {...resto} />
    </label>
  );
}

function useIrSeLogado() {
  const { data: usuario } = useAuth();
  const navegar = useNavigate();
  useEffect(() => {
    if (usuario) navegar(routes.InicioRoute.to, { replace: true });
  }, [usuario, navegar]);
}

function BotaoGoogle() {
  if (!GOOGLE_ATIVO) return null;
  return (
    <a className="btn btn-secundaria mt-3 w-full" href={`${import.meta.env.REACT_APP_API_URL ?? "http://localhost:3001"}/auth/google/login`}>
      Continuar com Google
    </a>
  );
}

export function LoginPage() {
  useIrSeLogado();
  const { aviso, enviando, enviar } = useEnvio();
  return (
    <Cartao titulo="Entrar">
      <form onSubmit={(e) => enviar(e, async (d) => { await login({ email: d.email, password: d.password }); }, "E-mail ou senha incorretos, ou e-mail ainda não confirmado.")}>
        <Campo rotulo="E-mail" name="email" type="email" autoComplete="email" maxLength={200} />
        <Campo rotulo="Senha" name="password" type="password" autoComplete="current-password" maxLength={200} />
        <p className="text-erro mt-3 text-sm" role="alert">{aviso}</p>
        <button className="btn btn-primaria mt-3 w-full" disabled={enviando}>Entrar</button>
      </form>
      <BotaoGoogle />
      <p className="mt-4 text-center text-sm"><Link to={routes.RequestPasswordResetRoute.to} className="underline">Esqueci a senha</Link></p>
      <p className="mt-2 text-center text-sm">Ainda não tem conta? <Link to={routes.SignupRoute.to} className="text-titulo font-bold underline">Criar conta</Link></p>
    </Cartao>
  );
}

export function SignupPage() {
  useIrSeLogado();
  const { aviso, enviando, enviar } = useEnvio();
  const [feito, setFeito] = useState(false);
  return (
    <Cartao titulo="Criar conta">
      {feito ? (
        <p className="mt-4">Enviamos um e-mail de confirmação. Abra o link para poder entrar.</p>
      ) : (
        <form onSubmit={(e) => enviar(e, async (d) => {
          const acesso = { email: d.email, password: d.password };
          await signup(acesso);
          // Sem confirmação obrigatória, já entra; com ela, o login falha e vem o aviso do e-mail.
          await login(acesso).catch(() => setFeito(true));
        }, "Não foi possível criar a conta. A senha precisa de 8 caracteres e um número.")}>
          <Campo rotulo="E-mail" name="email" type="email" autoComplete="email" maxLength={200} />
          <Campo rotulo="Senha (8 caracteres ou mais, com número)" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={200} />
          <p className="text-erro mt-3 text-sm" role="alert">{aviso}</p>
          <button className="btn btn-primaria mt-3 w-full" disabled={enviando}>Criar conta</button>
        </form>
      )}
      <BotaoGoogle />
      <p className="mt-4 text-center text-sm">Já tem conta? <Link to={routes.LoginRoute.to} className="text-titulo font-bold underline">Entrar</Link></p>
    </Cartao>
  );
}

export function EmailVerificationPage() {
  const [parametros] = useSearchParams();
  const [estado, setEstado] = useState("Confirmando o seu e-mail…");
  const pedido = useRef(false);
  useEffect(() => {
    if (pedido.current) return;
    pedido.current = true;
    verifyEmail({ token: parametros.get("token") ?? "" })
      .then(() => setEstado("E-mail confirmado. Já pode entrar."))
      .catch(() => setEstado("Este link não vale mais. Crie a conta de novo para receber outro."));
  }, [parametros]);
  return (
    <Cartao titulo="Confirmação">
      <p className="mt-4" role="status">{estado}</p>
      <Link to={routes.LoginRoute.to} className="btn btn-primaria mt-5 w-full">Entrar</Link>
    </Cartao>
  );
}

export function RequestPasswordResetPage() {
  const { aviso, enviando, enviar } = useEnvio();
  return (
    <Cartao titulo="Esqueci a senha">
      <form onSubmit={(e) => enviar(e, async (d) => { await requestPasswordReset({ email: d.email }); return "Se houver uma conta com este e-mail, o link chegará em instantes."; }, "Não foi possível enviar agora. Tente em um minuto.")}>
        <Campo rotulo="E-mail" name="email" type="email" autoComplete="email" maxLength={200} />
        <p className="mt-3 text-sm" role="status">{aviso}</p>
        <button className="btn btn-primaria mt-3 w-full" disabled={enviando}>Enviar link</button>
      </form>
      {CAIXA_LOCAL && aviso && <a href={CAIXA_LOCAL} target="_blank" rel="noreferrer" className="btn btn-secundaria mt-3 w-full">Abrir a caixa de mensagens deste computador</a>}
      <p className="mt-4 text-center text-sm"><Link to={routes.LoginRoute.to} className="underline">Voltar</Link></p>
    </Cartao>
  );
}

export function PasswordResetPage() {
  const [parametros] = useSearchParams();
  const { aviso, enviando, enviar } = useEnvio();
  return (
    <Cartao titulo="Nova senha">
      <form onSubmit={(e) => enviar(e, async (d) => { await resetPassword({ token: parametros.get("token") ?? "", password: d.password }); return "Senha trocada. Já pode entrar."; }, "Link vencido ou senha fraca (8 caracteres e um número).")}>
        <Campo rotulo="Nova senha" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={200} />
        <p className="mt-3 text-sm" role="status">{aviso}</p>
        <button className="btn btn-primaria mt-3 w-full" disabled={enviando}>Salvar senha</button>
      </form>
      <p className="mt-4 text-center text-sm"><Link to={routes.LoginRoute.to} className="underline">Entrar</Link></p>
    </Cartao>
  );
}
