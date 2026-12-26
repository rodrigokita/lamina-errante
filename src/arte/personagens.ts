/** Ren e os espadachins: corpo articulado, desenhado pose por pose. */
import type Phaser from 'phaser';
import type { Ponto } from '../sistemas/espaco';
import { Folha, type Tons } from './pincel';

const L = 52;
const A = 48;
const CHAO = A - 2;
const MEIO = 24;

export const QUADROS = { parado: 6, andar: 8, atacar: 5, dano: 2 } as const;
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
}

function pose(movimento: Movimento, i: number): Pose {
  const base: Pose = {
    quadril: { x: MEIO, y: CHAO - 16 },
    inclina: 1,
    peTras: { x: MEIO - 5, y: CHAO },
    peFrente: { x: MEIO + 4, y: CHAO },
    maoTras: { x: MEIO - 6, y: CHAO - 17 },
    maoFrente: { x: MEIO + 7, y: CHAO - 17 },
    vento: 0.3,
    onda: (i / QUADROS[movimento]) * Math.PI * 2,
  };
  switch (movimento) {
    case 'parado': {
      const respira = [0, 0, 1, 1, 1, 0][i];
      base.quadril.y += respira > 0 ? 0.4 : 0;
      base.maoTras.y += respira;
      base.maoFrente.y += respira;
      return base;
    }
    case 'andar': {
      const fase = (i / 8) * Math.PI * 2;
      const pe = (f: number): Ponto => ({ x: MEIO + 1 + Math.cos(f) * 9, y: CHAO - Math.max(0, -Math.sin(f)) * 7 });
      base.peFrente = pe(fase);
      base.peTras = pe(fase + Math.PI);
      base.quadril.y -= Math.abs(Math.sin(fase)) * 2 - 1;
      base.inclina = 4;
      base.maoTras = { x: MEIO - 3 + Math.cos(fase) * 6, y: CHAO - 19 };
      base.maoFrente = { x: MEIO + 7, y: CHAO - 18 - Math.round(Math.abs(Math.sin(fase))) };
      base.vento = 1;
      return base;
    }
    case 'atacar': {
      const maos = [[-5, -34], [5, -35], [12, -27], [12, -20], [9, -16]];
      base.maoFrente = { x: MEIO + maos[i][0], y: CHAO + maos[i][1] };
      base.maoTras = { x: MEIO + maos[i][0] * 0.4 - 4, y: CHAO + maos[i][1] * 0.6 - 6 };
      base.inclina = [-2, 1, 5, 5, 3][i];
      base.peFrente.x += [0, 2, 6, 6, 4][i];
      base.peTras.x -= [2, 2, 4, 4, 2][i];
      base.quadril.y += [0, 0, 2, 2, 1][i];
      base.vento = 0.8;
      return base;
    }
    case 'dano':
      base.inclina = -4 + i;
      base.peFrente.x += 3;
      base.maoFrente = { x: MEIO + 9, y: CHAO - 24 };
      base.maoTras = { x: MEIO + 1, y: CHAO - 25 };
      base.vento = 0.6;
      return base;
  }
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
  const joelho = dobra(quadril, tornozelo, 7.8, 1);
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
  const pescoco = { x: quadril.x + p.inclina, y: quadril.y - 12 };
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
  cabecaEm: { x: -7, y: -12 },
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
    cabecaEm: { x: -7, y: -13 },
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
  for (const [nome, figurino] of Object.entries(FIGURINOS)) {
    for (const movimento of Object.keys(QUADROS) as Movimento[]) {
      for (let i = 0; i < QUADROS[movimento]; i++) {
        const quadro = `${nome}_${movimento}_${i}`;
        const p = pose(movimento, i);
        boneco(p, figurino).registrar(cena, quadro);
        // O sprite é centrado na própria largura, não no corpo.
        maos.set(quadro, { x: Math.round(p.maoFrente.x - L / 2), y: Math.round(p.maoFrente.y - CHAO) });
      }
    }
  }
}
