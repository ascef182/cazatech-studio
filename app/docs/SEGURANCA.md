# Segurança

Ninguém garante zero vulnerabilidade. Este arquivo registra o que está protegido, como foi testado e o que ainda está aberto.

## Como testar
1. `docker compose up -d --wait`
2. `wasp start --client-port 3200 --server-port 3001 > /caminho/wasp.log 2>&1`
3. `LOG_SERVIDOR=/caminho/wasp.log npm run test:seguranca`

## Coberto por `tests/seguranca.mjs` (10/12/2026: todos passaram)
- Confirmação de e-mail obrigatória; todas as operações exigem sessão.
- Um usuário não lê, muda, apaga nem usa a marca de outro (o teste foi validado plantando a falha de propósito).
- `userId` e `id` enviados pelo navegador são recusados.
- SQL Injection, campos grandes, tipos errados e corpo acima de 100 KB.
- CORS só para o endereço do app; formulário de outro site e cookie não autenticam.
- Cabeçalhos do `helmet`; mesma resposta para e-mail existente ou não; logout invalida a sessão.
- Limite de 10 tentativas por e-mail e 50 por IP a cada 15 minutos nas rotas de acesso.

- Fundo e posição do texto só aceitam nomes de uma lista (nada de endereço de imagem ou CSS vindo do navegador).

- Envio de imagem: só PNG, JPEG ou WebP, conferidos pelos primeiros bytes; SVG, HTML disfarçado e arquivos grandes são recusados.
- Imagem é privada: outro usuário não lista, não apaga e não usa como logo. Não existe endereço público de imagem.
- Só a rota de envio aceita corpo maior (1,3 MB), com limite de 120 envios a cada 15 minutos por IP e 150 MB de imagens por conta.

- Calendário: outro usuário não move post nem gera posts na marca alheia; no máximo 31 por vez.
- Camadas do editor: só os tipos, cores, fontes e tamanhos previstos; endereços externos são recusados. Criar, salvar e gerar mês aceitam até 300 KB.

## Conferido no navegador
- Texto malicioso aparece como texto. Os slides são desenhados em `canvas`, sem HTML; PNG, ZIP e PDF são gerados no próprio navegador.
- Com os cabeçalhos de produção (`scripts/cabecalhos.mjs`), script injetado e envio de dados para outro domínio são bloqueados.

- Site de produção com os cabeçalhos ligados: fontes, envio de logo e download funcionam sem nenhum bloqueio no console.

## Remoção de fundo

- Roda num worker no navegador; a foto não é enviada a serviços externos. O modelo e o WebAssembly são servidos pelo próprio site.
- A política ganhou `'wasm-unsafe-eval'` em `script-src` (libera WebAssembly, não libera `eval` de JavaScript) e `worker-src 'self'`.
- Fotos de exemplo são aceitas só por nome de uma lista fechada; o servidor recusa endereços.

## Geração com IA, marcas e imagens (11/12/2026)

- Rascunho, andamento e imagens de uma geração pertencem à conta; outra conta recebe 404 em todas as operações, inclusive ao reusar o número de um pedido.
- A imagem recebida do provedor é guardada antes de responder (até 12 MB, fora da biblioteca) e apagada quando o slide fica pronto. Repetir um pedido não gera nova cobrança.
- Criar e gerar imagens entram no limite de 60 pedidos de IA a cada 15 minutos.
- Foto usada em algum carrossel não é apagada; a limpeza em lote é decidida pelo servidor e poupa envios dos últimos 10 minutos.
- Até 50 marcas por conta; trocar a marca de um carrossel confere o dono das duas.

## Regras para código novo
- Toda operação começa com `exigirUsuario` e filtra por `userId` (`src/studio/dono.ts`).
- Todo argumento passa por um esquema `strictObject` (`src/studio/esquemas.ts`).
- Sem `queryRawUnsafe`/`executeRawUnsafe` e sem `dangerouslySetInnerHTML`.
- Nenhum segredo em variável `REACT_APP_`.

## Em aberto
- **Imagens no banco de dados:** serve para validar; com muitos clientes, mover para armazenamento de arquivos.
- **OAuth Google:** desligado até existir a credencial. Falta testar retorno adulterado e o caso de a pessoa já ter conta por e-mail com o mesmo endereço (hoje o e-mail é único e o segundo cadastro deve falhar).
- **Sessão em `localStorage`** (padrão do Wasp): a defesa é não ter XSS, mais o CSP. `style-src` ainda permite estilo embutido.
- **Limite de tentativas na memória:** com mais de uma instância, cada uma conta separado. Antes de publicar: fixar uma instância ou guardar os contadores no banco, e conferir o IP real atrás do proxy (`trust proxy`).
- **Limite por e-mail:** alguém pode bloquear por 15 minutos o acesso de um e-mail conhecido.
- **Senha:** o Wasp exige só 8 caracteres e um número.
- **`npm audit`:** 4 alertas (1 moderado, 3 altos) no `nodemon` e dependências dele, usados só em desenvolvimento. `npm audit --omit=dev`: 0.
- **Produção ainda não existe:** HTTPS, segredos, cópia de segurança, exclusão de conta e LGPD são da Sprint 6.

## IA com chave própria
- A chave é cifrada com AES-256-GCM antes de ir para o banco; o segredo (`SEGREDO_DAS_CHAVES`) fica só no ambiente do servidor, e o dono entra na cifra, então o valor não abre em outra conta.
- Nenhuma operação devolve a chave: o navegador recebe o provedor e os 4 últimos caracteres. Os registros guardam só o provedor e o número da resposta.
- Os endereços dos provedores são fixos, sem seguir redirecionamento; chave e nome de modelo só aceitam letras, números e poucos sinais.
- Mensagens de erro do provedor passam por um filtro que apaga trechos com cara de chave.
- A resposta é tratada como dado de fora: texto é cortado no limite de cada campo e desenhado no canvas (nunca vira HTML); imagem só PNG, JPEG ou WebP.
- Há limite de 60 gerações a cada 15 minutos por IP.
- Vão para o provedor: o tema, o nome, o ramo e o tom da marca, e as descrições de foto. Fotos e carrosséis já feitos não vão.
- Quem tem acesso ao servidor (ou, na instalação local, ao computador e ao `.env`) consegue decifrar as chaves.

## Instalação no próprio computador (`instalar/`)

É um modo para uma pessoa, no computador dela. **Não use esse `compose.yaml` num servidor na internet.**

- Todas as portas publicadas escutam só em `127.0.0.1`; o banco não publica porta nenhuma.
- A senha do banco e o segredo das sessões são sorteados na primeira abertura e ficam em `instalar/.env`, fora do git e fora da imagem Docker.
- A confirmação de e-mail é desligada só na imagem local (o `instalar/Dockerfile` ajusta o servidor depois do build). Quem usa o computador pode criar conta. O build de produção continua exigindo confirmação.
- "Esqueci a senha" entrega numa caixa local (Mailpit, MIT) em `127.0.0.1:4602`. Quem usa o computador consegue ler essa caixa.
- O servidor não roda como administrador dentro do contêiner, e o site sai com a mesma política de segurança do navegador usada em produção.
- A cópia de segurança contém contas (com senhas embaralhadas), textos e imagens: guarde como um arquivo pessoal.
