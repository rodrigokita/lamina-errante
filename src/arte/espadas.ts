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
  guarda: 'tsuba' | 'onda' | 'cruz' | 'garra' | 'coroa' | 'asa' | 'bloco' | 'dragao';
  gema?: string;
  /** Cordão pendurado no pomo. */
  borla?: string;
  /** Escama clara, média e escura, e olho do dragão. */
  dragao?: [string, string, string, string];
}

interface Lamina {
  comprimento: number;
  largura: number;
  /** Fio, claro, médio e escuro. */
  tons: Tons;
  /** Quanto a ponta sobe. */
  arco?: number;
  runas?: string;
  sulco?: string;
  forma?: 'cutelo' | 'remo' | 'sino';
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
    lamina: { comprimento: 42, largura: 3, tons: ['#ffffff', '#c8d4e8', '#8c9cbc', '#5c6c90'], arco: 5 },
    cabo: { fita: ['#3f7fd8', '#1e3a70'], metal: LATAO, comprimento: 11, guarda: 'tsuba' },
    marca: { riscos: [-35], particula: 'lasca', quantas: 4, cor: '#a8c4f0', clara: '#ffffff' },
    rastro: 0xffffff,
  },
  laminaCurvaIncomum: {
    corpo: 'curva',
    lamina: { comprimento: 45, largura: 3, tons: ['#f0fff4', '#98e8bc', '#48a07c', '#246454'], arco: 10 },
    cabo: { fita: ['#b07840', '#6c4028'], metal: LATAO, comprimento: 11, guarda: 'tsuba', borla: '#54b08c' },
    marca: { riscos: [-60], particula: 'folha', quantas: 6, cor: '#54b07c', clara: '#c8ffd8' },
    rastro: 0xa8f0c4,
  },
  laminaCurvaRara: {
    corpo: 'curva',
    lamina: { comprimento: 49, largura: 3, tons: ['#ffffff', '#ffec80', '#6478b8', '#343c70'], arco: 7 },
    cabo: { fita: ['#4c5cb0', '#282c64'], metal: OURO, comprimento: 12, guarda: 'tsuba', gema: '#ffe45c', borla: '#ffd23c' },
    efeito: { jeito: 'brilho', cor: '#ffe45c', clara: '#ffffff' },
    marca: { riscos: [-50, -50, -50], particula: 'raio', quantas: 3, cor: '#ffd23c', clara: '#fffbd0' },
    rastro: 0xffec90,
  },
  laminaCurvaEpica: {
    corpo: 'curva',
    lamina: { comprimento: 54, largura: 3.2, tons: ['#d8fff8', '#48d8cc', '#1c3c50', '#101c30'], arco: 8, runas: '#2c9ca4' },
    cabo: { fita: ['#2c8c94', '#143c50'], metal: PRATA, comprimento: 13, guarda: 'onda', gema: '#5cf0dc', borla: '#3ce0d0' },
    efeito: { jeito: 'runas', cor: '#3ce0d0', clara: '#d8fff8', aura: '#2cc0c4' },
    marca: { riscos: [-25, 155], particula: 'gota', quantas: 9, cor: '#38b8c8', clara: '#d0fff8' },
    rastro: 0x7cf0e4,
  },
  laminaCurvaLendaria: {
    corpo: 'curva',
    lamina: { comprimento: 59, largura: 3.6, tons: ['#ffffff', '#ffd24c', '#c4d4f0', '#5c74b0'], arco: 9, runas: '#3c84e8' },
    cabo: { fita: ['#3c84e8', '#1c3c8c'], metal: OURO, comprimento: 14, guarda: 'onda', gema: '#58b8ff', borla: '#ffc040' },
    efeito: { jeito: 'runas', cor: '#ffe070', clara: '#ffffff', aura: '#ffb830' },
    marca: { riscos: [-20, 200, 90], particula: 'gota', quantas: 12, cor: '#ffc040', clara: '#fff8d0' },
    rastro: 0xffd860,
  },
  laminaCurvaMitica: {
    corpo: 'curva',
    lamina: { comprimento: 64, largura: 4, tons: ['#ffe8e0', '#ff3c48', '#48141f', '#1c0c14'], arco: 10, runas: '#c82838' },
    cabo: { fita: ['#50404c', '#201824'], metal: OURO, comprimento: 14, guarda: 'dragao', dragao: ['#c05060', '#702c40', '#341424', '#ffe060'], borla: '#ff3848' },
    efeito: { jeito: 'raios', cor: '#ff5060', clara: '#ffe8e8', aura: '#ff2840' },
    marca: { riscos: [-45, 45, 0], particula: 'raio', quantas: 7, cor: '#ff3848', clara: '#ffe0dc' },
    rastro: 0xff5058,
  },
  espadaRetaComum: {
    corpo: 'reta',
    lamina: { comprimento: 33, largura: 5, tons: ['#ffffff', '#ccd8ec', '#98a8c8', '#647498'], sulco: '#70819f' },
    cabo: { fita: ['#3a9a7a', '#22665a'], metal: LATAO, comprimento: 7, guarda: 'cruz' },
    marca: { pontas: 4, particula: 'lasca', quantas: 3, cor: '#a8c4f0', clara: '#ffffff' },
    rastro: 0xffffff,
  },
  espadaRetaIncomum: {
    corpo: 'reta',
    lamina: { comprimento: 36, largura: 5, tons: ['#f4ffd8', '#b8d874', '#78a848', '#466c34'], sulco: '#3c6c34' },
    cabo: { fita: ['#b8743c', '#7a4a2c'], metal: LATAO, comprimento: 7, guarda: 'garra' },
    marca: { pontas: 5, particula: 'bolha', quantas: 7, cor: '#8cc83c', clara: '#eaffb0' },
    rastro: 0xd0f080,
  },
  espadaRetaRara: {
    corpo: 'reta',
    lamina: { comprimento: 41, largura: 5, tons: ['#ffffff', '#b8d8ff', '#7ca8e4', '#4468a8'], sulco: '#3458a8', runas: '#ffffff' },
    cabo: { fita: ['#4c6cb8', '#263868'], metal: PRATA, comprimento: 8, guarda: 'coroa', gema: '#8cd0ff' },
    efeito: { jeito: 'brilho', cor: '#a8dcff', clara: '#ffffff' },
    marca: { pontas: 6, particula: 'lua', quantas: 4, cor: '#78b0f8', clara: '#f0f8ff' },
    rastro: 0xa8d4ff,
  },
  espadaRetaEpica: {
    corpo: 'reta',
    lamina: { comprimento: 45, largura: 6, tons: ['#ffd890', '#6c4850', '#4c3040', '#301c2c'], sulco: '#ff8c30', runas: '#fff0a0' },
    cabo: { fita: ['#743444', '#3c1828'], metal: ['#c8a8a8', '#846068', '#503844', '#30202c'], comprimento: 8, guarda: 'garra', gema: '#ff8c30' },
    efeito: { jeito: 'runas', cor: '#ff9030', clara: '#fff4b0', aura: '#ff6020' },
    marca: { pontas: 6, particula: 'chama', quantas: 8, cor: '#ff7c28', clara: '#fff0a0' },
    rastro: 0xffa050,
  },
  espadaRetaLendaria: {
    corpo: 'reta',
    lamina: { comprimento: 50, largura: 6, tons: ['#ffffff', '#ffd4dc', '#f090a8', '#a84c70'], sulco: '#d84878', runas: '#ffffff' },
    cabo: { fita: ['#e05c84', '#8c2c50'], metal: OURO, comprimento: 9, guarda: 'asa', gema: '#ff70a0' },
    efeito: { jeito: 'runas', cor: '#ffc0d0', clara: '#ffffff', aura: '#ff90a0' },
    marca: { pontas: 8, particula: 'petala', quantas: 10, cor: '#ff88a8', clara: '#fff0e0' },
    rastro: 0xffc8b0,
  },
  espadaRetaMitica: {
    corpo: 'reta',
    lamina: { comprimento: 54, largura: 6.4, tons: ['#ffffff', '#d8f4ff', '#88c8f0', '#3c78b8'], sulco: '#2888d8', runas: '#ffffff' },
    cabo: { fita: ['#6c5cd0', '#33286c'], metal: OURO, comprimento: 10, guarda: 'dragao', gema: '#58d8ff', dragao: ['#fff0b8', '#ecb040', '#9c6024', '#48e0ff'] },
    efeito: { jeito: 'raios', cor: '#58d0ff', clara: '#f0fcff', aura: '#ffb840' },
    marca: { pontas: 10, particula: 'raio', quantas: 8, cor: '#50c8ff', clara: '#ffffff' },
    rastro: 0xffe8a0,
  },
  espadaLargaIncomum: {
    corpo: 'larga',
    lamina: { comprimento: 36, largura: 18, tons: ['#f4fff8', '#b0ccbc', '#7c9c90', '#4c6c64'], forma: 'cutelo' },
    cabo: { fita: ['#5cac64', '#2f6440'], metal: LATAO, comprimento: 14, guarda: 'bloco' },
    marca: { aneis: 1, particula: 'pedra', quantas: 6, cor: '#a89878', clara: '#f4ecd8' },
    rastro: 0xf0ffe8,
  },
  espadaLargaEpica: {
    corpo: 'larga',
    lamina: { comprimento: 42, largura: 23, tons: ['#eafff4', '#58a490', '#2f6460', '#183840'], forma: 'remo', runas: '#b0ffe0' },
    cabo: { fita: ['#4c3c40', '#281e28'], metal: OURO, comprimento: 16, guarda: 'bloco', gema: '#b0ffe0' },
    efeito: { jeito: 'runas', cor: '#80f0c8', clara: '#f0fff8', aura: '#40b090' },
    marca: { aneis: 2, particula: 'gota', quantas: 10, cor: '#50b8a0', clara: '#e0fff4' },
    rastro: 0xa0f0d0,
  },
  espadaLargaLendaria: {
    corpo: 'larga',
    lamina: { comprimento: 45, largura: 28, tons: ['#fff0b0', '#c88c3c', '#6c4434', '#3c2428'], forma: 'sino', runas: '#ffe080' },
    cabo: { fita: ['#8c5cc8', '#48287c'], metal: OURO, comprimento: 16, guarda: 'bloco', gema: '#b888ff' },
    efeito: { jeito: 'runas', cor: '#ffe880', clara: '#ffffff', aura: '#d090ff' },
    marca: { aneis: 3, particula: 'nota', quantas: 6, cor: '#ffc848', clara: '#fff8d0' },
    rastro: 0xffe080,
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

/** Cabeça de dragão de perfil: a katana sai da boca. */
const DRAGAO = [
  'HH................',
  '.HHh..............',
  '..HHhLL...........',
  'HH.hLMMLLL........',
  '.HHLMMkkMMLL......',
  '..DMMMkEMMMMLLL...',
  '.DDMMDMMMMMMMMkL..',
  '..DMMDMMTRRTRRTMT.',
  '.DDMMDRRRRRRRRRR..',
  '..DMMDRRRRRRRRRR..',
  '.DDMMMDTRRTRRTT...',
  '..DDMMMMMMMMML....',
  '...DDDMMLLDD......',
  '.....DD...........',
];
const BOCA = { x: 6, y: 8 };
/** Dragão pequeno: um em cada ponta da cruz da espada reta. */
const DRAGAOZINHO = [
  'HH........',
  '.HhLLL....',
  '.DMMkMLL..',
  'DDMMEMMML.',
  '.DMMRTRRT.',
  '..DMMMML..',
];

/** Meio da lâmina: `t` vai da guarda (0) à ponta (1). */
function meioDaLamina(l: Lamina, t: number): number {
  return -(l.arco ?? 0) * t ** 1.7;
}

/** Metade de cima e de baixo da lâmina em `t`, de 0 a 1. */
function perfil(corpo: VisualDaArma['corpo'], l: Lamina, t: number, i: number): [number, number] {
  const falta = l.comprimento - 1 - i;
  if (corpo === 'curva') {
    // Largura quase igual do começo ao fim; só no bico o fio sobe, de uma vez, até as costas.
    const bico = l.largura * 2.6;
    return [1, falta < bico ? (2 * falta) / bico - 1 : 1];
  }
  if (corpo === 'reta') {
    const ponta = Math.min(1, (falta + 0.4) / (l.largura * 1.5));
    return [ponta, ponta];
  }
  if (l.forma === 'cutelo') return [t > 0.72 ? 1 - ((t - 0.72) / 0.28) * 1.5 : 1, 1];
  if (l.forma === 'remo') {
    const fim = falta < 9 ? Math.sqrt(1 - ((9 - falta) / 9.5) ** 2) : 1;
    const ombro = Math.min(1, 0.4 + i / 11);
    return [ombro * fim, ombro * fim];
  }
  // Abre como um sino e fecha numa ponta curta e pesada.
  const boca = (0.68 + 0.32 * t ** 1.6) * Math.min(1, 0.3 + falta / 13);
  return [boca, boca];
}

function pintarLamina(f: Folha, x0: number, meio: number, corpo: VisualDaArma['corpo'], l: Lamina): void {
  const { comprimento: n, largura, tons } = l;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const centro = meio + meioDaLamina(l, t);
    const [cima, baixo] = perfil(corpo, l, t, i);
    const y0 = Math.round(centro - (cima * largura) / 2);
    const y1 = Math.round(centro + (baixo * largura) / 2);
    for (let y = y0; y <= y1; y++) f.ponto(x0 + i, y, tons[tomDaLamina(corpo, l, i, y - y0, y1 - y)]);
    if (l.sulco && i > 0 && t < 0.78) f.ponto(x0 + i, centro, l.sulco);
  }
  if (l.forma === 'cutelo') {
    // Furo redondo de pendurar e rebites junto do cabo.
    const x = x0 + Math.round(n * 0.66);
    f.membro(x, meio - 4, x, meio - 4, 2.6, 2.6, [tons[3]]);
    f.membro(x, meio - 4, x, meio - 4, 1.4, 1.4, ['#241c2c']);
    for (const s of [-5, 0, 5]) f.caixa(x0 + 4, meio + s, 2, 2, tons[0]);
  }
  if (l.runas) for (const [x, y] of runas(l, x0, meio)) f.ponto(x, y, l.runas);
}

/** `acima` e `abaixo`: pixels até as costas e até o fio. */
function tomDaLamina(corpo: VisualDaArma['corpo'], l: Lamina, i: number, acima: number, abaixo: number): number {
  if (corpo === 'curva') {
    // A linha da têmpera ondula junto do fio.
    if (abaixo === 0) return 0;
    if (abaixo === 1) return i % 7 < 4 ? 1 : 0;
    return acima === 0 ? 3 : abaixo === 2 && i % 7 > 4 ? 1 : 2;
  }
  // Dois fios iguais e uma face clara e outra escura.
  if (corpo === 'reta') return acima === 0 || abaixo === 0 ? 0 : acima < abaixo ? 1 : 2;
  const falta = l.comprimento - 1 - i;
  if (abaixo < 2) return 0;
  if (abaixo < 5) return 1;
  if (abaixo === 5 || acima === 3) return 3;
  if (acima < 3) return acima === 0 ? 1 : 2;
  if (l.forma === 'sino' && (falta === 13 || falta === 14 || falta === 17)) return 0;
  if (l.forma === 'remo' && Math.abs(acima - abaixo) < 2) return 1;
  return 2;
}

/** Sinais gravados no meio da lâmina; nas estreitas, só um tracejado. */
function runas(l: Lamina, x0: number, meio: number): [number, number][] {
  const pontos: [number, number][] = [];
  const formas = l.largura < 9 ? [[[0, 0], [1, 0], [2, 0]]] : [[[0, -2], [0, -1], [0, 0], [1, 1], [2, 2]], [[0, 0], [1, -1], [2, -2], [1, 1], [2, 2]], [[0, -2], [1, -1], [2, 0], [1, 1], [0, 2]]];
  const inicio = l.forma ? 0.24 : 0.12;
  for (let k = 0; k < 6; k++) {
    const t = inicio + k * ((0.8 - inicio) / 6);
    const x = Math.round(x0 + t * l.comprimento);
    for (const [dx, dy] of formas[k % formas.length]) pontos.push([x + dx, Math.round(meio + meioDaLamina(l, t)) + dy]);
  }
  return pontos;
}

function pintarCabo(f: Folha, x0: number, meio: number, c: Cabo, corpo: VisualDaArma['corpo'], largura: number): void {
  const alto = corpo === 'larga' ? 5 : 3;
  const y = meio - Math.floor(alto / 2);
  for (let i = 0; i < c.comprimento; i++) {
    for (let j = 0; j < alto; j++) f.ponto(x0 + i, y + j, corpo === 'curva' && j === 1 && i % 3 === 1 ? c.metal[0] : c.fita[(i + j) % 3 === 0 ? 1 : 0]);
  }
  if (c.borla) {
    f.membro(x0, meio + 2, x0 - 2, meio + 6, 0.6, 0.6, [c.fita[1]]);
    f.membro(x0 - 2, meio + 6, x0 - 1, meio + 10, 1.2, 0.8, [c.borla]);
  }
  // Pomo: tampa rente na katana, bola na reta, bloco pesado na larga.
  if (corpo === 'curva') f.caixa(x0 - 2, y, 2, alto, c.metal[1]);
  else f.membro(x0 - 1, meio, x0 - 1, meio, corpo === 'larga' ? 3.6 : 2.3, corpo === 'larga' ? 3.6 : 2.3, c.metal);
  if (c.gema && corpo !== 'curva') f.caixa(x0 - 2, meio - 1, 2, 2, c.gema);
  const g = x0 + c.comprimento;
  const m = c.metal;
  switch (c.guarda) {
    case 'tsuba':
      f.caixa(g, meio - 4, 2, 9, m[1]);
      f.caixa(g, meio - 4, 1, 9, m[0]);
      f.caixa(g + 2, meio - 1, 3, 4, m[1]);
      break;
    case 'onda':
      // Tsuba em forma de onda: sobe para um lado e desce para o outro.
      f.caixa(g, meio - 5, 2, 11, m[1]);
      f.membro(g, meio - 5, g + 4, meio - 7, 1.4, 0.6, m);
      f.membro(g + 1, meio + 5, g - 3, meio + 7, 1.4, 0.6, m);
      f.caixa(g + 2, meio - 2, 4, 5, m[1]);
      f.caixa(g + 2, meio - 2, 4, 1, m[0]);
      break;
    case 'cruz':
      f.caixa(g, meio - 7, 2, 15, m[1]);
      f.caixa(g - 1, meio - 8, 3, 3, m[0]);
      f.caixa(g - 1, meio + 6, 3, 3, m[2]);
      break;
    case 'bloco': {
      // Travessa grossa, da largura da lâmina.
      const h = Math.round(largura / 2) + 1;
      f.caixa(g - 2, meio - h, 5, h * 2 + 1, m[1]);
      f.caixa(g - 2, meio - h, 1, h * 2 + 1, m[0]);
      f.caixa(g + 2, meio - h, 1, h * 2 + 1, m[2]);
      f.caixa(g - 2, meio - h, 5, 2, m[0]);
      f.caixa(g - 2, meio + h - 1, 5, 2, m[2]);
      if (c.gema) f.membro(g, meio, g, meio, 3.4, 3.4, m);
      break;
    }
    case 'garra':
      // Duas garras curvas que abraçam o começo da lâmina.
      for (const s of [-1, 1]) {
        f.membro(g, meio + s * 2, g + 1, meio + s * 6, 1.6, 1.4, m);
        f.membro(g + 1, meio + s * 6, g + 6, meio + s * 7, 1.3, 0.5, m);
      }
      f.membro(g + 1, meio, g + 1, meio, 2.4, 2.4, m);
      break;
    case 'coroa':
      for (const s of [-1, 1]) {
        f.membro(g, meio + s, g - 1, meio + s * 7, 1.4, 1, m);
        f.membro(g - 1, meio + s * 7, g - 4, meio + s * 5, 0.9, 0.5, m);
        f.membro(g + 1, meio + s * 2, g + 5, meio + s * 4, 1, 0.4, m);
      }
      f.membro(g + 1, meio, g + 1, meio, 2.6, 2.6, m);
      break;
    case 'asa':
      // Asas abertas, pena por pena.
      for (const s of [-1, 1]) {
        for (const [dx, dy, ex, ey] of [[1, 2, 6, 11], [0, 2, 2, 10], [-1, 2, -2, 8], [-1, 1, -5, 5]]) {
          f.membro(g + dx, meio + s * dy, g + ex, meio + s * ey, 1.7, 0.5, s < 0 ? m : m.slice(1));
        }
      }
      f.membro(g + 1, meio, g + 1, meio, 3.4, 3.4, m);
      break;
    case 'dragao':
      if (corpo === 'curva') break;
      for (const s of [-1, 1]) {
        f.membro(g, meio + s * 2, g - 2, meio + s * 6, 1.8, 1.8, c.dragao!);
        const topo = s < 0 ? meio - 12 : meio + 7;
        f.mapa(g - 4, topo, s < 0 ? DRAGAOZINHO : [...DRAGAOZINHO].reverse(), tintaDoDragao(c.dragao!));
      }
      f.membro(g + 1, meio, g + 1, meio, 3.2, 3.2, m);
      break;
  }
  if (c.gema) {
    f.membro(g + 1, meio, g + 1, meio, 1.5, 1.5, [c.gema]);
    f.ponto(g, meio - 1, '#ffffff');
  }
}

function tintaDoDragao([L, M, D, E]: NonNullable<Cabo['dragao']>): Record<string, string> {
  return { L, M, D, E, H: '#fff0d0', h: '#b89070', k: '#1c1018', R: '#5c1420', T: '#fffdf0' };
}

function desenhar(v: VisualDaArma): { folha: Folha; x0: number; fim: number; meio: number; pega: number } {
  const { cabo, lamina } = v;
  const alto = Math.max(lamina.largura / 2 + (lamina.arco ?? 0) + 2, 13);
  const meio = Math.ceil(alto) + MARGEM;
  const inicio = MARGEM + 3;
  const g = inicio + cabo.comprimento;
  const dragao = v.corpo === 'curva' && cabo.dragao;
  const x0 = dragao ? g - 4 + BOCA.x : g + 2;
  const fim = x0 + lamina.comprimento;
  const folha = new Folha(fim + MARGEM, meio * 2 + 1);
  if (dragao) {
    const tinta = tintaDoDragao(dragao);
    const cabeca = [g - 4, meio - BOCA.y] as const;
    pintarCabo(folha, inicio, meio, cabo, v.corpo, lamina.largura);
    folha.mapa(...cabeca, DRAGAO, tinta);
    pintarLamina(folha, x0, meio, v.corpo, lamina);
    // Os maxilares ficam por cima e mordem a lâmina.
    folha.mapa(...cabeca, DRAGAO, { ...tinta, R: '' });
  } else {
    pintarLamina(folha, x0, meio, v.corpo, lamina);
    pintarCabo(folha, inicio, meio, cabo, v.corpo, lamina.largura);
  }
  folha.contornar();
  return { folha, x0, fim, meio, pega: inicio + cabo.comprimento * (v.corpo === 'larga' ? 0.6 : 0.55) };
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
      f.membro(px, py, ex, y, 1.1, 1.1, [cor]);
      f.membro(px, py, ex, y, 0.5, 0.5, [clara]);
      [px, py] = [ex, y];
    }
  };
  // Uma descarga comprida percorre a lâmina; faíscas menores escapam para os lados.
  const de = Math.max(0, passa - 0.45);
  raio(de, Math.min(1, passa + 0.25), 1.6, 8);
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
    const desvio = iguais ? (k - (m.riscos!.length - 1) / 2) * 9 : 0;
    const comeca = -1 + Math.max(0, t - 0.35) * 2.6;
    const acaba = Math.min(1, -0.3 + (t + 0.12) * 4 - (iguais ? 0 : k * 0.35));
    for (let s = comeca; s <= acaba; s += 0.025) {
      const longe = s * 25;
      const curva = (1 - s * s) * 6 - 3 + desvio;
      const x = c + Math.cos(a) * longe - Math.sin(a) * curva;
      const y = c + Math.sin(a) * longe + Math.cos(a) * curva;
      const g = (1 - s * s) * (iguais ? 2.2 : 3.4) * (0.45 + some * 0.55);
      f.membro(x, y, x, y, g + 0.9, g + 0.9, [m.cor]);
    }
    for (let s = comeca; s <= acaba; s += 0.025) {
      const longe = s * 25;
      const curva = (1 - s * s) * 6 - 3 + desvio;
      const g = (1 - s * s) * (iguais ? 1.4 : 2.4) * some;
      if (g > 0.3) f.membro(c + Math.cos(a) * longe - Math.sin(a) * curva, c + Math.sin(a) * longe + Math.cos(a) * curva, c + Math.cos(a) * longe - Math.sin(a) * curva, c + Math.sin(a) * longe + Math.cos(a) * curva, g, g, [m.clara]);
    }
  });
  if (m.pontas) {
    for (let k = 0; k < m.pontas; k++) {
      const a = (k / m.pontas) * Math.PI * 2 + 0.2;
      const comprido = k % 2 ? 0.6 : 1;
      const r0 = t * 17 * comprido;
      const r1 = (8 + t * 20) * comprido;
      f.membro(c + Math.cos(a) * r0, c + Math.sin(a) * r0, c + Math.cos(a) * r1, c + Math.sin(a) * r1, 2.6 * some + 0.5, 0.5, [m.cor]);
      if (t < 0.8) f.membro(c + Math.cos(a) * r0, c + Math.sin(a) * r0, c + Math.cos(a) * r1 * 0.85, c + Math.sin(a) * r1 * 0.85, 1.4 * some + 0.4, 0.4, [m.clara]);
    }
    if (t < 0.5) f.membro(c, c, c, c, 6 * (1 - t), 6 * (1 - t), [m.clara]);
  }
  for (let k = 0; k < (m.aneis ?? 0); k++) {
    const r = Math.min(30, (t * 26 + 6) * (1 - k * 0.3));
    const grossura = 3.4 * some + 0.8 - k * 0.5;
    for (let a = 0; a < Math.PI * 2; a += 0.05) {
      const x = c + Math.cos(a) * r;
      const y = c + 6 + Math.sin(a) * r * 0.62;
      f.membro(x, y, x, y, Math.max(0.6, grossura / 2 + 0.4), Math.max(0.6, grossura / 2 + 0.4), [k % 2 ? m.clara : m.cor]);
      if (grossura > 1.4) f.ponto(x, y - 1, m.clara);
    }
  }
  if (m.aneis && t < 0.4) f.membro(c, c + 4, c, c + 4, 8 * some, 8 * some, [m.clara]);
  for (let k = 0; k < m.quantas; k++) {
    const a = (k / m.quantas) * Math.PI * 2 + sorte() * 0.9;
    const longe = 5 + t * (15 + sorte() * 9);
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
