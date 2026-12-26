/** Ren e os espadachins: corpo articulado, desenhado pose por pose. */
import type Phaser from 'phaser';
import type { Ponto } from '../sistemas/espaco';
import { Folha, type Tons } from './pincel';

const L = 52;
const A = 48;
const CHAO = A - 2;
const MEIO = 24;

export const QUADROS = { parado: 4, andar: 6, atacar: 5, dano: 2 } as const;

/**
 * Golpe em cinco poses com tempos desiguais: arma e corta rápido, segura o fim.
 * `giro` é o ângulo da lâmina: 0 aponta para a frente, 90 para o chão.
 */
export const GOLPE = [
  { tempo: 0.02, giro: -150 },
  { tempo: 0.035, giro: -60 },
  { tempo: 0.065, giro: 15 },
  { tempo: 0.14, giro: 62 },
  { tempo: 0.075, giro: 105 },
];
export const DURACAO_GOLPE = GOLPE.reduce((soma, g) => soma + g.tempo, 0);

/** Momento em que a lâmina passa na frente do corpo. */
export const INICIO_DO_CORTE = GOLPE[0].tempo + GOLPE[1].tempo;

/** Pose do golpe depois de `passou` segundos. */
export function poseDoGolpe(passou: number): number {
  let fim = 0;
  const i = GOLPE.findIndex((g) => (fim += g.tempo) > passou);
  return i < 0 ? GOLPE.length - 1 : i;
}
type Movimento = keyof typeof QUADROS;

interface Pose {
  quadril: Ponto;
  /** Quanto o tronco vai para a frente. */
  inclina: number;
  peTras: Ponto;
  peFrente: Ponto;
  maoTras: Ponto;
  maoFrente: Ponto;
  /** 0 = pano caído; 1 = esticado para trás. */
  vento: number;
  onda: number;
}

interface Figurino {
  cabeca: readonly string[];
  cores: Record<string, string>;
  /** Canto da cabeça em relação ao pescoço. */
  cabecaEm: Ponto;
  casaco: Tons;
  manga: Tons;
  gola: string;
  faixa: Tons;
  calca: Tons;
  canela: Tons;
  sapato: Tons;
  pele: Tons;
  /** Pano comprido no pescoço ou na testa. */
  pano: { tons: Tons; tamanho: number; altura: number } | null;
  gordo: number;
  folego: number;
}

/** Meia passada: salto, queda e empurrão. A outra metade troca as pernas. */
const PASSADA = [
  { frente: [10, 3], tras: [-10, 5], sobe: 3, mao: [-7, -18] },
  { frente: [4, 0], tras: [-7, 8], sobe: -1, mao: [-5, -16] },
  { frente: [-7, 0], tras: [5, 6], sobe: 1, mao: [-6, -17] },
] as const;

/** Chão percorrido a cada quadro da corrida; menor que isso, o pé escorrega. */
export const CHAO_POR_QUADRO = { heroi: 13, inimigo: 8 } as const;

/** `folego` é o tamanho da passada: 1 corre, menos que isso anda. */
function pose(movimento: Movimento, i: number, folego: number): Pose {
  const base: Pose = {
    quadril: { x: MEIO, y: CHAO - 17 },
    inclina: 0,
    peTras: { x: MEIO - 3, y: CHAO },
    peFrente: { x: MEIO + 4, y: CHAO },
    maoTras: { x: MEIO + 5, y: CHAO - 16 },
    maoFrente: { x: MEIO - 4, y: CHAO - 15 },
    vento: 0.15,
    onda: (i / QUADROS[movimento]) * Math.PI * 2,
  };
  switch (movimento) {
    case 'parado': {
      // Só o peito e os braços respiram; os pés não saem do lugar.
      const respira = i === 1 || i === 2 ? 1 : 0;
      base.maoTras.y += respira;
      base.maoFrente.y += respira;
      return base;
    }
    case 'andar': {
      const p = PASSADA[i % 3];
      const pe = ([x, sobe]: readonly [number, number]): Ponto => ({ x: MEIO + 1 + x * folego, y: CHAO - sobe * folego });
      const troca = i >= 3;
      base.peFrente = pe(troca ? p.tras : p.frente);
      base.peTras = pe(troca ? p.frente : p.tras);
      base.quadril.y -= p.sobe * folego;
      base.inclina = 2 * folego;
      base.maoFrente = { x: MEIO + p.mao[0], y: CHAO + p.mao[1] - p.sobe * folego };
      base.maoTras = { x: MEIO + (troca ? 8 : 4), y: CHAO - 20 - p.sobe * folego };
      base.vento = 0.5 + folego * 0.4;
      return base;
    }
    case 'atacar': {
      const maos = [[-6, -31], [8, -32], [14, -21], [11, -12], [2, -14]];
      const [x, y] = maos[i];
      base.maoFrente = { x: MEIO + x, y: CHAO + y };
      // A outra mão equilibra para o lado contrário do corte.
      base.maoTras = { x: MEIO + [7, 4, -7, -8, 4][i], y: CHAO + [-24, -20, -21, -19, -17][i] };
      base.inclina = [-2, 1, 3, 3, 0][i];
      base.quadril.x += [-2, 1, 3, 3, 0][i];
      base.quadril.y += [0, 0, 3, 3, 0][i];
      base.peFrente.x += [0, 3, 8, 8, 2][i];
      base.peTras.x -= [2, 3, 6, 6, 1][i];
      base.vento = [0.3, 0.9, 1, 0.7, 0.3][i];
      return base;
    }
    case 'dano':
      base.inclina = -3 + i;
      base.quadril.x -= 1;
      base.peFrente.x += 3;
      base.maoFrente = { x: MEIO - 6, y: CHAO - 21 };
      base.maoTras = { x: MEIO + 8, y: CHAO - 23 };
      base.vento = 0.5;
      return base;
  }
}

/** Corta com o tronco enquanto as pernas continuam correndo. */
function golpeCorrendo(golpe: number, passo: number): Pose {
  const corte = pose('atacar', golpe, 1);
  const corrida = pose('andar', passo, 1);
  const dx = corrida.quadril.x - corte.quadril.x;
  const dy = corrida.quadril.y - corte.quadril.y;
  const mover = (m: Ponto): Ponto => ({ x: m.x + dx, y: m.y + dy });
  return {
    ...corrida,
    inclina: corte.inclina,
    maoFrente: mover(corte.maoFrente),
    maoTras: mover(corte.maoTras),
  };
}

/** Joelho entre o quadril e o pé, dobrando para a frente. */
function dobra(de: Ponto, ate: Ponto, parte: number, sentido: number): Ponto {
  const dx = ate.x - de.x;
  const dy = ate.y - de.y;
  const d = Math.hypot(dx, dy) || 1;
  const fora = Math.sqrt(Math.max(0, parte * parte - (d / 2) ** 2)) * sentido;
  return { x: (de.x + ate.x) / 2 + (dy / d) * fora, y: (de.y + ate.y) / 2 - (dx / d) * fora };
}

function perna(f: Folha, quadril: Ponto, pe: Ponto, r: Figurino, escura: boolean): void {
  const calca = escura ? r.calca.slice(1) : r.calca;
  const tornozelo = { x: pe.x - 1, y: pe.y - 2 };
  const joelho = dobra(quadril, tornozelo, 7.7, 1);
  f.membro(joelho.x, joelho.y, tornozelo.x, tornozelo.y, 2.1, 1.7, escura ? r.canela.slice(1) : r.canela);
  f.membro(quadril.x, quadril.y, joelho.x, joelho.y, 3.7, 3.1, calca);
  f.caixa(pe.x - 3, pe.y - 1, 6, 1, r.sapato[0]);
  f.caixa(pe.x - 3, pe.y, 6, 1, r.sapato[1]);
}

function braco(f: Folha, ombro: Ponto, mao: Ponto, r: Figurino, escuro: boolean): void {
  const manga = escuro ? r.manga.slice(1) : r.manga;
  const cotovelo = dobra(ombro, mao, 6, -1);
  f.membro(cotovelo.x, cotovelo.y, mao.x, mao.y, 1.7, 1.4, escuro ? r.pele.slice(1) : r.pele);
  f.membro(ombro.x, ombro.y, cotovelo.x, cotovelo.y, 2.9, 2.6, manga);
}

function pano(f: Folha, x: number, y: number, p: Pose, tons: Tons, tamanho: number): void {
  for (let fita = 1; fita >= 0; fita--) {
    let px = x;
    let py = y + fita * 2;
    const n = Math.round(tamanho * (fita ? 0.72 : 1));
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const balanco = Math.sin(p.onda - i * 0.55 + fita) * (0.25 + t * 0.75);
      px -= 0.35 + p.vento * 0.75;
      py += (1 - p.vento) * 0.85 + balanco * 0.55;
      const grossura = t > 0.85 ? 2 : 3;
      const dobraPano = Math.sin(p.onda - i * 0.55 + fita);
      for (let g = 0; g < grossura; g++) {
        const cor = g === 0 ? (dobraPano > 0.2 ? 0 : 1) : g === 1 ? 1 : 2;
        f.ponto(px, py + g, tons[Math.min(tons.length - 1, cor + fita)]);
      }
    }
  }
}

function boneco(p: Pose, r: Figurino): Folha {
  const f = new Folha(L, A);
  const { quadril } = p;
  const pescoco = { x: quadril.x + p.inclina, y: quadril.y - 11 };
  const ombro = { x: pescoco.x, y: pescoco.y + 3 };

  if (r.pano) pano(f, pescoco.x - 4, pescoco.y + r.pano.altura, p, r.pano.tons, r.pano.tamanho);
  braco(f, { x: ombro.x + 2, y: ombro.y }, p.maoTras, r, true);
  perna(f, { x: quadril.x - 1.5, y: quadril.y }, p.peTras, r, true);
  perna(f, { x: quadril.x + 1.5, y: quadril.y }, p.peFrente, r, false);

  // Tronco, saia do casaco, gola cruzada e faixa.
  f.membro(ombro.x, ombro.y + 1, quadril.x, quadril.y - 2, 4.6 + r.gordo, 4 + r.gordo, r.casaco);
  f.membro(quadril.x - 2, quadril.y, quadril.x - 4, quadril.y + 5, 3.2, 2.4, r.casaco);
  f.membro(quadril.x + 2, quadril.y, quadril.x + 3, quadril.y + 3, 3, 2, r.casaco);
  for (let i = 0; i < 7; i++) f.caixa(pescoco.x + 3 - i * 0.6 - p.inclina * i * 0.08, pescoco.y + 1 + i, 2, 1, r.gola);
  for (let i = 0; i < 3; i++) {
    f.caixa(quadril.x - 4 - r.gordo, quadril.y - 3 + i, 9 + r.gordo * 2, 1, r.faixa[Math.min(i, r.faixa.length - 1)]);
  }
  f.caixa(quadril.x - 6, quadril.y - 2, 2, 5, r.faixa[1]);

  f.mapa(Math.round(pescoco.x + r.cabecaEm.x), Math.round(pescoco.y + r.cabecaEm.y), r.cabeca, r.cores);
  if (r.pano && r.pano.altura >= 0) {
    f.membro(pescoco.x - 4, pescoco.y + 1, pescoco.x + 4, pescoco.y + 1, 2, 1.7, r.pano.tons);
  }
  braco(f, { x: ombro.x - 1, y: ombro.y + 1 }, p.maoFrente, r, false);
  f.contornar();
  return f;
}

const REN: Figurino = {
  // Cabelo curto espetado e a máscara de raposa presa do lado de trás.
  cabeca: [
    '.....k..kk.....',
    '...kkKkkKKk.k..',
    '..kKKhKKhKKkk..',
    '.kKhhKKhKKKKkk.',
    'w.kKhKKKKKkKKk.',
    'wwkwKKkKkKkkKk.',
    'wPwwKkkskkskk..',
    'wwwwWksssssss..',
    'wwewWksBssBs...',
    'rwwwWSsessesS..',
    '.wwWkSsssssss..',
    '..wk.SsssssS...',
    '......SSssS....',
  ],
  cores: {
    k: '#1c1a2c', K: '#312f4b', h: '#56577f', s: '#f6cda5', S: '#d59a77', B: '#2a2338', e: '#2a2338',
    w: '#fbf5ec', W: '#c9bccb', P: '#e88a8f', r: '#d2323c',
  },
  cabecaEm: { x: -8, y: -12 },
  casaco: ['#7b86a8', '#5b6488', '#434a6c', '#323654'],
  manga: ['#8c97b8', '#69739a', '#4c5478', '#383d5e'],
  gola: '#f0e6d2',
  faixa: ['#e8b95c', '#c48f3e', '#93652f'],
  calca: ['#6a5a6e', '#514459', '#3c3246', '#2d2536'],
  canela: ['#efe2c6', '#cdb894', '#a08a6e'],
  sapato: ['#8a5f42', '#57392f'],
  pele: ['#f6cda5', '#d59a77', '#a86d59'],
  pano: { tons: ['#7cc2ff', '#3f8df0', '#2a66c8', '#1e4a98'], tamanho: 24, altura: 1 },
  gordo: 0,
  folego: 1,
};

/** Renegado do vale: coque alto, faixa na testa e pano no rosto. */
function renegado(casaco: Tons, faixa: Tons): Figurino {
  return {
    cabeca: [
      '...kk..........',
      '..kKKk.........',
      '..kKkk.kkk.....',
      '...kkkKKKKkk...',
      '....kKKhhKKKk..',
      '...kKKhKKKKKk..',
      '...fffFFffffff.',
      '...FFFFFFFFFF..',
      '...kKkssssss...',
      '...kKSsBsBBs...',
      '...kkSssessess.',
      '....kmmmmmmmm..',
      '.....MmmmmmM...',
      '......MMMM.....',
    ],
    cores: {
      k: '#2a1c1e', K: '#4a3230', h: '#6f4c42', s: '#dba57e', S: '#b07a5e', B: '#2a1c1e', e: '#2a1c1e',
      f: faixa[0], F: faixa[1], m: '#5b5468', M: '#413b4e',
    },
    cabecaEm: { x: -8, y: -13 },
    casaco,
    manga: casaco,
    gola: '#d8c6a4',
    faixa: ['#6b5140', '#4c382e', '#33251f'],
    calca: ['#8a7d78', '#6d6160', '#524849', '#3b3337'],
    canela: ['#7a5a48', '#5b4136', '#402d28'],
    sapato: ['#4c382e', '#2f221f'],
    pele: ['#dba57e', '#b07a5e', '#865846'],
    pano: { tons: faixa, tamanho: 11, altura: -6 },
    gordo: 0.6,
    folego: 0.7,
  };
}

const FIGURINOS: Record<string, Figurino> = {
  heroi: REN,
  espadachim: renegado(['#e0685c', '#bd443f', '#8f2f35', '#66222c'], ['#f4e9d8', '#cbb79c', '#9a836c']),
  armado: renegado(['#4fc0b4', '#2f968f', '#22716f', '#195254'], ['#ffd76a', '#dba53c', '#a37228']),
};

const maos = new Map<string, Ponto>();

/** Onde fica a mão da arma em cada quadro, a partir dos pés. */
export function maoDaArma(quadro: string): Ponto {
  return maos.get(quadro) ?? { x: 7, y: -17 };
}

export function criarPersonagens(cena: Phaser.Scene): void {
  const registrar = (quadro: string, p: Pose, figurino: Figurino) => {
    boneco(p, figurino).registrar(cena, quadro);
    // O sprite é centrado na própria largura, não no corpo.
    maos.set(quadro, { x: Math.round(p.maoFrente.x - L / 2), y: Math.round(p.maoFrente.y - CHAO) });
  };
  for (const [nome, figurino] of Object.entries(FIGURINOS)) {
    for (const movimento of Object.keys(QUADROS) as Movimento[]) {
      for (let i = 0; i < QUADROS[movimento]; i++) {
        registrar(`${nome}_${movimento}_${i}`, pose(movimento, i, figurino.folego), figurino);
      }
    }
  }
  for (let golpe = 0; golpe < QUADROS.atacar; golpe++) {
    for (let passo = 0; passo < QUADROS.andar; passo++) {
      registrar(`heroi_correrAtacar_${golpe}_${passo}`, golpeCorrendo(golpe, passo), REN);
    }
  }
}
