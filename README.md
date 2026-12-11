# CazaTech Studio

Gerador de carrosséis para Instagram e LinkedIn, em português. Escolha o ramo, aplique a sua marca, gere um mês de posts, arraste no calendário e baixe tudo. **Funciona sem inteligência artificial** e roda no seu computador.

> Projeto em construção, aberto para testes. Encontrou um problema ou sentiu falta de algo? [Abra uma issue](../../issues).

![Estilos editorial, brutalismo e colagem retrô, quatro slides de cada](docs/imagens/modelos.jpg)

## O que já dá para fazer

- **Várias marcas:** nome, @, cor, fonte e logo de cada cliente; cada carrossel usa a sua.
- **Para criadores de conteúdo:** Manchete, Colagem criador, Bastidor e Social, com fotos de exemplo para trocar pela sua, notificações, selo, telas e texturas.
- **Para clínicas e imobiliárias:** modelos prontos com arcos, ficha do imóvel e pautas do ramo.
- **Estilos:** Editorial, Brutalismo, Colagem retrô e Minimalista premium, com 7 slides e 2 paletas cada. Dá para trocar o estilo de um carrossel pronto sem perder os textos.
- **Modelos de alto impacto:** Impacto, Objeto em destaque, Tecnologia e Produto, na cor da sua marca.
- **Modelos de texto:** 10 tipos (lista de dicas, passo a passo, mito ou verdade, antes e depois, erros comuns, citação, storytelling, perguntas frequentes, comparativo e bastidores) e modelos por ramo.
- **Editor:** camadas livres de texto, foto, etiquetas e formas; 69 objetos 3D em 4 acabamentos, com busca em português e pintura na cor da marca; fundos com luz e granulado; sombra, véu, cabeçalho, rodapé, desfazer e refazer.
- **Mexer como no Canva:** arraste, gire e redimensione objetos e fotos; arraste também a chamada, o título, o apoio, o botão e a palavra gigante. O botão direito (ou Control + clique no Mac) traz para frente, envia para trás, duplica, copia, cola, centraliza, trava e apaga.
- **Destaques:** escreva `*assim*` para pintar uma palavra, ou coloque uma palavra gigante atrás de tudo.
- **Sua foto no design:** arraste para cima do slide ou dê dois cliques na foto de exemplo. Aproxime, enquadre e deixe em preto e branco.
- **Remover o fundo:** acontece no seu computador; a foto não é enviada a nenhum serviço. Funciona melhor com pessoas.
- **Formatos:** 4:5, 1:1, 9:16 e PDF para LinkedIn.
- **Calendário:** "Gerar mês" com pautas de 7 ramos e o estilo que você escolher, arrastar para mudar o dia, status e legenda de cada post.
- **Download:** PNG por slide, ZIP do carrossel, PDF e ZIP do mês inteiro com as legendas.

| Editor | Calendário |
|---|---|
| ![Editor com camadas](docs/imagens/editor.jpg) | ![Calendário do mês](docs/imagens/calendario.jpg) |

## IA com a sua chave (opcional)

Em **Conta**, escolha o provedor, siga o passo a passo para criar a chave e cole. Depois:

- Em **Modelos → Criar com IA**, comece por um dos pedidos prontos por nicho (criadores, clínica, imobiliária, nutrição, advocacia, loja e serviços) e complete os `[colchetes]`, ou escreva o seu tema e escolha o visual. A IA escreve os slides e a legenda e escolhe o objeto 3D de cada um; o desenho continua sendo o do estilo.
- Com **Criar uma imagem por slide** ligada (é o padrão), cada slide recebe uma imagem nova: na moldura de foto, no lugar do objeto 3D ou ao fundo. As molduras recortadas já vêm sem fundo. Cada imagem é cobrada pelo provedor.
- No editor, aba **Camadas**, descreva uma foto e a IA cria.

| Provedor | Texto (padrão) | Imagem (padrão) |
|---|---|---|
| Google Gemini | `gemini-4-hydrogen` | `gemini-3.1-flash-lite-image` |
| OpenAI | `gpt-6-luna` | `gpt-image-2.5-flare` |
| OpenRouter | `google/gemini-4-hydrogen` | `google/gemini-3.1-flash-lite-image` |

Os modelos podem ser trocados na tela. Quem cobra é o provedor; preços e faixas gratuitas mudam, então confira lá. Para desenvolver, defina `SEGREDO_DAS_CHAVES` em `app/.env.server` (a instalação por Docker já faz isso).

## Atalhos do editor

| Ação | Atalho |
|---|---|
| Menu de opções | botão direito, ou Control + clique no Mac |
| Mover | setas (com Shift, passos maiores) |
| Copiar, colar, duplicar | ⌘ ou Ctrl com C, V e D |
| Avançar ou recuar uma camada | ⌘ ou Ctrl com ] e [ |
| Apagar | Delete |
| Desfazer e refazer | ⌘ ou Ctrl com Z (Shift refaz) |
| Editar um texto do modelo | dois cliques |
| Trocar uma foto | dois cliques nela |

## Instalar para usar

Só quer usar o programa? Instale o [Docker Desktop](https://www.docker.com/products/docker-desktop/) e dê dois cliques no arquivo de abrir, na pasta `instalar` (Mac ou Windows). O passo a passo está em **[instalar/LEIA-ME.md](instalar/LEIA-ME.md)**.

## Rodar para desenvolver

Você precisa de:

| Programa | Versão | Para quê |
|---|---|---|
| [Node.js](https://nodejs.org) | 26.15.0 (mínimo 24.22.1) | rodar o app |
| [Docker](https://www.docker.com) | atual | banco de dados local |
| [Wasp](https://wasp.sh) | 0.26.1 | framework do projeto |

No Windows, use o [WSL](https://learn.microsoft.com/windows/wsl/install).

```bash
git clone https://github.com/ascef182/cazatech-studio.git
cd cazatech-studio/app

npm i -g @wasp.sh/wasp-cli@0.26.1
cp .env.server.example .env.server
docker compose up -d --wait      # banco acessível só pelo seu computador
wasp install
wasp db migrate-dev
wasp start
```

Abra http://localhost:3000 e crie sua conta.

**Importante:** rodando no seu computador, nenhum e-mail é enviado. O **link de confirmação aparece no terminal** onde você rodou `wasp start`. Copie e abra no navegador.

Se a porta 3000 estiver ocupada: `wasp start --client-port 3200`.

## Como é construído

| Parte | Tecnologia |
|---|---|
| Estrutura full-stack | [Wasp](https://wasp.sh), a partir do template [Open SaaS](https://github.com/wasp-lang/open-saas) |
| Interface | React, Tailwind, componentes no padrão shadcn sobre [Radix](https://www.radix-ui.com) |
| Arrastar e soltar | [dnd kit](https://dndkit.com) |
| Banco | PostgreSQL com Prisma |
| Desenho dos slides | `<canvas>` do navegador |

```
app/
  main.wasp.ts          configuração do app
  schema.prisma         usuário, marca, carrossel e imagem
  src/studio/           regras do estúdio
    desenho.ts          desenha um slide no canvas
    exportar.ts         PNG, ZIP e PDF, gerados no navegador
    modelos.ts          os modelos de texto
    estilos*.ts         os estilos visuais e os modelos prontos
    pautas.ts           temas por ramo e "gerar mês"
    esquemas.ts         validação de tudo que chega ao servidor
    operations.ts       leitura e gravação, sempre filtradas pelo dono
  src/client/           telas
  src/server/           limites de pedidos e CORS
  tests/seguranca.mjs   ataques automatizados contra o servidor local
  tests/composicao.mjs  texto coberto, fora da área ou pequeno demais
  tests/geracao.mjs     andamento da criação com IA
  tests/uso.mjs         onde cada imagem é usada
```

### Decisões que guiam o projeto

- **A prévia é o arquivo final.** A mesma função desenha a miniatura, o editor e o PNG baixado. Nada de HTML de usuário na tela.
- **Útil sem IA.** A IA é opcional, com a chave da própria pessoa.
- **Simples antes de completo.** O que não ajuda a publicar um carrossel fica de fora.
- **Segurança desde o começo.** Cada operação confere o dono; entradas são validadas; imagens são reprocessadas e conferidas. Detalhes em [app/docs/SEGURANCA.md](app/docs/SEGURANCA.md).

## Como estamos construindo

Em etapas curtas, cada uma testada antes da próxima: primeiro a base segura (contas e separação dos dados), depois marca, modelos e editor, depois o calendário e por fim o acabamento visual, guiado por referências reais de carrosséis. O histórico de commits conta essa ordem.

## Testar a IA sem chave

`cd app && node tests/ia.mjs` confere a cifra das chaves e a leitura das respostas dos três provedores, com a rede simulada.

## Testar a segurança

Com o app rodando em outra janela, gravando a saída num arquivo:

```bash
cd app
wasp start --client-port 3200 | tee /tmp/studio.log
# em outro terminal:
LOG_SERVIDOR=/tmp/studio.log node tests/seguranca.mjs
```

## Roteiro

- [x] Contas, marca, modelos, editor e exportação
- [x] Camadas livres e calendário do mês
- [x] Fotos recortadas, destaque de palavras e texto gigante ao fundo
- [x] Fundos com luz e granulado, enfeites e cabeçalho fixo
- [x] Modelos de alto impacto (impacto, objeto, tecnologia, produto)
- [x] Biblioteca de elementos 3D ([créditos](CREDITOS.md))
- [x] Estilos editorial, brutalismo, colagem retrô e minimalista premium
- [x] Instalação de dois cliques, só com Docker
- [x] Colocar a própria foto no design, enquadrar e remover o fundo
- [x] Estilos para criadores e modelos para clínicas e imobiliárias
- [x] Menu de camadas no botão direito, textos arrastáveis, giro, copiar, colar e travar
- [ ] Selecionar várias camadas de uma vez
- [x] IA opcional com chave própria (Gemini, OpenAI e OpenRouter)
- [ ] Roteiros de vídeo

## Licença

[MIT](LICENSE). Pode usar, estudar, modificar e vender. O nome e o logotipo da CazaTech continuam sendo da CazaTech.
