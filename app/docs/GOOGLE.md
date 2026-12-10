# Ligar o login com Google

1. No Google Cloud Console: APIs e serviços → Tela de consentimento OAuth (externo; só os escopos `email` e `profile`).
2. Credenciais → Criar credenciais → ID do cliente OAuth → Aplicativo da Web.
3. URI de redirecionamento autorizado, exatamente: `http://localhost:3001/auth/google/callback` (em produção, o endereço HTTPS da API).
4. Copie as chaves para `app/.env.server` (nunca para o git):
   `GOOGLE_CLIENT_ID=...` e `GOOGLE_CLIENT_SECRET=...`
5. Mude `GOOGLE_ATIVO` para `true` em `src/auth/auth.wasp.ts` e em `src/auth/paginas.tsx`.
6. Rode `wasp db migrate-dev`, `wasp start` e os testes de `docs/SEGURANCA.md` em aberto.
