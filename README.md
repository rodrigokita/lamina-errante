# Lâmina Errante

RPG de ação em pixel art para celular. O plano completo está em [PLANO.md](PLANO.md).

**Jogar:** https://rodrigokita.github.io/lamina-errante/

Situação: Fase 6 (as seis regiões, a Torre, a Caçada Sombria e a forja). O progresso fica salvo no navegador.

O modo de teste, em Configurações, pula para qualquer parte do jogo em uma partida separada (`src/sistemas/teste.ts`).

## Publicação

Cada mudança que entra no ramo `main` é testada e publicada sozinha por `.github/workflows/publicar.yml`.
Na primeira vez é preciso ligar em Settings → Pages → Source: **GitHub Actions**.

## No computador

- `npm install` e `npm run dev`: abre o jogo para desenvolver
- `npm test`: testa as regras
- `npm run simular`: um robô joga as Regiões 1 e 2 e mostra tempo, quedas e cópias
- `npm run build`: gera a versão final em `dist/`
