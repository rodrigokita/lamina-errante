/** Madeira, papel e pincelada usados nas telas em HTML e na tela de vitória. */
import type Phaser from 'phaser';
import { acaso, Folha, ruido } from './pincel';

const LADO = 64;

export function criarPaineis(cena: Phaser.Scene): void {
  madeira().registrar(cena, 'ui_madeira');
  papel().registrar(cena, 'ui_papel');
  pincelada().registrar(cena, 'ui_pincelada');
  sol().registrar(cena, 'sol');
}

/** Ruído que se repete sem emenda a cada `LADO` pixels. */
function repetido(x: number, y: number, escalaX: number, escalaY: number, semente: number): number {
  const t = x / LADO;
  const a = ruido(x / escalaX, y / escalaY, semente);
  const b = ruido((x - LADO) / escalaX, y / escalaY, semente);
  return a * (1 - t) + b * t;
}

function madeira(): Folha {
  const f = new Folha(LADO, LADO);
  for (let y = 0; y < LADO; y++) {
    const tabua = Math.floor(y / 16);
    for (let x = 0; x < LADO; x++) {
      const veio = repetido(x, y, 14, 1.3, 3 + tabua);
      let cor = veio > 0.66 ? '#6a4636' : veio > 0.36 ? '#5a3a2e' : '#4c3028';
      if (y % 16 === 0) cor = '#2f1d1c';
      if (y % 16 === 1) cor = '#77513e';
      f.ponto(x, y, cor);
    }
  }
  return f;
}

function papel(): Folha {
  const f = new Folha(LADO, LADO);
  const r = acaso(12);
  for (let y = 0; y < LADO; y++) {
    for (let x = 0; x < LADO; x++) {
      const n = repetido(x, Math.min(y, LADO - y), 9, 6, 21);
      f.ponto(x, y, n > 0.62 ? '#f8f0de' : n > 0.3 ? '#f3ead4' : '#ece0c6');
    }
  }
  for (let i = 0; i < 26; i++) f.caixa(r() * LADO, r() * LADO, 1 + r() * 4, 1, r() > 0.5 ? '#e2d3b4' : '#fffaf0');
  return f;
}

/** Traço de tinta preta que falha nas pontas, como pincel quase seco. */
function pincelada(): Folha {
  const f = new Folha(180, 44);
  for (let y = 0; y < 44; y++) {
    const inicio = 4 + ruido(y / 2.2, 1, 5) * 20 + Math.abs(y - 20) * 0.35;
    const fim = 176 - ruido(y / 1.8, 4, 6) * 38 - Math.abs(y - 24) * 0.5;
    for (let x = 0; x < 180; x++) {
      const topo = 4 + ruido(x / 16, 2, 7) * 4 - Math.sin((x / 180) * Math.PI) * 3;
      const base = 40 - ruido(x / 13, 3, 8) * 5 + Math.sin((x / 180) * Math.PI) * 3;
      if (x < inicio || x > fim || y < topo || y > base) continue;
      const seco = ruido(x / 26, y / 1.1, 9);
      const ponta = Math.max(0, (x - 110) / 70);
      if (seco > 1.02 - ponta * 0.55) continue;
      f.ponto(x, y, seco > 0.72 ? '#2c2536' : '#17121f');
    }
  }
  return f;
}

/** Sol vermelho carimbado atrás da silhueta na vitória. */
function sol(): Folha {
  const f = new Folha(150, 150);
  for (let y = 0; y < 150; y++) {
    for (let x = 0; x < 150; x++) {
      const d = Math.hypot(x - 75, y - 75) + (ruido(x / 5, y / 5, 31) - 0.5) * 7;
      if (d > 68 || ruido(x / 30, y / 1.2, 33) > 0.9) continue;
      f.ponto(x, y, ruido(x / 9, y / 2, 34) > 0.6 ? '#d84a48' : '#c8353c');
    }
  }
  return f;
}
