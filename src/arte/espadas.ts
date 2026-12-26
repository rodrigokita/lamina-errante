/** As espadas de Ren: quanto mais rara, maior e mais trabalhada. O cabo fica à esquerda e o fio, embaixo. */
import type Phaser from 'phaser';
import type { IdArma } from '../dados/armas';
import { acaso, Folha, type Tons } from './pincel';

/** Espaço em volta para o brilho e os raios. */
const MARGEM = 7;
export const QUADROS_DO_EFEITO = 6;
export const QUADROS_DA_MARCA = 5;
const LADO_DA_MARCA = 64;

interface Cabo {
  fita: [string, string];
  metal: Tons;
  comprimento: number;
  guarda: 'simples' | 'disco' | 'garra' | 'asa' | 'coroa' | 'dragao';
  gema?: string;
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
  /** Pontas nas costas da lâmina: de quantos em quantos pixels e que altura. */
  serra?: [number, number];
  runas?: string;
  ondas?: number;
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
    lamina: { comprimento: 24, largura: 4.4, tons: ['#ffffff', '#c8d4e8', '#94a6c4', '#667899'], arco: 4 },
    cabo: { fita: ['#3f7fd8', '#1e3a70'], metal: LATAO, comprimento: 8, guarda: 'simples' },
    marca: { riscos: [-35], particula: 'lasca', quantas: 4, cor: '#a8c4f0', clara: '#ffffff' },
    rastro: 0xffffff,
  },
  laminaCurvaIncomum: {
    corpo: 'curva',
    lamina: { comprimento: 27, largura: 5.4, tons: ['#f0fff4', '#a0e8c0', '#54b08c', '#2c7464'], arco: 9, serra: [9, 2] },
    cabo: { fita: ['#b07840', '#6c4028'], metal: LATAO, comprimento: 8, guarda: 'disco' },
    marca: { riscos: [-60], particula: 'folha', quantas: 6, cor: '#54b07c', clara: '#c8ffd8' },
    rastro: 0xa8f0c4,
  },
  laminaCurvaRara: {
    corpo: 'curva',
    lamina: { comprimento: 31, largura: 6, tons: ['#ffffff', '#b8c8ec', '#6c80b4', '#3c4878'], arco: 7, serra: [10, 4], runas: '#ffe45c' },
    cabo: { fita: ['#4c5cb0', '#282c64'], metal: OURO, comprimento: 9, guarda: 'garra', gema: '#ffe45c' },
    efeito: { jeito: 'brilho', cor: '#ffe45c', clara: '#ffffff' },
    marca: { riscos: [-50, -50, -50], particula: 'raio', quantas: 3, cor: '#ffd23c', clara: '#fffbd0' },
    rastro: 0xffec90,
  },
  laminaCurvaEpica: {
    corpo: 'curva',
    lamina: { comprimento: 36, largura: 8, tons: ['#c0fff0', '#48a8a4', '#22586c', '#142c44'], arco: 10, serra: [12, 7], runas: '#5cf0dc' },
    cabo: { fita: ['#2c8c94', '#143c50'], metal: PRATA, comprimento: 9, guarda: 'garra', gema: '#5cf0dc' },
    efeito: { jeito: 'runas', cor: '#3ce0d0', clara: '#d8fff8', aura: '#2cc0c4' },
    marca: { riscos: [-25, 155], particula: 'gota', quantas: 9, cor: '#38b8c8', clara: '#d0fff8' },
    rastro: 0x7cf0e4,
  },
  laminaCurvaLendaria: {
    corpo: 'curva',
    lamina: { comprimento: 40, largura: 8, tons: ['#fffce0', '#ffdc6c', '#e0982c', '#985820'], arco: 9, serra: [13, 5], runas: '#ffffff' },
    cabo: { fita: ['#3c84e8', '#1c3c8c'], metal: OURO, comprimento: 10, guarda: 'asa', gema: '#58b8ff' },
    efeito: { jeito: 'runas', cor: '#ffe070', clara: '#ffffff', aura: '#ffb830' },
    marca: { riscos: [-20, 200, 90], particula: 'gota', quantas: 12, cor: '#ffc040', clara: '#fff8d0' },
    rastro: 0xffd860,
  },
  laminaCurvaMitica: {
    corpo: 'curva',
    lamina: { comprimento: 44, largura: 9, tons: ['#ffe0d8', '#ff4c50', '#a01830', '#38101c'], arco: 11, serra: [11, 7], runas: '#ffb090' },
    cabo: { fita: ['#50404c', '#201824'], metal: OURO, comprimento: 11, guarda: 'dragao', dragao: ['#8c4050', '#542434', '#2c1220', '#ffe060'] },
    efeito: { jeito: 'raios', cor: '#ff5060', clara: '#ffe8e8', aura: '#ff2840' },
    marca: { riscos: [-45, 45, 0], particula: 'raio', quantas: 7, cor: '#ff3848', clara: '#ffe0dc' },
    rastro: 0xff5058,
  },
  espadaRetaComum: {
    corpo: 'reta',
    lamina: { comprimento: 27, largura: 4, tons: ['#ffffff', '#d4dff0', '#a0b0cc', '#70819f'], sulco: '#8fa6c8' },
    cabo: { fita: ['#3a9a7a', '#22665a'], metal: LATAO, comprimento: 7, guarda: 'simples' },
    marca: { pontas: 4, particula: 'lasca', quantas: 3, cor: '#a8c4f0', clara: '#ffffff' },
    rastro: 0xffffff,
  },
  espadaRetaIncomum: {
    corpo: 'reta',
    lamina: { comprimento: 30, largura: 4, tons: ['#f4ffd8', '#c4e080', '#78a848', '#466c34'], sulco: '#4f8a44', serra: [6, 2] },
    cabo: { fita: ['#b8743c', '#7a4a2c'], metal: LATAO, comprimento: 7, guarda: 'garra' },
    marca: { pontas: 5, particula: 'bolha', quantas: 7, cor: '#8cc83c', clara: '#eaffb0' },
    rastro: 0xd0f080,
  },
  espadaRetaRara: {
    corpo: 'reta',
    lamina: { comprimento: 35, largura: 4, tons: ['#ffffff', '#c8e0ff', '#7ca8e4', '#4468a8'], sulco: '#3c60b0', runas: '#ffffff' },
    cabo: { fita: ['#4c6cb8', '#263868'], metal: PRATA, comprimento: 8, guarda: 'coroa', gema: '#8cd0ff' },
    efeito: { jeito: 'brilho', cor: '#a8dcff', clara: '#ffffff' },
    marca: { pontas: 6, particula: 'lua', quantas: 4, cor: '#78b0f8', clara: '#f0f8ff' },
    rastro: 0xa8d4ff,
  },
  espadaRetaEpica: {
    corpo: 'reta',
    lamina: { comprimento: 38, largura: 6, tons: ['#fff0c0', '#ff9c48', '#b44430', '#542030'], sulco: '#ffd860', ondas: 1.2 },
    cabo: { fita: ['#743444', '#3c1828'], metal: ['#c8a8a8', '#846068', '#503844', '#30202c'], comprimento: 9, guarda: 'garra', gema: '#ff8c30' },
    efeito: { jeito: 'runas', cor: '#ff9030', clara: '#fff4b0', aura: '#ff6020' },
    marca: { pontas: 6, particula: 'chama', quantas: 8, cor: '#ff7c28', clara: '#fff0a0' },
    rastro: 0xffa050,
  },
  espadaRetaLendaria: {
    corpo: 'reta',
    lamina: { comprimento: 43, largura: 6, tons: ['#ffffff', '#ffe8b0', '#f4ac70', '#c06070'], sulco: '#ff80a0', runas: '#ffffff' },
    cabo: { fita: ['#e05c84', '#8c2c50'], metal: OURO, comprimento: 9, guarda: 'asa', gema: '#ff70a0' },
    efeito: { jeito: 'runas', cor: '#ffc0d0', clara: '#ffffff', aura: '#ff90a0' },
    marca: { pontas: 8, particula: 'petala', quantas: 10, cor: '#ff88a8', clara: '#fff0e0' },
    rastro: 0xffc8b0,
  },
  espadaRetaMitica: {
    corpo: 'reta',
    lamina: { comprimento: 47, largura: 7, tons: ['#ffffff', '#fff4d0', '#ffc870', '#d87c3c'], sulco: '#58d8ff', ondas: 0.9, serra: [12, 4], runas: '#58d8ff' },
    cabo: { fita: ['#6c5cd0', '#33286c'], metal: OURO, comprimento: 11, guarda: 'dragao', dragao: ['#fff0b8', '#ecb040', '#9c6024', '#48e0ff'] },
    efeito: { jeito: 'raios', cor: '#58d0ff', clara: '#f0fcff', aura: '#ffb840' },
    marca: { pontas: 10, particula: 'raio', quantas: 8, cor: '#50c8ff', clara: '#ffffff' },
    rastro: 0xffe8a0,
  },
  espadaLargaIncomum: {
    corpo: 'larga',
    lamina: { comprimento: 28, largura: 11, tons: ['#f4fff8', '#b8d4c4', '#7ea494', '#4c7068'], forma: 'cutelo' },
    cabo: { fita: ['#5cac64', '#2f6440'], metal: LATAO, comprimento: 12, guarda: 'simples' },
    marca: { aneis: 1, particula: 'pedra', quantas: 6, cor: '#a89878', clara: '#f4ecd8' },
    rastro: 0xf0ffe8,
  },
  espadaLargaEpica: {
    corpo: 'larga',
    lamina: { comprimento: 36, largura: 14, tons: ['#eafff4', '#80c4ac', '#3f7c74', '#1f444c'], forma: 'remo', runas: '#b0ffe0' },
    cabo: { fita: ['#4c3c40', '#281e28'], metal: OURO, comprimento: 14, guarda: 'disco', gema: '#b0ffe0' },
    efeito: { jeito: 'runas', cor: '#80f0c8', clara: '#f0fff8', aura: '#40b090' },
    marca: { aneis: 2, particula: 'gota', quantas: 10, cor: '#50b8a0', clara: '#e0fff4' },
    rastro: 0xa0f0d0,
  },
  espadaLargaLendaria: {
    corpo: 'larga',
    lamina: { comprimento: 38, largura: 16, tons: ['#fffbe0', '#f8cc58', '#bc8038', '#6c4428'], forma: 'sino', runas: '#fff8d0' },
    cabo: { fita: ['#8c5cc8', '#48287c'], metal: OURO, comprimento: 14, guarda: 'asa', gema: '#b888ff' },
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
}

const medidas = new Map<IdArma, Medidas>();
export const medidasDaArma = (id: IdArma): Medidas => medidas.get(id)!;

/** Cabeça de dragão de perfil: a lâmina sai da boca. */
const DRAGAO = [
  'HH....................',
  '.HHh..................',
  '..HHhh..H.............',
  'HH.HHHhHh.LL..........',
  '.HHhLLMMhLMML.........',
  '..HHhLMMMMMMMLL.......',
  '...hLMMMMkkkMMMLL.....',
  '..LMMMMMkEEMMMMMMLLL..',
  '.DDMMMDMMMMMMMMMMMkML.',
  '..DMMDDMMMDMMMMMMMMMM.',
  '.DDMMDMMDRTRRTRRTRTMT.',
  '..DMMDMDRRRRRRRRRRRTR.',
  '.DDMMDMDRRRRRRRRRRR...',
  '..DMMDMDRRRRRRRRRR....',
  '.DDMMDMMDRTRRTRRTT....',
  '..DDMMMMMMMMMMMMMT....',
  '...DDMMMMMMMMMMML.....',
  '..DD.DDDMMLLDDDD......',
  '......DDDMM...........',
  '........DD............',
];
const BOCA = { x: 8, y: 12 };

/** Ponto do meio da lâmina: `t` vai da guarda (0) à ponta (1). */
function meioDaLamina(l: Lamina, t: number): number {
  return -(l.arco ?? 0) * t ** 1.8 + (l.ondas ? Math.sin(t * Math.PI * 5) * l.ondas : 0);
}

function pintarLamina(f: Folha, x0: number, meio: number, corpo: VisualDaArma['corpo'], l: Lamina, naBoca = false): void {
  const { comprimento: n, largura, tons } = l;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const centro = meio + meioDaLamina(l, t);
    let cima = largura / 2;
    let baixo = largura / 2;
    if (corpo === 'curva') {
      const cheia = 0.75 + 0.35 * Math.sin(Math.PI * t ** 0.9);
      const ponta = t > 0.75 ? 1 - ((t - 0.75) / 0.25) ** 1.7 : 1;
      cima *= cheia;
      // O fio sobe até encontrar as costas.
      baixo = baixo * cheia * (2 * ponta - 1);
    } else if (corpo === 'reta') {
      const ponta = t > 0.82 ? (1 - t) / 0.18 : 1;
      const cintura = 1 - 0.18 * Math.sin(Math.PI * Math.min(1, t * 1.5));
      cima *= ponta * cintura;
      baixo *= ponta * cintura;
    } else {
      const perfil = l.forma === 'remo'
        ? 0.32 + 0.68 * Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.16) / 0.84)) ** 0.75)
        : l.forma === 'sino'
          ? 0.42 + 0.58 * t ** 1.8
          : 0.75 + 0.25 * t;
      cima *= perfil;
      baixo *= perfil;
      if (l.forma === 'cutelo' && t > 0.82) cima *= 1 - ((t - 0.82) / 0.18) * 1.1;
      if (l.forma === 'sino' && t > 0.93) cima = baixo *= 0.86;
    }
    // Na boca do dragão a lâmina nasce estreita, para a cabeça aparecer.
    if (naBoca) {
      const abre = Math.min(1, 0.4 + Math.max(0, i - 9) / 12);
      cima *= abre;
      baixo *= abre;
    }
    const y0 = Math.round(centro - cima);
    const y1 = Math.round(centro + baixo);
    for (let y = y0; y <= y1; y++) {
      const p = (y - y0) / Math.max(1, y1 - y0);
      let cor = corpo === 'reta' ? (p < 0.3 ? 0 : p < 0.55 ? 1 : 2) : p > 0.86 ? 0 : p > 0.55 ? 1 : p > 0.2 ? 2 : 3;
      if (corpo === 'larga' && y1 - y0 > 6 && p > 0.3 && p < 0.42) cor = 3;
      if (corpo === 'reta' && y === y1 && y1 - y0 > 3) cor = 3;
      f.ponto(x0 + i, y, tons[cor]);
    }
    if (l.serra && t > (naBoca ? 0.36 : 0.08) && t < 0.86) {
      const [passo, alto] = l.serra;
      // Cada ponta sobe inclinada para trás, como uma barbatana.
      const k = i % passo;
      const h = Math.round(alto * (1 - k / Math.max(2, passo * 0.75)) * (1 - t * 0.35));
      for (let j = 1; j <= h; j++) {
        f.ponto(x0 + i - Math.round(j * 0.5), y0 - j, tons[j === h ? 1 : k === 0 ? 3 : 2]);
        if (corpo === 'reta') f.ponto(x0 + i - Math.round(j * 0.5), y1 + j, tons[j === h ? 2 : 3]);
      }
    }
    if (l.sulco && t > 0.02 && t < 0.72) f.ponto(x0 + i, centro, l.sulco);
    if (l.forma === 'sino' && (t > 0.86 && t < 0.92)) for (let y = y0; y <= y1; y++) f.ponto(x0 + i, y, tons[y % 3 ? 3 : 0]);
  }
  if (l.runas) for (const [x, y] of runas(l, x0, meio)) f.ponto(x, y, l.runas);
}

/** Sinais gravados no meio da lâmina. */
function runas(l: Lamina, x0: number, meio: number): [number, number][] {
  const pontos: [number, number][] = [];
  const formas = [[[0, -1], [0, 0], [1, 1]], [[0, 0], [1, -1], [1, 1]], [[0, -1], [1, 0], [0, 1]], [[0, 0], [1, 0]]];
  const inicio = l.forma ? 0.34 : 0.14;
  for (let k = 0; k < 6; k++) {
    const t = inicio + k * ((0.76 - inicio) / 6);
    const x = Math.round(x0 + t * l.comprimento);
    for (const [dx, dy] of formas[k % formas.length]) pontos.push([x + dx, Math.round(meio + meioDaLamina(l, t)) + dy]);
  }
  return pontos;
}

function pintarCabo(f: Folha, x0: number, meio: number, c: Cabo, largo: boolean): void {
  const alto = largo ? 4 : 3;
  const y = meio - Math.floor(alto / 2);
  const nobre = c.guarda === 'asa' || c.guarda === 'coroa' || c.guarda === 'garra' || c.guarda === 'dragao';
  for (let i = 0; i < c.comprimento; i++) {
    for (let j = 0; j < alto; j++) f.ponto(x0 + i, y + j, c.fita[(i + (nobre ? j : 0)) % 3 === 0 ? 1 : 0]);
  }
  // Pomo: bolinha nas simples; nas nobres, uma joia presa em metal.
  f.membro(x0 - 1, meio, x0 - 1, meio, nobre ? 2.6 : 1.8, nobre ? 2.6 : 1.8, c.metal);
  if (c.gema && nobre) f.caixa(x0 - 2, meio - 1, 2, 2, c.gema);
  const g = x0 + c.comprimento;
  const m = c.metal;
  switch (c.guarda) {
    case 'simples':
      f.caixa(g, meio - 4, 2, 9, m[1]);
      f.caixa(g, meio - 4, 2, 2, m[0]);
      f.caixa(g, meio + 3, 2, 2, m[2]);
      break;
    case 'disco':
      f.membro(g + 1, meio - 4, g + 1, meio + 4, 2, 2, m);
      f.caixa(g + 1, meio - 1, 1, 3, m[3]);
      break;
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
      break;
  }
  if (c.gema && c.guarda !== 'dragao') {
    f.membro(g + 1, meio, g + 1, meio, 1.5, 1.5, [c.gema]);
    f.ponto(g, meio - 1, '#ffffff');
  }
}

function pintarDragao(f: Folha, x: number, y: number, cores: NonNullable<Cabo['dragao']>, so?: string): void {
  const [L, M, D, E] = cores;
  const paleta: Record<string, string> = { L, M, D, E, H: '#fff0d0', h: '#b89070', k: '#1c1018', R: '#5c1420', T: '#fffdf0' };
  f.mapa(x, y, DRAGAO, so ? Object.fromEntries([...so].map((c) => [c, paleta[c]])) : paleta);
}

function desenhar(v: VisualDaArma): { folha: Folha; x0: number; fim: number; meio: number; pega: number } {
  const { cabo, lamina } = v;
  const alto = Math.max(lamina.largura / 2 + (lamina.arco ?? 0) + (lamina.serra?.[1] ?? 0), cabo.guarda === 'dragao' ? 12 : 11);
  const meio = Math.ceil(alto) + MARGEM;
  const inicio = MARGEM + 3;
  const g = inicio + cabo.comprimento;
  const dragao = cabo.guarda === 'dragao';
  const x0 = dragao ? g - 4 + BOCA.x : g + 2;
  const fim = x0 + lamina.comprimento;
  const folha = new Folha(fim + MARGEM, meio * 2 + 1);
  if (dragao) {
    pintarCabo(folha, inicio, meio, cabo, false);
    pintarDragao(folha, g - 4, meio - BOCA.y, cabo.dragao!, 'R');
    pintarLamina(folha, x0, meio, v.corpo, lamina, true);
    // Os maxilares ficam por cima e mordem a lâmina.
    pintarDragao(folha, g - 4, meio - BOCA.y, cabo.dragao!, 'LMDEHhkT');
  } else {
    pintarLamina(folha, x0, meio, v.corpo, lamina);
    pintarCabo(folha, inicio, meio, cabo, v.corpo === 'larga');
  }
  folha.contornar();
  return { folha, x0, fim, meio, pega: inicio + cabo.comprimento * (v.corpo === 'larga' ? 0.6 : 0.45) };
}

/** Halo de dois pixels em volta do desenho. */
function aura(folha: Folha, cor: string): Folha {
  const f = new Folha(folha.largura, folha.altura);
  for (let y = 0; y < f.altura; y++) {
    for (let x = 0; x < f.largura; x++) {
      if (folha.cheio(x, y)) continue;
      let perto = false;
      for (let dy = -2; dy <= 2 && !perto; dy++) {
        for (let dx = -2; dx <= 2 && !perto; dx++) perto = Math.abs(dx) + Math.abs(dy) <= 2 && folha.cheio(x + dx, y + dy);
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
  const sorte = acaso(i * 17 + n);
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
  raio(de, Math.min(1, passa + 0.25), 4.5, 7);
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
    if (i === 0 || (i === QUADROS_DA_MARCA - 1 && k % 2)) continue;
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
    folha.recortar(MARGEM, MARGEM - 1, folha.largura - MARGEM * 2 + 1, folha.altura - MARGEM * 2 + 2).registrar(cena, `arma_${id}`);
    medidas.set(id, { largura: folha.largura, pega: pega / folha.largura, lamina: [x0, fim] });
    if (v.efeito) {
      for (let i = 0; i < QUADROS_DO_EFEITO; i++) quadroDoEfeito(v, pronta, i).registrar(cena, `efeito_${id}_${i}`);
      if (v.efeito.aura) {
        aura(folha, v.efeito.aura).registrar(cena, `aura_${id}`);
        const solta = new Folha(5, 6);
        solta.mapa(0, 0, DESENHO_DA_PARTICULA[v.marca.particula], { a: v.marca.cor, b: v.marca.clara });
        solta.registrar(cena, `solta_${id}`);
      }
    }
    for (let i = 0; i < QUADROS_DA_MARCA; i++) quadroDaMarca(v.marca, i, n).registrar(cena, `marca_${id}_${i}`);
  });
}
