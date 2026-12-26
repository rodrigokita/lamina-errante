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
  tufoDeJunco().registrar(cena, 'junco');
  laminaCurva(['#7f93b8', '#a9bad6', '#d7e2f2'], ['#2a66c8', '#1e3a70', '#3f8df0']).registrar(cena, 'arma_laminaCurvaComum');
  laminaCurva(['#3f8f6c', '#6cc79a', '#b8f2d0'], ['#8a5a34', '#5b3a28', '#e8b95c'], 2).registrar(cena, 'arma_laminaCurvaIncomum');
  laminaInimiga().registrar(cena, 'arma_inimigo');
  espadaReta(['#8fa6c8', '#d7e2f2', '#9fb0cc'], ['#3a9a7a', '#22665a']).registrar(cena, 'arma_espadaRetaComum');
  espadaReta(['#4f9e58', '#e9f7c8', '#a9cc7a'], ['#b8743c', '#7a4a2c'], true).registrar(cena, 'arma_espadaRetaIncomum');
  laminaGrande(38, 9, ['#eef8f0', '#b4d2c0', '#7ea494', '#4c7068'], '#e8b95c', '#4f9e58').registrar(cena, 'arma_espadaLargaIncomum');
  lanca(60, ['#ffffff', '#cbd3e6', '#8e97b5'], '#d2323c', 5).registrar(cena, 'arma_lanca');
  lanca(92, ['#ffffff', '#bfe0f2', '#5f8fc0'], '#f5c65a', 9).registrar(cena, 'arma_brejeiro');
  marreta().registrar(cena, 'arma_couracado');
  laminaGrande(44, 6, ['#f4eef8', '#b9b2c8', '#857d98', '#58506c'], '#c79a52', '#4b7566').registrar(cena, 'arma_elite');
  laminaGrande(66, 10, ['#ffffff', '#cbd3e6', '#8e97b5', '#5c6286'], '#f5c65a', '#6a43a2').registrar(cena, 'arma_capitao');
  laminaGrande(50, 5, ['#ffd0c8', '#ff6a5e', '#d8323c', '#8c1c2c'], '#e8b95c', '#3a3450').registrar(cena, 'arma_rubro');
  cadeado().registrar(cena, 'cadeado');
  bandeira().registrar(cena, 'bandeira');
  bolsa().registrar(cena, 'icone_bolsa');
  engrenagem().registrar(cena, 'icone_engrenagem');
  luzDaPassagem(cena);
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
function laminaCurva([dorso, meio, claro]: Tons, [fita, fitaEscura, ponta]: Tons, gancho = 0): Folha {
  const f = new Folha(36, 15 + gancho);
  for (let i = 0; i < 24; i++) {
    const sobe = Math.round((i / 23) ** 2 * 5) - gancho;
    const grossura = i > 20 ? 23 - i + 1 : i > 14 ? 5 : 4;
    for (let g = 0; g < grossura; g++) {
      const cor = g === 0 ? dorso : g === grossura - 1 ? '#ffffff' : g === 1 ? meio : claro;
      f.ponto(11 + i, 6 - sobe + g + (i > 20 ? i - 20 : 0) * 0.4, cor);
    }
  }
  f.caixa(9, 4 + gancho, 2, 7, '#e8b95c');
  f.caixa(9, 9 + gancho, 2, 2, '#93652f');
  for (let i = 0; i < 7; i++) f.caixa(2 + i, 6 + gancho + (i < 3 ? 1 : 0), 1, 3, i % 2 ? fita : fitaEscura);
  f.caixa(1, 9 + gancho, 1, 4, ponta);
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

/** Espada reta de dois fios, com um sulco escuro no meio. */
function espadaReta([sulco, claro, sombra]: Tons, [fita, fitaEscura]: Tons, espinhos = false): Folha {
  const f = new Folha(38, 13);
  for (let i = 0; i < 25; i++) {
    const meia = i > 21 ? 24 - i : 2;
    for (let g = -meia; g <= meia; g++) {
      f.ponto(12 + i, 6 + g, g === 0 && i < 18 ? sulco : g < 0 ? '#ffffff' : g === meia ? sombra : claro);
    }
    // Farpas viradas para trás, como as de um ferrão.
    if (espinhos && i < 18 && i % 5 === 3) for (const g of [-3, 3]) f.caixa(12 + i - 1, 6 + g, 2, 1, g < 0 ? claro : sombra);
  }
  f.caixa(10, 2, 2, 9, '#e8b95c');
  f.caixa(10, 8, 2, 3, '#93652f');
  for (let i = 0; i < 7; i++) f.caixa(3 + i, 5, 1, 3, i % 2 ? fita : fitaEscura);
  f.caixa(1, 5, 2, 3, '#e8b95c');
  f.contornar();
  return f;
}

/** Lâminas pesadas dos guerreiros: engrossam perto da ponta e têm o fio claro. */
function laminaGrande(comprimento: number, grossura: number, aco: Tons, guarda: string, cabo: string): Folha {
  const f = new Folha(comprimento + 4, grossura * 2 + 6);
  const meio = Math.round(f.altura / 2);
  const inicio = Math.round(comprimento * 0.24);
  const lamina = comprimento - inicio;
  for (let i = 0; i < lamina; i++) {
    const t = i / lamina;
    const sobe = Math.round(t * t * grossura * 0.8);
    const ponta = t > 0.8 ? 1 - ((t - 0.8) / 0.2) ** 1.6 : 1;
    const alto = Math.max(1, Math.round(grossura * (0.72 + t * 0.4) * ponta));
    for (let g = 0; g < alto; g++) {
      const p = g / alto;
      const cor = p > 0.8 ? 0 : p > 0.45 ? 1 : p > 0.18 ? 2 : 3;
      f.ponto(inicio + i, meio - Math.round(grossura / 2) - sobe + g + Math.round((1 - ponta) * grossura * 0.2), aco[cor]);
    }
  }
  f.caixa(inicio - 2, meio - Math.round(grossura * 0.8), 2, Math.round(grossura * 1.6), guarda);
  for (let i = 2; i < inicio - 2; i++) f.caixa(i, meio - 1, 1, 3, i % 3 ? cabo : guarda);
  f.contornar();
  return f;
}

function cadeado(): Folha {
  const f = new Folha(16, 18);
  for (let a = Math.PI; a <= Math.PI * 2; a += 0.1) {
    f.caixa(8 + Math.cos(a) * 4 - 1, 7 + Math.sin(a) * 4 - 1, 2, 2, Math.cos(a) < 0 ? '#dfe3ee' : '#858ca6');
  }
  f.caixa(3, 6, 2, 3, '#dfe3ee');
  f.caixa(11, 6, 2, 3, '#858ca6');
  f.caixa(2, 8, 12, 8, '#e8b95c');
  f.caixa(2, 8, 12, 2, '#ffe7a0');
  f.caixa(2, 14, 12, 2, '#a87434');
  f.caixa(7, 10, 2, 4, '#3b2a2a');
  f.contornar();
  return f;
}

/** Estandarte rasgado que marca onde um grupo vai voltar. */
function bandeira(): Folha {
  const f = new Folha(24, 40);
  f.membro(12, 38, 12, 3, 1.2, 1, MADEIRA);
  f.caixa(4, 4, 17, 2, MADEIRA[1]);
  f.caixa(4, 4, 17, 1, MADEIRA[0]);
  for (let x = 5; x < 20; x++) {
    const fim = 27 + Math.round(Math.sin(x * 1.9) * 2 + Math.sin(x * 0.7) * 2);
    for (let y = 6; y < fim; y++) {
      f.ponto(x, y, y < 8 ? '#2d2640' : x < 8 ? '#6d6390' : x < 16 ? '#524a72' : '#3d3658');
    }
  }
  for (const y of [9, 23]) f.caixa(6, y, 13, 1, '#8a7fb0');
  f.contornar();
  return f;
}

function bolsa(): Folha {
  const f = new Folha(28, 28);
  f.membro(14, 18, 14, 18, 9.4, 9.4, ['#ffd873', '#f5a83c', '#d97f2c', '#a85724']);
  f.membro(10, 21, 18, 21, 5.5, 5.5, ['#f5a83c', '#e8902f', '#c56c28', '#a85724']);
  f.membro(9, 6, 14, 10, 3, 2, ['#ffe7a0', '#f5b84c', '#d98a30']);
  f.membro(19, 6, 14, 10, 3, 2, ['#f5b84c', '#d98a30', '#b56a28']);
  f.caixa(9, 10, 10, 2, '#b8323a');
  f.caixa(9, 10, 10, 1, '#f0705a');
  f.contornar();
  return f;
}

function engrenagem(): Folha {
  const f = new Folha(22, 22);
  const aco: Tons = ['#e6e8f2', '#b3b9cc', '#858ca6', '#5d6280'];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    f.membro(11, 11, 11 + Math.cos(a) * 8, 11 + Math.sin(a) * 8, 1.6, 1.6, aco);
  }
  f.membro(11, 11, 11, 11, 6.6, 6.6, aco);
  f.membro(11, 11, 11, 11, 2.8, 2.8, ['#2b2438']);
  f.contornar();
  return f;
}

/** Coluna de luz entre os lampiões: clara no chão, some para cima. */
function luzDaPassagem(cena: Phaser.Scene): void {
  const textura = cena.textures.createCanvas('luz_passagem', 30, 74)!;
  const ctx = textura.getContext();
  for (let y = 0; y < 74; y++) {
    for (let x = 0; x < 30; x++) {
      const lado = 1 - Math.abs(x - 14.5) / 15;
      const faixa = Math.floor(lado * 4) / 4;
      ctx.fillStyle = `rgba(255, 246, 200, ${(0.12 + faixa * 0.62) * (0.45 + (y / 74) * 0.55)})`;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  textura.refresh();
}

/** Hastes finas com espigas marrons, o broto do brejo. */
function tufoDeJunco(): Folha {
  const f = new Folha(30, 36);
  const hastes = [[5, 8, -4], [9, 4, -2], [13, 1, -1], [17, 3, 1], [21, 6, 2], [25, 11, 4], [11, 13, -3], [19, 14, 3]];
  for (const [x, topo, verga] of hastes) {
    const alto = 33 - topo;
    for (let n = 0; n < alto; n++) {
      const t = n / alto;
      const px = 15 + (x - 15) * (0.45 + t * 0.55) + (verga * t * t) / 2;
      f.caixa(px, 33 - n, t < 0.5 ? 2 : 1, 1, t > 0.7 ? '#f4e07a' : t > 0.35 ? '#c0ab48' : '#85803c');
    }
    const px = Math.round(15 + (x - 15) + verga / 2);
    f.caixa(px - 1, topo, 3, 7, '#a0643c');
    f.caixa(px - 1, topo, 1, 7, '#c98a54');
    f.caixa(px + 1, topo + 1, 1, 6, '#6e412c');
  }
  f.tufo(15, 32, 11, 4, ['#f4e07a', '#c9b14c', '#968a3e', '#5f5c34'], 21);
  f.contornar();
  return f;
}

/** Lança com fita perto da ponta. */
function lanca(comprimento: number, aco: Tons, fita: string, ponta: number): Folha {
  const f = new Folha(comprimento + 4, ponta * 2 + 5);
  const meio = Math.floor(f.altura / 2);
  const cabo = comprimento - ponta * 2;
  f.caixa(2, meio - 1, cabo, 1, MADEIRA[0]);
  f.caixa(2, meio, cabo, 1, MADEIRA[1]);
  f.caixa(2, meio + 1, cabo, 1, MADEIRA[3]);
  for (let i = 0; i < ponta * 2; i++) {
    const t = i / (ponta * 2);
    const meia = Math.round(ponta * 0.75 * (t < 0.3 ? 0.4 + t * 2 : (1 - t) * 1.43));
    for (let g = -meia; g <= meia; g++) f.ponto(cabo + 2 + i, meio + g, aco[g < 0 ? 0 : g === 0 ? 1 : 2]);
  }
  f.caixa(cabo - 1, meio - 2, 3, 5, fita);
  for (let i = 0; i < ponta; i++) f.caixa(cabo - 1 - i * 0.4, meio + 2 + i * 0.6, 2, 1, fita);
  f.contornar();
  return f;
}

/** Tronco com aros de ferro, a arma do Couraçado. */
function marreta(): Folha {
  const f = new Folha(44, 20);
  f.membro(3, 10, 24, 10, 1.5, 1.8, MADEIRA);
  f.membro(26, 10, 38, 10, 6, 7, ['#c48f62', '#98694a', '#70493a', '#4a302c']);
  for (const x of [25, 36]) {
    f.caixa(x, 3, 3, 14, PEDRA[1]);
    f.caixa(x, 3, 3, 2, PEDRA[0]);
    f.caixa(x, 14, 3, 3, PEDRA[3]);
  }
  f.contornar();
  return f;
}
