# Lâmina Errante

RPG de ação em pixel art para celular. O plano completo está em [PLANO.md](PLANO.md).

**Jogar:** https://rodrigokita.github.io/lamina-errante/

Situação: Fase 1 (base jogável com formas simples). O progresso ainda não é salvo ao fechar.

## Publicação

Cada mudança que entra no ramo `main` é testada e publicada sozinha por `.github/workflows/publicar.yml`.
Na primeira vez é preciso ligar em Settings → Pages → Source: **GitHub Actions**.

## No computador

- `npm install` e `npm run dev`: abre o jogo para desenvolver
- `npm test`: testa as regras
- `npm run build`: gera a versão final em `dist/`
