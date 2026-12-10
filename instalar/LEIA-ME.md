# CazaTech Studio no seu computador

Faça carrosséis com a cara da sua marca. Tudo roda no seu computador: não há mensalidade e as suas fotos não são enviadas para nenhum serviço. A inteligência artificial é opcional, com a sua própria chave.

## Antes de começar

- Mac ou Windows 10 ou 11, com 8 GB de memória ou mais.
- Uns 6 GB livres no disco.
- Internet na primeira instalação (depois o app funciona sem ela).
- [Docker Desktop](https://www.docker.com/products/docker-desktop/), um programa gratuito para uso pessoal e pequenas empresas, nas condições do próprio Docker. Instale, abra uma vez e espere ele dizer que está pronto.

## Instalar e abrir

Se você baixou um arquivo `.zip`, **descompacte antes** e mantenha a pasta num lugar fixo, como Documentos.

### No Mac

1. Abra a pasta `instalar` e dê dois cliques em **Abrir-no-Mac.command**.
2. Na primeira vez o Mac avisa que não conhece o arquivo. Feche o aviso, abra **Ajustes do Sistema → Privacidade e Segurança**, role até o fim e clique em **Abrir mesmo assim**.
3. Espere. A primeira vez leva de 5 a 20 minutos; depois são segundos.
4. O navegador abre em http://localhost:4600.

### No Windows

1. Abra a pasta `instalar` e dê dois cliques em **Abrir-no-Windows.bat**.
2. Se aparecer "O Windows protegeu o computador", clique em **Mais informações → Executar assim mesmo**.
3. Espere a primeira instalação terminar.
4. O navegador abre em http://localhost:4600.

## Primeiro uso

1. Clique em **Criar conta** e use qualquer e-mail e uma senha com 8 caracteres e um número. A conta fica só no seu computador e entra na hora.
2. Em **Minha marca**, coloque nome, @, cor, fonte e logo.
3. Em **Modelos**, escolha um estilo e clique em **Usar modelo**.
4. Troque os textos. Dê dois cliques numa foto de exemplo para pôr a sua.
5. Clique em **Baixar imagens** e publique.

![Tela de modelos](../docs/imagens/kit-modelos.jpg)

## Editando

- Arraste textos, fotos e objetos direto no slide.
- **Botão direito** (no Mac, também Control + clique) abre as opções: trazer para frente, enviar para trás, duplicar, copiar, travar, apagar.
- Alça de cima gira; alça de baixo muda o tamanho.
- Errou? O botão de desfazer volta atrás.

![Editor com o menu aberto](../docs/imagens/kit-menu.jpg)

## Um mês de uma vez

Em **Calendário → Gerar mês**, escolha o ramo, quantos posts por semana e o visual. Depois revise cada post antes de publicar.

## Inteligência artificial (opcional)

O app funciona sem ela. Se quiser que a IA escreva os slides e crie fotos:

1. Clique no seu ícone → **Conta** → **Inteligência artificial**.
2. Escolha Google Gemini, OpenAI ou OpenRouter. A tela mostra como criar a chave em cada um.
3. Cole a chave e clique em **Conferir e guardar**.
4. Em **Modelos → Criar com IA**, escolha um pedido pronto do seu ramo, complete o que está entre `[colchetes]` e clique em **Criar carrossel**.

Quem cobra pelo uso é o provedor, direto na sua conta lá. No Gemini, os textos têm faixa gratuita e as imagens exigem faturamento ativado. Confira os preços antes e, se puder, defina um limite de gasto. Nunca mande a sua chave para ninguém.

## Antes de publicar

- **Troque as fotos de exemplo.** Elas são livres de direitos autorais (CC0), mas isso não autoriza usar a imagem das pessoas que aparecem nelas para divulgar o seu negócio.
- **Revise os textos.** São pontos de partida. Preços, metragens e afirmações sobre saúde precisam ser os seus e estar de acordo com as regras da sua profissão.

## Cópia de segurança

Os seus carrosséis ficam guardados dentro do Docker. De vez em quando, com o app aberto, rode **Copia-de-seguranca-Mac** ou **Copia-de-seguranca-Windows**. O arquivo vai para a pasta `instalar/copias`.

Para trazer uma cópia de volta (substitui o que estiver no app), abra o Terminal (no Windows, o **Prompt de Comando**, não o PowerShell) na pasta `instalar` e rode, trocando o nome do arquivo:

```
docker compose exec -T banco psql -U studio studio < copias/NOME-DO-ARQUIVO.sql
```

**Atenção:** não apague o arquivo `.env` da pasta `instalar`, e não desinstale o Docker nem apague os "volumes" dele sem ter uma cópia.

## Desligar

Rode **Parar-no-Mac** ou **Parar-no-Windows**. Para abrir de novo, use o arquivo de abrir.

## Problemas comuns

| O que aconteceu | O que fazer |
|---|---|
| "O Docker não respondeu" | Abra o Docker Desktop, espere ficar pronto e tente de novo. |
| A página não abre | Confira se o Docker está ligado e rode o arquivo de abrir. |
| "port is already allocated" | Outro programa usa as portas 4600 a 4602. Feche-o ou reinicie o computador. |
| Esqueci a senha | Na tela de entrar, clique em **Esqueci a senha**. A mensagem chega em http://localhost:4602, só no seu computador. |
| Atualizar para uma versão nova | Faça uma cópia de segurança. Copie a pasta nova por cima da antiga (o `.env` continua) e rode o arquivo de abrir. |

## Privacidade

O app só aceita conexões do próprio computador. Contas, textos e fotos ficam nele. A remoção de fundo também acontece nele. Se você ligar a IA, o tema, o nome, o ramo e o tom da marca e as descrições de foto são enviados ao provedor que você escolheu.
