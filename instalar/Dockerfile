# Instalação no próprio computador: constrói o app dentro do Docker, sem Node nem Wasp na máquina.
FROM node:24.22.1-bookworm-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*

FROM base AS construir
ENV WASP_TELEMETRY_DISABLE=1 CAZA_LOCAL=1
RUN npm install -g @wasp.sh/wasp-cli@0.26.1
WORKDIR /app
COPY . .
RUN wasp install && wasp build
RUN REACT_APP_API_URL=http://localhost:4601 REACT_APP_CAIXA_LOCAL=http://localhost:4602 npx vite build
RUN npm install && cd .wasp/out/server && npm install && npx prisma generate --schema=../db/schema.prisma && npm run bundle && mkdir -p node_modules
# Só nesta instalação local: a conta nasce com o e-mail confirmado. O `wasp build` não
# oferece essa opção em produção; ajustamos aqui e o build para se o trecho mudar.
RUN cd .wasp/out/server/bundle \
 && test "$(grep -c 'isEmailVerified: false,' server.js)" = 1 \
 && sed -i 's/isEmailVerified: false,/isEmailVerified: true,/' server.js

FROM base AS rodar
ENV NODE_ENV=production
WORKDIR /app
COPY --from=construir /app/node_modules ./node_modules
COPY --from=construir /app/.wasp/out ./.wasp/out
COPY --from=construir /app/package.json ./
COPY --from=construir /app/scripts ./scripts
# O servidor não roda como administrador.
USER node
