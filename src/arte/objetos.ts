import type Phaser from 'phaser';
import { Folha, type Tons } from './pincel';

const MADEIRA: Tons = ['#b07a56', '#8a583f', '#663e33', '#472b2a'];
const VERMELHO: Tons = ['#f0705a', '#d24a42', '#a63238', '#76242f'];
const PEDRA: Tons = ['#d5d9e6', '#a9afc4', '#7d839d', '#585d78'];

export function criarObjetos(cena: Phaser.Scene): void {
  planta().registrar(cena, 'planta');
  santuario().registrar(cena, 'santuario');
  lampiao(true).registrar(cena, 'lampiao');
  lampiao(false).registrar(cena, 'lampiao_apagado');
  laminaCurva().registrar(cena, 'arma_laminaCurvaComum');
  laminaInimiga().registrar(cena, 'arma_inimigo');
}

/** Broto de glicínia: um arbusto pequeno com cachos pendurados. */
function planta(): Folha {
  const f = new Folha(30, 28);
  f.membro(15, 26, 14, 14, 2, 1.3, MADEIRA);
  f.membro(14, 17, 7, 11, 1.2, 0.8, MADEIRA);
  f.membro(14, 16, 22, 10, 1.2, 0.8, MADEIRA);
  for (const [x, y, n] of [[5, 12, 9], [10, 13, 11], [20, 13, 11], [25, 11, 9]]) {
    for (let i = 0; i < n; i++) {
      const meia = Math.max(0, Math.round(2 * (1 - i / n)));
      for (let d = -meia; d <= meia; d++) f.ponto(x + d, y + i, (i + d) % 3 === 0 ? '#e2ccff' : i > n / 2 ? '#8557cf' : '#a97cec');
    }
  }
  f.tufo(9, 8, 7, 5, ['#f8f0ff', '#dcc2ff', '#bb94f5', '#9468dc'], 3);
  f.tufo(20, 8, 7, 5, ['#f8f0ff', '#dcc2ff', '#bb94f5', '#9468dc'], 8);
  f.tufo(15, 5, 7, 4, ['#ffffff', '#eadaff', '#c6a2f7', '#a67be6'], 12);
  for (const [x, y, d] of [[12, 24, -1], [18, 25, 1]]) {
    for (let i = 0; i < 5; i++) f.caixa(x + d * i, y - (i > 2 ? 2 : i), 2, 2, i > 2 ? '#3f9b4d' : '#256b45');
  }
  f.contornar();
  return f;
}

function santuario(): Folha {
  const f = new Folha(62, 66);
  for (const x of [15, 46]) {
    f.membro(x, 16, x, 60, 3.2, 3.6, VERMELHO);
    f.caixa(x - 4, 57, 9, 5, PEDRA[1]);
    f.caixa(x - 5, 60, 11, 4, PEDRA[2]);
    f.caixa(x - 5, 60, 11, 1, PEDRA[0]);
  }
  f.caixa(8, 23, 46, 4, VERMELHO[1]);
  f.caixa(8, 23, 46, 1, VERMELHO[0]);
  f.caixa(8, 26, 46, 1, VERMELHO[3]);
  // Viga de cima curvada, com telhado escuro.
  for (let x = 1; x < 61; x++) {
    const sobe = Math.round(((x - 30.5) / 30) ** 2 * 5);
    f.caixa(x, 10 - sobe, 1, 5, VERMELHO[x < 30 ? 1 : 2]);
    f.ponto(x, 10 - sobe, VERMELHO[0]);
    f.caixa(x, 7 - sobe, 1, 3, '#3b3556');
    f.ponto(x, 7 - sobe, '#6d6593');
  }
  f.caixa(27, 14, 8, 10, '#e8b95c');
  f.caixa(28, 15, 6, 8, '#4a3560');
  f.caixa(30, 17, 2, 4, '#ffe9a8');
  // Corda com papéis brancos.
  for (let x = 18; x < 44; x++) {
    const cai = Math.round((1 - ((x - 31) / 13) ** 2) * 4);
    f.caixa(x, 28 + cai, 1, 2, x % 3 ? '#efe2c6' : '#c4a878');
  }
  for (const x of [23, 31, 38]) {
    f.caixa(x, 32, 2, 3, '#ffffff');
    f.caixa(x + 1, 35, 2, 3, '#dfe6f2');
  }
  f.contornar();
  return f;
}

/** Lampião de papel pendurado em um poste torto. */
function lampiao(aceso: boolean): Folha {
  const f = new Folha(24, 48);
  f.membro(6, 45, 7, 10, 1.9, 1.5, MADEIRA);
  f.membro(7, 9, 17, 6, 1.4, 1.1, MADEIRA);
  f.caixa(3, 43, 7, 3, PEDRA[1]);
  f.caixa(2, 44, 9, 2, PEDRA[2]);
  f.caixa(16, 7, 1, 4, '#472b2a');
  const papel: Tons = aceso ? ['#fff8d6', '#ffe08a', '#ffbf5a', '#e8913f'] : ['#8d88a6', '#6f6a8a', '#565270', '#403c58'];
  f.membro(16, 15, 16, 20, 4.3, 4.3, papel);
  for (const y of [14, 17, 20]) f.caixa(12, y, 9, 1, papel[2]);
  f.caixa(13, 10, 7, 2, '#3b3556');
  f.caixa(13, 24, 7, 2, '#3b3556');
  f.caixa(16, 26, 1, 4, aceso ? '#d24a42' : '#565270');
  f.contornar();
  return f;
}

/** Lâmina curva: fio claro, dorso azulado e uma fita no cabo. */
function laminaCurva(): Folha {
  const f = new Folha(36, 15);
  for (let i = 0; i < 24; i++) {
    const sobe = Math.round((i / 23) ** 2 * 5);
    const grossura = i > 20 ? 23 - i + 1 : i > 14 ? 5 : 4;
    for (let g = 0; g < grossura; g++) {
      const cor = g === 0 ? '#7f93b8' : g === grossura - 1 ? '#ffffff' : g === 1 ? '#a9bad6' : '#d7e2f2';
      f.ponto(11 + i, 6 - sobe + g + (i > 20 ? i - 20 : 0) * 0.4, cor);
    }
  }
  f.caixa(9, 4, 2, 7, '#e8b95c');
  f.caixa(9, 9, 2, 2, '#93652f');
  for (let i = 0; i < 7; i++) f.caixa(2 + i, 6 + (i < 3 ? 1 : 0), 1, 3, i % 2 ? '#2a66c8' : '#1e3a70');
  f.caixa(1, 9, 1, 4, '#3f8df0');
  f.contornar();
  return f;
}

/** Lâmina gasta e dentada dos renegados. */
function laminaInimiga(): Folha {
  const f = new Folha(30, 12);
  for (let i = 0; i < 19; i++) {
    const dente = i % 5 === 3 ? 1 : 0;
    const grossura = i > 16 ? 19 - i : 4 - dente;
    const sobe = Math.round((i / 19) ** 2 * 2);
    for (let g = 0; g < grossura; g++) f.ponto(9 + i, 4 - sobe + g, g === 0 ? '#6b6578' : g === grossura - 1 ? '#dcd5dc' : '#9d95a8');
  }
  f.caixa(7, 3, 2, 6, '#6b5140');
  for (let i = 0; i < 5; i++) f.caixa(2 + i, 5, 1, 2, i % 2 ? '#8f2f35' : '#5b2229');
  f.contornar();
  return f;
}
