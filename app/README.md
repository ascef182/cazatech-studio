# CazaTech Studio

Baseado no template [Open SaaS](https://github.com/wasp-lang/open-saas) (licença MIT).

## Rodar no computador
```bash
nvm use                      # Node 26.15.0 (.nvmrc)
npm i -g @wasp.sh/wasp-cli@0.26.1
cp .env.server.example .env.server
docker compose up -d --wait  # banco só em 127.0.0.1
wasp db migrate-dev
wasp start                   # se a porta 3000 estiver ocupada: --client-port 3200
```
Em desenvolvimento nenhum e-mail é enviado: o link de confirmação aparece no terminal.

Segurança: [docs/SEGURANCA.md](docs/SEGURANCA.md). Google: [docs/GOOGLE.md](docs/GOOGLE.md).
