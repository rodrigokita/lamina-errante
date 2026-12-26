import '@fontsource/kaushan-script/latin-400.css';
import Phaser from 'phaser';
import { Carregar } from './cenas/Carregar';
import { Introducao } from './cenas/Introducao';
import { Interface } from './cenas/Interface';
import { Jogo } from './cenas/Jogo';
import { medirTela } from './tela';

const tela = medirTela();

const jogo = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'jogo',
  backgroundColor: '#1b1626',
  pixelArt: true,
  scale: {
    mode: Phaser.Scale.NONE,
    width: tela.largura,
    height: tela.altura,
    zoom: 1 / tela.densidade,
  },
  // O toque é tratado em ui/controle.ts e o som em som/som.ts.
  input: { mouse: false, touch: false, keyboard: false },
  audio: { noAudio: true },
  scene: [Carregar, Introducao, Jogo, Interface],
});

// A barra do navegador aparece e some, então a altura muda durante o jogo.
let espera = 0;
function reajustar(): void {
  cancelAnimationFrame(espera);
  espera = requestAnimationFrame(() => {
    const nova = medirTela();
    if (nova.largura === jogo.scale.width && nova.altura === jogo.scale.height) return;
    jogo.scale.setZoom(1 / nova.densidade);
    jogo.scale.resize(nova.largura, nova.altura);
  });
}
window.addEventListener('resize', reajustar);
window.visualViewport?.addEventListener('resize', reajustar);

// Impede o navegador de rolar, dar zoom ou voltar a página no meio da luta.
// As telas em HTML (bolsa, mapa) ficam de fora: lá o toque precisa funcionar normal.
const area = document.getElementById('jogo')!;
for (const evento of ['touchstart', 'touchmove']) {
  area.addEventListener(evento, (e) => e.preventDefault(), { passive: false });
}
for (const evento of ['gesturestart', 'dblclick']) {
  document.addEventListener(evento, (e) => e.preventDefault(), { passive: false });
}
document.addEventListener('contextmenu', (e) => {
  if (!(e.target instanceof HTMLTextAreaElement)) e.preventDefault();
});

if (import.meta.env.DEV) Object.assign(window, { jogo });
