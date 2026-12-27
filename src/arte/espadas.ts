/**
 * As espadas de Ren. O tipo de dano manda na silhueta: corte é katana comprida e estreita, perfuração é
 * espada reta de dois fios e esmagamento é uma placa larguíssima. A raridade muda tamanho, cabo e luz,
 * nunca a silhueta. O cabo fica à esquerda e o fio, embaixo.
 */
import type Phaser from 'phaser';
import type { IdArma } from '../dados/armas';
import { acaso, Folha, type Tons } from './pincel';

/** Espaço em volta para o brilho e os raios. */
const MARGEM = 7;
export const QUADROS_DO_EFEITO = 12;
export const QUADROS_DA_MARCA = 12;
const LADO_DA_MARCA = 64;

interface Cabo {
  fita: [string, string];
  metal: Tons;
  comprimento: number;
  guarda: 'tsuba' | 'cruz' | 'garra' | 'coroa' | 'asa' | 'bloco' | 'dragao' | 'lua';
  gema?: string;
  /** Escama clara, média e escura, e olho do dragão. */
  dragao?: [string, string, string, string];
}

interface Lamina {
  comprimento: number;
  largura: number;
  /** Fio, claro, médio e escuro. */
  tons: Tons;
  /** Curva da katana: quanto as pontas do cabo e da lâmina sobem em relação ao meio da espada. */
  arco?: number;
  runas?: string;
  sulco?: string;
  forma?: 'cutelo' | 'remo' | 'sino' | 'luaCheia';
}

interface Efeito {
  jeito: 'brilho' | 'runas' | 'raios';
  cor: string;
  clara: string;
  aura?: string;
}

type Particula = 'lasca' | 'folha' | 'raio' | 'gota' | 'bolha' | 'lua' | 'chama' | 'petala' | 'pedra' | 'nota';

interface Marca {
  /** Riscos (em graus), estrela de estocada (pontas) ou anel de pancada (quantos). */
  riscos?: number[];
  pontas?: number;
  aneis?: number;
  particula: Particula;
  quantas: number;
  cor: string;
  clara: string;
}

export interface VisualDaArma {
  corpo: 'curva' | 'reta' | 'larga';
  lamina: Lamina;
  cabo: Cabo;
  efeito?: Efeito;
  marca: Marca;
  /** Cor do rastro do golpe. */
  rastro: number;
}

const OURO: Tons = ['#fff2b0', '#f0c050', '#b07c2c', '#6c4420'];
const LATAO: Tons = ['#f0d890', '#c89c50', '#8c6434', '#583c28'];
const PRATA: Tons = ['#ffffff', '#c4d0e8', '#8494b8', '#4c5878'];

export const VISUAL: Record<IdArma, VisualDaArma> = {
  laminaCurvaComum: {
    corpo: 'curva',
    lamina: { comprimento: 27, largura: 2, tons: ['#ffffff', '#c8d4e8', '#8c9cbc', '#5c6c90'], arco: 2 },
    cabo: { fita: ['#3f7fd8', '#1e3a70'], metal: LATAO, comprimento: 9, guarda: 'tsuba' },
    marca: { riscos: [-35], particula: 'lasca', quantas: 2, cor: '#a8c4f0', clara: '#ffffff' },
    rastro: 0xffffff,
  },
  laminaCurvaIncomum: {
    corpo: 'curva',
    lamina: { comprimento: 28, largura: 2, tons: ['#f0fff4', '#98e8bc', '#48a07c', '#246454'], arco: 2.8 },
    cabo: { fita: ['#b07840', '#6c4028'], metal: LATAO, comprimento: 9, guarda: 'tsuba' },
    marca: { riscos: [-60], particula: 'folha', quantas: 2, cor: '#54b07c', clara: '#c8ffd8' },
    rastro: 0xa8f0c4,
  },
  laminaCurvaRara: {
    corpo: 'curva',
    lamina: { comprimento: 30, largura: 2, tons: ['#ffffff', '#ffec80', '#6478b8', '#343c70'], arco: 2.2 },
    cabo: { fita: ['#4c5cb0', '#282c64'], metal: OURO, comprimento: 9, guarda: 'tsuba', gema: '#ffe45c' },
    efeito: { jeito: 'brilho', cor: '#ffe45c', clara: '#ffffff' },
    marca: { riscos: [-50, -50], particula: 'raio', quantas: 2, cor: '#ffd23c', clara: '#fffbd0' },
    rastro: 0xffec90,
  },
  laminaCurvaEpica: {
    corpo: 'curva',
    lamina: { comprimento: 31, largura: 2, tons: ['#d8fff8', '#48d8cc', '#1c3c50', '#101c30'], arco: 2.3, runas: '#2c9ca4' },
    cabo: { fita: ['#2c8c94', '#143c50'], metal: PRATA, comprimento: 10, guarda: 'tsuba', gema: '#5cf0dc' },
    efeito: { jeito: 'runas', cor: '#3ce0d0', clara: '#d8fff8', aura: '#2cc0c4' },
    marca: { riscos: [-25], particula: 'gota', quantas: 3, cor: '#38b8c8', clara: '#d0fff8' },
    rastro: 0x7cf0e4,
  },
  laminaCurvaLendaria: {
    corpo: 'curva',
    lamina: { comprimento: 33, largura: 2, tons: ['#ffffff', '#ffd24c', '#c4d4f0', '#5c74b0'], arco: 2.4, runas: '#3c84e8' },
    cabo: { fita: ['#3c84e8', '#1c3c8c'], metal: OURO, comprimento: 10, guarda: 'tsuba', gema: '#58b8ff' },
    efeito: { jeito: 'runas', cor: '#ffe070', clara: '#ffffff', aura: '#ffb830' },
    marca: { riscos: [-20], particula: 'gota', quantas: 4, cor: '#ffc040', clara: '#fff8d0' },
    rastro: 0xffd860,
  },
  laminaCurvaMitica: {
    corpo: 'curva',
    lamina: { comprimento: 35, largura: 2, tons: ['#ffe8e0', '#ff3c48', '#48141f', '#1c0c14'], arco: 2.6, runas: '#c82838' },
    cabo: { fita: ['#50404c', '#201824'], metal: OURO, comprimento: 10, guarda: 'tsuba', dragao: ['#c05060', '#702c40', '#341424', '#ffe060'] },
    efeito: { jeito: 'raios', cor: '#ff5060', clara: '#ffe8e8', aura: '#ff2840' },
    marca: { riscos: [-45, 45], particula: 'raio', quantas: 2, cor: '#ff3848', clara: '#ffe0dc' },
    rastro: 0xff5058,
  },
  espadaRetaComum: {
    corpo: 'reta',
    lamina: { comprimento: 21, largura: 4, tons: ['#ffffff', '#ccd8ec', '#98a8c8', '#647498'], sulco: '#70819f' },
    cabo: { fita: ['#3a9a7a', '#22665a'], metal: LATAO, comprimento: 5, guarda: 'cruz' },
    marca: { pontas: 4, particula: 'lasca', quantas: 2, cor: '#a8c4f0', clara: '#ffffff' },
    rastro: 0xffffff,
  },
  espadaRetaIncomum: {
    corpo: 'reta',
    lamina: { comprimento: 23, largura: 4, tons: ['#f4ffd8', '#b8d874', '#78a848', '#466c34'], sulco: '#3c6c34' },
    cabo: { fita: ['#b8743c', '#7a4a2c'], metal: LATAO, comprimento: 5, guarda: 'garra' },
    marca: { pontas: 5, particula: 'bolha', quantas: 2, cor: '#8cc83c', clara: '#eaffb0' },
    rastro: 0xd0f080,
  },
  espadaRetaRara: {
    corpo: 'reta',
    lamina: { comprimento: 25, largura: 4, tons: ['#ffffff', '#b8d8ff', '#7ca8e4', '#4468a8'], sulco: '#3458a8', runas: '#ffffff' },
    cabo: { fita: ['#4c6cb8', '#263868'], metal: PRATA, comprimento: 5, guarda: 'coroa', gema: '#8cd0ff' },
    efeito: { jeito: 'brilho', cor: '#a8dcff', clara: '#ffffff' },
    marca: { pontas: 6, particula: 'lua', quantas: 2, cor: '#78b0f8', clara: '#f0f8ff' },
    rastro: 0xa8d4ff,
  },
  espadaRetaEpica: {
    corpo: 'reta',
    lamina: { comprimento: 27, largura: 5, tons: ['#ffd890', '#6c4850', '#4c3040', '#301c2c'], sulco: '#ff8c30', runas: '#fff0a0' },
    cabo: { fita: ['#743444', '#3c1828'], metal: ['#c8a8a8', '#846068', '#503844', '#30202c'], comprimento: 6, guarda: 'garra', gema: '#ff8c30' },
    efeito: { jeito: 'runas', cor: '#ff9030', clara: '#fff4b0', aura: '#ff6020' },
    marca: { pontas: 6, particula: 'chama', quantas: 3, cor: '#ff7c28', clara: '#fff0a0' },
    rastro: 0xffa050,
  },
  espadaRetaLendaria: {
    corpo: 'reta',
    lamina: { comprimento: 29, largura: 5, tons: ['#ffffff', '#ffd4dc', '#f090a8', '#a84c70'], sulco: '#d84878', runas: '#ffffff' },
    cabo: { fita: ['#e05c84', '#8c2c50'], metal: OURO, comprimento: 6, guarda: 'asa', gema: '#ff70a0' },
    efeito: { jeito: 'runas', cor: '#ffc0d0', clara: '#ffffff', aura: '#ff90a0' },
    marca: { pontas: 8, particula: 'petala', quantas: 3, cor: '#ff88a8', clara: '#fff0e0' },
    rastro: 0xffc8b0,
  },
  espadaRetaMitica: {
    corpo: 'reta',
    lamina: { comprimento: 31, largura: 5.4, tons: ['#ffffff', '#d8f4ff', '#88c8f0', '#3c78b8'], sulco: '#2888d8', runas: '#ffffff' },
    cabo: { fita: ['#6c5cd0', '#33286c'], metal: OURO, comprimento: 6, guarda: 'dragao', gema: '#58d8ff', dragao: ['#fff0b8', '#ecb040', '#9c6024', '#48e0ff'] },
    efeito: { jeito: 'raios', cor: '#58d0ff', clara: '#f0fcff', aura: '#ffb840' },
    marca: { pontas: 10, particula: 'raio', quantas: 3, cor: '#50c8ff', clara: '#ffffff' },
    rastro: 0xffe8a0,
  },
  espadaLargaIncomum: {
    corpo: 'larga',
    lamina: { comprimento: 25, largura: 13, tons: ['#f4fff8', '#b0ccbc', '#7c9c90', '#4c6c64'], forma: 'cutelo' },
    cabo: { fita: ['#5cac64', '#2f6440'], metal: LATAO, comprimento: 9, guarda: 'bloco' },
    marca: { aneis: 1, particula: 'pedra', quantas: 2, cor: '#a89878', clara: '#f4ecd8' },
    rastro: 0xf0ffe8,
  },
  espadaLargaEpica: {
    corpo: 'larga',
    lamina: { comprimento: 28, largura: 16, tons: ['#eafff4', '#58a490', '#2f6460', '#183840'], forma: 'remo', runas: '#b0ffe0' },
    cabo: { fita: ['#4c3c40', '#281e28'], metal: OURO, comprimento: 10, guarda: 'bloco', gema: '#b0ffe0' },
    efeito: { jeito: 'runas', cor: '#80f0c8', clara: '#f0fff8', aura: '#40b090' },
    marca: { aneis: 1, particula: 'gota', quantas: 3, cor: '#50b8a0', clara: '#e0fff4' },
    rastro: 0xa0f0d0,
  },
  espadaLargaLendaria: {
    corpo: 'larga',
    lamina: { comprimento: 30, largura: 19, tons: ['#fff0b0', '#c88c3c', '#6c4434', '#3c2428'], forma: 'sino', runas: '#ffe080' },
    cabo: { fita: ['#8c5cc8', '#48287c'], metal: OURO, comprimento: 10, guarda: 'bloco', gema: '#b888ff' },
    efeito: { jeito: 'runas', cor: '#ffe880', clara: '#ffffff', aura: '#d090ff' },
    marca: { aneis: 1, particula: 'nota', quantas: 2, cor: '#ffc848', clara: '#fff8d0' },
    rastro: 0xffe080,
  },
  laminaCurvaLunar: {
    corpo: 'curva',
    lamina: { comprimento: 34, largura: 2, tons: ['#ffffff', '#b88cff', '#2c1c50', '#140c28'], arco: 2.5, runas: '#8c58f0' },
    cabo: { fita: ['#5c4c94', '#1c1438'], metal: PRATA, comprimento: 10, guarda: 'lua', dragao: ['#c8b0f8', '#6c50b8', '#2c1c58', '#fff0a0'] },
    efeito: { jeito: 'raios', cor: '#a060ff', clara: '#f4e8ff', aura: '#7c3cf0' },
    marca: { riscos: [-20, -20, -20], particula: 'lua', quantas: 3, cor: '#9458f0', clara: '#f4e8ff' },
    rastro: 0xb488ff,
  },
  espadaRetaLunar: {
    corpo: 'reta',
    lamina: { comprimento: 32, largura: 5, tons: ['#ffffff', '#8878c0', '#3c3070', '#1c1440'], sulco: '#fff0a0', runas: '#ffffff' },
    cabo: { fita: ['#3c3070', '#1c1438'], metal: ['#fffbe0', '#f0dc98', '#b09048', '#6c5430'], comprimento: 6, guarda: 'lua', gema: '#c8a0ff' },
    efeito: { jeito: 'raios', cor: '#ffe890', clara: '#ffffff', aura: '#8c60f0' },
    marca: { pontas: 12, particula: 'lua', quantas: 3, cor: '#ffe078', clara: '#ffffff' },
    rastro: 0xfff0b0,
  },
  espadaLargaMitica: {
    corpo: 'larga',
    lamina: { comprimento: 33, largura: 20, tons: ['#f4ecff', '#7c64b8', '#3c2c68', '#1c1438'], forma: 'luaCheia', runas: '#c8a0ff' },
    cabo: { fita: ['#6c50b8', '#2c1c58'], metal: PRATA, comprimento: 10, guarda: 'dragao', gema: '#ffe890', dragao: ['#d8c8ff', '#8468cc', '#3c2874', '#ffe890'] },
    efeito: { jeito: 'raios', cor: '#b478ff', clara: '#fff8e0', aura: '#8c4cff' },
    marca: { aneis: 2, particula: 'lua', quantas: 4, cor: '#a064ff', clara: '#fff4c0' },
    rastro: 0xc8a0ff,
  },
};

export interface Medidas {
  largura: number;
  /** Onde a mão pega, de 0 a 1. */
  pega: number;
  /** Começo e fim da lâmina, em pixels a partir do canto. */
  lamina: [number, number];
  /** Quanto espaço ocupa ao lado de outra. */
  espessura: number;
}

const medidas = new Map<IdArma, Medidas>();
export const medidasDaArma = (id: IdArma): Medidas => medidas.get(id)!;

/** Cabeça de dragão: no fim do cabo da katana e em cada ponta da cruz da espada reta. */
const DRAGAOZINHO = [
  'HH........',
  '.HhLLL....',
  '.DMMkMLL..',
  'DDMMEMMML.',
  '.DMMRTRRT.',
  '..DMMMML..',
];

/**
 * Meio da lâmina: `t` vai da guarda (0) à ponta (1), e continua para trás pelo cabo. A curva é um arco só,
 * de ponta a ponta da espada, como numa katana de verdade (70 cm de lâmina para menos de 2 cm de curva).
 */
function meioDaLamina(l: Lamina, t: number): number {
  return -(l.arco ?? 0) * ((t - 0.2) / 0.8) ** 2;
}

/** Metade de cima e de baixo da lâmina em `t`, de 0 a 1. */
function perfil(corpo: VisualDaArma['corpo'], l: Lamina, t: number, i: number): [number, number] {
  const falta = l.comprimento - 1 - i;
  if (corpo === 'curva') {
    // Afina devagar e termina num bico curto, em que o fio sobe até as costas.
    const afina = 1 - 0.25 * t;
    return [afina, falta < 4 ? (falta / 2 - 1) * afina : afina];
  }
  if (corpo === 'reta') {
    const ponta = Math.min(1, (falta + 0.4) / (l.largura * 1.5));
    return [ponta, ponta];
  }
  if (l.forma === 'cutelo') return [t > 0.72 ? 1 - ((t - 0.72) / 0.28) * 1.5 : 1, 1];
  if (l.forma === 'remo') {
    const fim = falta < 7 ? Math.sqrt(1 - ((7 - falta) / 7.4) ** 2) : 1;
    const ombro = Math.min(1, 0.4 + i / 8);
    return [ombro * fim, ombro * fim];
  }
  if (l.forma === 'luaCheia') {
    // Estreita junto ao cabo e redonda na ponta, como uma lua presa na haste.
    const r = 0.36;
    const redondo = Math.sqrt(Math.max(0, 1 - ((t - (1 - r)) / r) ** 2));
    const haste = 0.5 - 0.1 * t;
    return [Math.max(redondo, t < 0.6 ? haste : 0), Math.max(redondo, t < 0.6 ? haste : 0)];
  }
  // Abre como um sino e fecha numa ponta curta e pesada.
  const boca = (0.68 + 0.32 * t ** 1.6) * Math.min(1, 0.3 + falta / 10);
  return [boca, boca];
}

function pintarLamina(f: Folha, x0: number, meio: number, corpo: VisualDaArma['corpo'], l: Lamina): void {
  const { comprimento: n, largura, tons } = l;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const centro = meio + meioDaLamina(l, t);
    const [cima, baixo] = perfil(corpo, l, t, i);
    const y0 = Math.round(centro - (cima * largura) / 2);
    // Na katana, contar as linhas em vez de arredondar os dois lados deixa o fio liso.
    const y1 = corpo === 'curva' ? y0 + Math.round(((cima + baixo) * largura) / 2) : Math.round(centro + (baixo * largura) / 2);
    for (let y = y0; y <= y1; y++) f.ponto(x0 + i, y, tons[tomDaLamina(corpo, l, i, y - y0, y1 - y)]);
    if (l.sulco && i > 0 && t < 0.78) f.ponto(x0 + i, centro, l.sulco);
  }
  if (l.forma === 'cutelo') {
    // Furo redondo de pendurar e rebites junto do cabo.
    const x = x0 + Math.round(n * 0.66);
    f.membro(x, meio - 2, x, meio - 2, 1.4, 1.4, ['#241c2c']);
    for (const s of [-3, 1]) f.caixa(x0 + 4, meio + s, 1, 1, tons[0]);
  }
  if (l.runas) for (const [x, y] of runas(l, x0, meio)) f.ponto(x, y, l.runas);
  if (l.forma === 'luaCheia') {
    // A lua, com as manchas dela.
    const x = x0 + n * 0.64;
    f.membro(x, meio, x, meio, 6.4, 6.4, ['#fffbe0', '#fff0b0', '#e8cc80', '#b89850']);
    for (const [dx, dy, r] of [[-2, 1, 1.5], [2, -2, 1.1], [1, 3, 0.9]]) f.membro(x + dx, meio + dy, x + dx, meio + dy, r, r, ['#d8b868']);
  }
}

/** `acima` e `abaixo`: pixels até as costas e até o fio. */
function tomDaLamina(corpo: VisualDaArma['corpo'], l: Lamina, i: number, acima: number, abaixo: number): number {
  if (corpo === 'curva') {
    // Costas escuras, aço e a linha da têmpera, que ondula de leve junto do fio.
    if (abaixo === 0) return 0;
    if (acima === 0) return 3;
    if (abaixo === 1) return i % 9 < 6 ? 1 : 0;
    return 2;
  }
  // Dois fios iguais e uma face clara e outra escura.
  if (corpo === 'reta') return acima === 0 || abaixo === 0 ? 0 : acima < abaixo ? 1 : 2;
  const falta = l.comprimento - 1 - i;
  if (abaixo < 2) return 0;
  if (abaixo < 4) return 1;
  if (abaixo === 4 || acima === 2) return 3;
  if (acima < 2) return acima === 0 ? 1 : 2;
  if (l.forma === 'sino' && (falta === 10 || falta === 12)) return 0;
  if (l.forma === 'remo' && Math.abs(acima - abaixo) < 2) return 1;
  return 2;
}

/** Sinais gravados no meio da lâmina; nas estreitas, só um tracejado. */
function runas(l: Lamina, x0: number, meio: number): [number, number][] {
  const pontos: [number, number][] = [];
  const formas = l.largura < 9 ? [[[0, 0], [1, 0], [2, 0]]] : [[[0, -2], [0, -1], [0, 0], [1, 1], [2, 2]], [[0, 0], [1, -1], [2, -2], [1, 1], [2, 2]], [[0, -2], [1, -1], [2, 0], [1, 1], [0, 2]]];
  const inicio = l.forma ? 0.24 : 0.12;
  const quantas = l.forma ? 3 : 5;
  for (let k = 0; k < quantas; k++) {
    const t = inicio + k * ((0.8 - inicio) / quantas);
    const x = Math.round(x0 + t * l.comprimento);
    for (const [dx, dy] of formas[k % formas.length]) pontos.push([x + dx, Math.round(meio + meioDaLamina(l, t)) + dy]);
  }
  return pontos;
}

function pintarCabo(f: Folha, x0: number, meio: number, c: Cabo, corpo: VisualDaArma['corpo'], l: Lamina): void {
  const alto = corpo === 'larga' ? 4 : 3;
  // O cabo da katana acompanha a curva da lâmina.
  const sobe = (i: number) => Math.round(meioDaLamina(l, (i - c.comprimento - 2) / l.comprimento));
  const y = meio - Math.floor(alto / 2);
  for (let i = 0; i < c.comprimento; i++) {
    for (let j = 0; j < alto; j++) f.ponto(x0 + i, y + j + sobe(i), corpo === 'curva' ? trancado(c, i, j) : c.fita[(i + j) % 3 === 0 ? 1 : 0]);
  }
  // Pomo: tampa rente na katana, bola na reta, bloco pesado na larga.
  if (corpo === 'curva') {
    if (c.dragao) f.mapa(x0 - 9, y - 2 + sobe(0), DRAGAOZINHO.map((linha) => [...linha].reverse().join('')), tintaDoDragao(c.dragao));
    else f.caixa(x0 - 2, y + sobe(0), 2, alto, c.metal[1]);
  }
  else f.membro(x0 - 1, meio, x0 - 1, meio, corpo === 'larga' ? 2.8 : 1.9, corpo === 'larga' ? 2.8 : 1.9, c.metal);
  if (c.gema && corpo !== 'curva') f.caixa(x0 - 2, meio - 1, 2, 2, c.gema);
  const g = x0 + c.comprimento;
  meio += sobe(c.comprimento);
  const m = c.metal;
  switch (c.guarda) {
    case 'tsuba':
      // Guarda pequena e redonda, vista de lado, e o colar de metal que prende a lâmina.
      f.caixa(g, meio - 2, 2, 6, m[1]);
      f.caixa(g, meio - 2, 1, 6, m[0]);
      f.ponto(g + 1, meio + 3, m[2]);
      f.caixa(g + 2, meio - 1, 2, 3, m[1]);
      f.caixa(g + 2, meio - 1, 2, 1, m[2]);
      break;
    case 'cruz':
      f.caixa(g, meio - 5, 2, 11, m[1]);
      f.caixa(g - 1, meio - 6, 3, 2, m[0]);
      f.caixa(g - 1, meio + 5, 3, 2, m[2]);
      break;
    case 'bloco': {
      // Travessa grossa, da largura da lâmina.
      const h = Math.round(l.largura / 2) + 1;
      f.caixa(g - 1, meio - h, 4, h * 2 + 1, m[1]);
      f.caixa(g - 1, meio - h, 1, h * 2 + 1, m[0]);
      f.caixa(g + 2, meio - h, 1, h * 2 + 1, m[2]);
      f.caixa(g - 1, meio - h, 4, 2, m[0]);
      f.caixa(g - 1, meio + h - 1, 4, 2, m[2]);
      if (c.gema) f.membro(g, meio, g, meio, 2.6, 2.6, m);
      break;
    }
    case 'garra':
      // Duas garras curvas que abraçam o começo da lâmina.
      for (const s of [-1, 1]) {
        f.membro(g, meio + s * 2, g + 1, meio + s * 4, 1.3, 1.2, m);
        f.membro(g + 1, meio + s * 4, g + 5, meio + s * 5, 1.1, 0.5, m);
      }
      f.membro(g + 1, meio, g + 1, meio, 2.4, 2.4, m);
      break;
    case 'coroa':
      for (const s of [-1, 1]) {
        f.membro(g, meio + s, g - 1, meio + s * 5, 1.2, 0.9, m);
        f.membro(g - 1, meio + s * 5, g - 3, meio + s * 4, 0.8, 0.5, m);
        
      }
      f.membro(g + 1, meio, g + 1, meio, 2.6, 2.6, m);
      break;
    case 'asa':
      // Asas abertas, pena por pena.
      for (const s of [-1, 1]) {
        for (const [dx, dy, ex, ey] of [[1, 2, 4, 8], [0, 2, 0, 7], [-1, 1, -3, 5]]) {
          f.membro(g + dx, meio + s * dy, g + ex, meio + s * ey, 1.3, 0.5, s < 0 ? m : m.slice(1));
        }
      }
      f.membro(g + 1, meio, g + 1, meio, 2.6, 2.6, m);
      break;
    case 'lua':
      // Meia-lua que abraça a lâmina, com as pontas para a frente.
      for (let a = 0.25; a < Math.PI - 0.25; a += 0.1) {
        const r = corpo === 'curva' ? 5 : 8;
        const grossa = Math.sin(a) ** 2 * 1.7 + 0.4;
        const [px, py] = [g + 6 - Math.sin(a) * r, meio + Math.cos(a) * r];
        f.membro(px, py, px, py, grossa, grossa, m);
      }
      break;
    case 'dragao':
      for (const s of [-1, 1]) {
        f.membro(g, meio + s * 2, g - 2, meio + s * 4, 1.5, 1.5, c.dragao!);
        const topo = s < 0 ? meio - 9 : meio + 4;
        f.mapa(g - 4, topo, s < 0 ? DRAGAOZINHO : [...DRAGAOZINHO].reverse(), tintaDoDragao(c.dragao!));
      }
      f.membro(g + 1, meio, g + 1, meio, 2.4, 2.4, m);
      break;
  }
  if (c.gema) {
    f.membro(g + 1, meio, g + 1, meio, 1.5, 1.5, [c.gema]);
    f.ponto(g, meio - 1, '#ffffff');
  }
}

/** Fita cruzada sobre o couro claro: aparecem losangos no meio do cabo. */
function trancado(c: Cabo, i: number, j: number): string {
  if (j === 1) return i % 4 === 1 || i % 4 === 2 ? c.metal[0] : c.fita[0];
  return c.fita[i % 4 === 3 || i % 4 === 0 ? 0 : 1];
}

function tintaDoDragao([L, M, D, E]: NonNullable<Cabo['dragao']>): Record<string, string> {
  return { L, M, D, E, H: '#fff0d0', h: '#b89070', k: '#1c1018', R: '#5c1420', T: '#fffdf0' };
}

function desenhar(v: VisualDaArma): { folha: Folha; x0: number; fim: number; meio: number; pega: number } {
  const { cabo, lamina } = v;
  const alto = Math.max(lamina.largura / 2 + (lamina.arco ?? 0) + 2, 13);
  const meio = Math.ceil(alto) + MARGEM;
  const inicio = MARGEM + (v.corpo === 'curva' && cabo.dragao ? 10 : 3);
  const g = inicio + cabo.comprimento;
  const x0 = g + 2;
  const fim = x0 + lamina.comprimento;
  const folha = new Folha(fim + MARGEM, meio * 2 + 1);
  pintarLamina(folha, x0, meio, v.corpo, lamina);
  pintarCabo(folha, inicio, meio, cabo, v.corpo, lamina);
  folha.contornar();
  return { folha, x0, fim, meio, pega: inicio + cabo.comprimento * (v.corpo === 'larga' ? 0.6 : 0.7) };
}

/** Halo em volta do desenho: fino nas estreitas, para não engordar a lâmina. */
function aura(folha: Folha, cor: string, raio: number): Folha {
  const f = new Folha(folha.largura, folha.altura);
  for (let y = 0; y < f.altura; y++) {
    for (let x = 0; x < f.largura; x++) {
      if (folha.cheio(x, y)) continue;
      let perto = false;
      for (let dy = -2; dy <= 2 && !perto; dy++) {
        for (let dx = -2; dx <= 2 && !perto; dx++) perto = Math.abs(dx) + Math.abs(dy) <= raio && folha.cheio(x + dx, y + dy);
      }
      if (perto) f.ponto(x, y, cor);
    }
  }
  return f;
}

function quadroDoEfeito(v: VisualDaArma, { folha, x0, meio }: ReturnType<typeof desenhar>, i: number): Folha {
  const f = new Folha(folha.largura, folha.altura);
  const { jeito, cor, clara } = v.efeito!;
  const { lamina } = v;
  const n = lamina.comprimento;
  const em = (t: number): [number, number] => [x0 + t * n, meio + meioDaLamina(lamina, t)];
  // Reflexo inclinado que corre do cabo à ponta, sem sair do metal.
  const passa = (i + 0.5) / QUADROS_DO_EFEITO;
  if (jeito !== 'raios') {
    for (let y = 0; y < f.altura; y++) {
      const x = Math.round(x0 + passa * n - (y - meio) * 0.5);
      for (const [dx, c] of [[0, clara], [1, clara], [-2, cor]] as const) if (x + dx > x0 && folha.cheio(x + dx, y) && folha.cheio(x + dx, y - 1) && folha.cheio(x + dx, y + 1)) f.ponto(x + dx, y, c);
    }
  }
  if (jeito === 'brilho') return f;
  // As runas acendem uma depois da outra.
  if (lamina.runas) {
    for (const [x, y] of runas(lamina, x0, meio)) {
      const longe = Math.abs((x - x0) / n - passa);
      if (longe < 0.3) f.ponto(x, y, longe < 0.14 ? clara : cor);
    }
  }
  if (jeito === 'runas') return f;
  const sorte = acaso(Math.floor(i / 2) * 17 + n);
  const raio = (de: number, ate: number, afasta: number, passos: number) => {
    let [px, py] = em(de);
    for (let k = 1; k <= passos; k++) {
      const [ex, ey] = em(de + ((ate - de) * k) / passos);
      const y = k === passos ? ey : ey + (k % 2 ? -1 : 1) * (1 + sorte() * afasta);
      if (v.corpo !== 'curva') f.membro(px, py, ex, y, 1.1, 1.1, [cor]);
      f.membro(px, py, ex, y, 0.5, 0.5, [clara]);
      [px, py] = [ex, y];
    }
  };
  // Uma descarga comprida percorre a lâmina; faíscas menores escapam para os lados.
  const de = Math.max(0, passa - 0.45);
  raio(de, Math.min(1, passa + 0.25), 1.6, 5);
  for (let k = 0; k < 2; k++) {
    const t = 0.15 + sorte() * 0.75;
    const [x, y] = em(t);
    const lado = sorte() < 0.5 ? -1 : 1;
    const meioX = x + 2 + sorte() * 3;
    const y1 = y + lado * (lamina.largura / 2 + 2);
    f.membro(x, y, meioX, y1, 0.8, 0.6, [cor]);
    f.membro(meioX, y1, meioX - 2, y1 + lado * 3, 0.6, 0.5, [clara]);
  }
  return f;
}

const DESENHO_DA_PARTICULA: Record<Particula, string[]> = {
  lasca: ['.a', 'ab', 'b.'],
  folha: ['..bb', '.aab', 'aaa.', 'a...'],
  raio: ['..bb', '.bb.', 'bbb.', '.ab.', 'ab..', 'a...'],
  gota: ['.b.', 'bba', 'baa', '.a.'],
  bolha: ['.aa.', 'ab.a', 'a..a', '.aa.'],
  lua: ['.bb.', 'bb..', 'ba..', 'aa..', '.aa.'],
  chama: ['.a..', '.ab.', 'abba', 'abba', '.aa.'],
  petala: ['.bb', 'bba', 'aa.'],
  pedra: ['.bb.', 'baaa', 'aaaa'],
  nota: ['..bb', '..b.', '..b.', 'aab.', 'aa..'],
};

/** Uma marca diferente para cada espada, no corpo de quem levou o golpe. */
function quadroDaMarca(m: Marca, i: number, semente: number): Folha {
  const f = new Folha(LADO_DA_MARCA, LADO_DA_MARCA);
  const c = LADO_DA_MARCA / 2;
  const t = i / (QUADROS_DA_MARCA - 1);
  const some = 1 - t;
  const sorte = acaso(semente + 3);
  m.riscos?.forEach((graus, k) => {
    const a = (graus * Math.PI) / 180;
    // Riscos iguais ficam lado a lado, como uma garra.
    const iguais = m.riscos!.every((g) => g === graus);
    const desvio = iguais ? (k - (m.riscos!.length - 1) / 2) * 6 : 0;
    const comeca = -1 + Math.max(0, t - 0.35) * 2.6;
    const acaba = Math.min(1, -0.3 + (t + 0.12) * 4 - (iguais ? 0 : k * 0.35));
    for (let s = comeca; s <= acaba; s += 0.025) {
      const longe = s * 16;
      const curva = (1 - s * s) * 4 - 2 + desvio;
      const x = c + Math.cos(a) * longe - Math.sin(a) * curva;
      const y = c + Math.sin(a) * longe + Math.cos(a) * curva;
      const g = (1 - s * s) * 1.3 * (0.45 + some * 0.55);
      f.membro(x, y, x, y, g + 0.4, g + 0.4, [m.cor]);
    }
    for (let s = comeca; s <= acaba; s += 0.025) {
      const longe = s * 16;
      const curva = (1 - s * s) * 4 - 2 + desvio;
      const g = (1 - s * s) * 0.9 * some;
      if (g > 0.3) f.membro(c + Math.cos(a) * longe - Math.sin(a) * curva, c + Math.sin(a) * longe + Math.cos(a) * curva, c + Math.cos(a) * longe - Math.sin(a) * curva, c + Math.sin(a) * longe + Math.cos(a) * curva, g, g, [m.clara]);
    }
  });
  if (m.pontas) {
    for (let k = 0; k < m.pontas; k++) {
      const a = (k / m.pontas) * Math.PI * 2 + 0.2;
      const comprido = k % 2 ? 0.6 : 1;
      const r0 = t * 10 * comprido;
      const r1 = (5 + t * 10) * comprido;
      f.membro(c + Math.cos(a) * r0, c + Math.sin(a) * r0, c + Math.cos(a) * r1, c + Math.sin(a) * r1, 1.3 * some + 0.4, 0.4, [m.cor]);
      if (t < 0.8) f.membro(c + Math.cos(a) * r0, c + Math.sin(a) * r0, c + Math.cos(a) * r1 * 0.85, c + Math.sin(a) * r1 * 0.85, 0.6 * some + 0.3, 0.3, [m.clara]);
    }
    if (t < 0.5) f.membro(c, c, c, c, 3 * (1 - t), 3 * (1 - t), [m.clara]);
  }
  for (let k = 0; k < (m.aneis ?? 0); k++) {
    const r = t * 15 + 4;
    const grossura = 1.4 * some + 0.5;
    for (let a = 0; a < Math.PI * 2; a += 0.05) {
      const x = c + Math.cos(a) * r;
      const y = c + 6 + Math.sin(a) * r * 0.62;
      f.membro(x, y, x, y, Math.max(0.6, grossura / 2 + 0.4), Math.max(0.6, grossura / 2 + 0.4), [k % 2 ? m.clara : m.cor]);
      if (grossura > 1.4) f.ponto(x, y - 1, m.clara);
    }
  }
  if (m.aneis && t < 0.4) f.membro(c, c + 4, c, c + 4, 3 * some, 3 * some, [m.clara]);
  for (let k = 0; k < m.quantas; k++) {
    const a = (k / m.quantas) * Math.PI * 2 + sorte() * 0.9;
    const longe = 4 + t * (9 + sorte() * 5);
    const cai = m.particula === 'gota' || m.particula === 'pedra' ? t * t * 9 : m.particula === 'chama' || m.particula === 'bolha' ? -t * 8 : 0;
    if (t < 0.1 || (t > 0.85 && k % 2)) continue;
    const mapa = DESENHO_DA_PARTICULA[m.particula];
    f.mapa(Math.round(c + Math.cos(a) * longe - 2), Math.round(c + Math.sin(a) * longe * 0.8 + cai - 2), mapa, { a: m.cor, b: m.clara });
  }
  return f;
}

export function criarEspadas(cena: Phaser.Scene): void {
  (Object.keys(VISUAL) as IdArma[]).forEach((id, n) => {
    const v = VISUAL[id];
    const pronta = desenhar(v);
    const { folha, x0, fim, pega } = pronta;
    folha.registrar(cena, `espada_${id}`);
    // Nos menus vai sem a margem do brilho.
    folha.aparar().registrar(cena, `arma_${id}`);
    medidas.set(id, { largura: folha.largura, pega: pega / folha.largura, lamina: [x0, fim], espessura: v.lamina.largura + (v.corpo === 'larga' ? 2 : 5) });
    if (v.efeito) {
      for (let i = 0; i < QUADROS_DO_EFEITO; i++) quadroDoEfeito(v, pronta, i).registrar(cena, `efeito_${id}_${i}`);
      if (v.efeito.aura) {
        aura(folha, v.efeito.aura, v.corpo === 'larga' ? 2 : 1).registrar(cena, `aura_${id}`);
        const solta = new Folha(5, 6);
        solta.mapa(0, 0, DESENHO_DA_PARTICULA[v.marca.particula], { a: v.marca.cor, b: v.marca.clara });
        solta.registrar(cena, `solta_${id}`);
      }
    }
    for (let i = 0; i < QUADROS_DA_MARCA; i++) quadroDaMarca(v.marca, i, n).registrar(cena, `marca_${id}_${i}`);
  });
}
