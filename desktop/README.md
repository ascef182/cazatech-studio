# CazaTech Studio para desktop

O mesmo estúdio da versão web, como app de Mac e Windows: **sem servidor, sem conta e sem internet**. Marca, carrosséis e imagens ficam só no computador da pessoa (IndexedDB do app).

## Como funciona

As telas e as regras não são copiadas: vêm de `../app/src`. O `vite.config.ts` troca os módulos do Wasp por substitutos locais em `src/wasp/`:

| Módulo do Wasp | Substituto | O que faz |
|---|---|---|
| `wasp/client/operations` | `src/wasp/operations.ts` | As 12 operações de `app/src/studio/operations.ts`, gravando no IndexedDB e validando com os mesmos esquemas zod |
| `wasp/client/router` | `src/wasp/router.tsx` | `Link` e `routes` sobre o react-router (rotas com `#`) |
| `wasp/client/auth`, `wasp/auth` | `src/wasp/auth.ts` | Uma única pessoa, sem login |
| `wasp/entities` | `src/wasp/entities.ts` | Os tipos do `schema.prisma` |

Só no desktop:
- **Sobre** (no lugar de Conta): backup e restauração dos dados (`.cazatech`), versão e licenças.
- **Salvar como**: PNG, ZIP e PDF abrem o diálogo do sistema (`src/arquivos.ts`); no navegador continua o download normal.

## Rodar no navegador (para desenvolver)

```bash
cd desktop
npm install
npm run dev        # http://localhost:1420
npm test           # operações locais e backup
npm run build      # confere os tipos e gera dist/
```

## Gerar o app

Precisa do [Rust](https://www.rust-lang.org/tools/install) e dos [pré-requisitos do Tauri](https://v2.tauri.app/start/prerequisites/) do seu sistema.

```bash
cd desktop
npm install
npm run tauri dev     # abre o app em modo de desenvolvimento
npm run tauri build   # gera o instalador
```

- **Mac:** `src-tauri/target/release/bundle/dmg/CazaTech Studio_0.1.0_*.dmg`
- **Windows:** `src-tauri/target/release/bundle/nsis/CazaTech Studio_0.1.0_x64-setup.exe`

Cada sistema gera o seu próprio instalador: o `.dmg` sai de um Mac e o `.exe` de um Windows.

### Primeira abertura (app sem assinatura digital)
- **Mac:** o sistema avisa que não pode verificar o desenvolvedor. Clique com o botão direito no app → Abrir, ou vá em Ajustes do Sistema → Privacidade e Segurança → "Abrir mesmo assim".
- **Windows:** o SmartScreen mostra "O Windows protegeu o computador". Clique em "Mais informações" → "Executar assim mesmo".

Para tirar esses avisos é preciso assinar o app (Apple Developer Program no Mac, certificado de assinatura no Windows).

## Segurança
- Sem servidor e sem rede: o app não envia nada para lugar nenhum (`connect-src` só aceita o próprio app).
- O app só pode gravar e ler arquivos que a pessoa escolhe no diálogo, dentro da pasta pessoal (`src-tauri/capabilities/default.json`).
- O backup é validado com os mesmos esquemas da versão web antes de entrar; itens fora das regras ficam de fora.
