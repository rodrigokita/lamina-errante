import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Caminhos relativos: o GitHub Pages publica em /lamina-errante/, não na raiz.
  base: './',
  // O Phaser sozinho passa do limite padrão de aviso.
  build: { chunkSizeWarningLimit: 2000 },
  test: { include: ['testes/**/*.test.ts'] },
});
