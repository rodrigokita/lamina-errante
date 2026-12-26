/** Ren e os espadachins: corpo articulado, desenhado pose por pose. */
import type Phaser from 'phaser';
import type { Ponto } from '../sistemas/espaco';
import { Folha, type Tons } from './pincel';

const L = 52;
const A = 48;
const CHAO = A - 2;
const MEIO = 24;

export const QUADROS = { parado: 4, andar: 6, atacar: 5, dano: 2, cair: 5 } as const;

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
  /** Desenho em letras ou, nos maiores, função que parte do pescoço. */
  cabeca: readonly string[] | ((f: Folha, x: number, y: number) => void);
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
  /** Tamanho em relação ao Ren. */
  tamanho?: number;
  capa?: Tons;
  placas?: { tons: Tons; friso: string };
}

/** Meia passada: salto, queda e empurrão. A outra metade troca as pernas. */
const PASSADA = [
  { frente: [10, 3], tras: [-10, 5], sobe: 3, mao: [-7, -18] },
  { frente: [4, 0], tras: [-7, 8], sobe: -1, mao: [-5, -16] },
  { frente: [-7, 0], tras: [5, 6], sobe: 1, mao: [-6, -17] },
] as const;

/** Chão percorrido a cada quadro da corrida; menor que isso, o pé escorrega. */
export function chaoPorQuadro(quem: string): number {
  const { folego, tamanho = 1 } = FIGURINOS[quem];
  return 12.5 * folego * tamanho;
}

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
    case 'cair': {
      // Cambaleia e cai de joelhos; os dois últimos quadros são deitados, em `deitar`.
      const desce = [0, 5, 9, 9, 9][i];
      base.quadril = { x: MEIO - 1, y: CHAO - 17 + desce };
      base.inclina = [-3, 1, 5, 5, 5][i];
      base.peTras.x -= [0, 3, 6, 6, 6][i];
      base.peFrente.x += 1;
      base.maoFrente = { x: MEIO + 3, y: CHAO - 14 + desce };
      base.maoTras = { x: MEIO + 6, y: CHAO - 13 + desce };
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

function perna(f: Folha, quadril: Ponto, pe: Ponto, r: Figurino, k: number, escura: boolean): void {
  const calca = escura ? r.calca.slice(1) : r.calca;
  const tornozelo = { x: pe.x - k, y: pe.y - 2 * k };
  const joelho = dobra(quadril, tornozelo, 7.7 * k, 1);
  f.membro(joelho.x, joelho.y, tornozelo.x, tornozelo.y, 2.1 * k, 1.7 * k, escura ? r.canela.slice(1) : r.canela);
  f.membro(quadril.x, quadril.y, joelho.x, joelho.y, 3.7 * k, 3.1 * k, calca);
  const sola = Math.round(k);
  f.caixa(pe.x - 3 * k, pe.y - sola, Math.round(6 * k), sola, r.sapato[0]);
  f.caixa(pe.x - 3 * k, pe.y, Math.round(6 * k), 1, r.sapato[1]);
}

function braco(f: Folha, ombro: Ponto, mao: Ponto, r: Figurino, k: number, escuro: boolean): void {
  const manga = escuro ? r.manga.slice(1) : r.manga;
  const cotovelo = dobra(ombro, mao, 6 * k, -1);
  f.membro(cotovelo.x, cotovelo.y, mao.x, mao.y, 1.7 * k, 1.4 * k, escuro ? r.pele.slice(1) : r.pele);
  f.membro(ombro.x, ombro.y, cotovelo.x, cotovelo.y, 2.9 * k, 2.6 * k, manga);
}

/** Capa rasgada que abre para trás. */
function capa(f: Folha, x: number, y: number, p: Pose, tons: Tons, k: number): void {
  const alto = Math.round(25 * k);
  for (let j = 0; j < alto; j++) {
    const t = j / alto;
    const larga = (6 + t * 6) * k;
    const fundo = x - (2 + t * (3 + p.vento * 14)) * k + Math.sin(p.onda - t * 4) * t * 2 * k;
    const rasgo = t > 0.86 ? 1 : 0;
    for (let i = 0; i < larga * 1.4; i++) {
      if (rasgo && Math.sin(i * 1.3 + 2) > (1 - t) * 8) continue;
      const dobraPano = Math.sin(i / (2.1 * k) + t * 2 + p.onda * 0.5);
      f.ponto(fundo - larga * 0.6 + i, y + j, tons[dobraPano > 0.45 ? 0 : dobraPano > -0.35 ? 1 : 2]);
    }
  }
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

/** A pose é escrita no tamanho do Ren; aqui ela cresce a partir dos pés. */
function crescer(p: Pose, k: number, largura: number, altura: number): Pose {
  const c = ({ x, y }: Ponto): Ponto => ({ x: largura / 2 + (x - L / 2) * k, y: altura - 2 + (y - CHAO) * k });
  return {
    ...p,
    quadril: c(p.quadril),
    peTras: c(p.peTras),
    peFrente: c(p.peFrente),
    maoTras: c(p.maoTras),
    maoFrente: c(p.maoFrente),
    inclina: p.inclina * k,
  };
}

function boneco(original: Pose, r: Figurino): Folha {
  const k = r.tamanho ?? 1;
  const f = new Folha(Math.round((L * k) / 2) * 2, Math.round(A * k) + (k > 1 ? 10 : 0));
  const p = crescer(original, k, f.largura, f.altura);
  const { quadril } = p;
  const pescoco = { x: quadril.x + p.inclina, y: quadril.y - 11 * k };
  const ombro = { x: pescoco.x, y: pescoco.y + 3 * k };

  if (r.capa) capa(f, pescoco.x, pescoco.y, p, r.capa, k);
  if (r.pano) pano(f, pescoco.x - 4 * k, pescoco.y + r.pano.altura, p, r.pano.tons, r.pano.tamanho);
  braco(f, { x: ombro.x + 2 * k, y: ombro.y }, p.maoTras, r, k, true);
  perna(f, { x: quadril.x - 1.5 * k, y: quadril.y }, p.peTras, r, k, true);
  perna(f, { x: quadril.x + 1.5 * k, y: quadril.y }, p.peFrente, r, k, false);

  // Tronco, saia do casaco, gola cruzada e faixa.
  f.membro(ombro.x, ombro.y + k, quadril.x, quadril.y - 2 * k, (4.6 + r.gordo) * k, (4 + r.gordo) * k, r.casaco);
  f.membro(quadril.x - 2 * k, quadril.y, quadril.x - 4 * k, quadril.y + 5 * k, 3.2 * k, 2.4 * k, r.casaco);
  f.membro(quadril.x + 2 * k, quadril.y, quadril.x + 3 * k, quadril.y + 3 * k, 3 * k, 2 * k, r.casaco);
  if (r.placas) {
    placas(f, pescoco, quadril, r, k);
  } else {
    for (let i = 0; i < 7 * k; i++) {
      f.caixa(pescoco.x + 3 * k - i * 0.6 - p.inclina * i * 0.08, pescoco.y + 1 + i, Math.round(2 * k), 1, r.gola);
    }
  }
  const cinto = Math.round(3 * k);
  for (let i = 0; i < cinto; i++) {
    const cor = r.faixa[Math.min(Math.floor((i / cinto) * 3), r.faixa.length - 1)];
    f.caixa(quadril.x - (4 + r.gordo) * k, quadril.y - cinto + i, Math.round((9 + r.gordo * 2) * k), 1, cor);
  }
  f.caixa(quadril.x - 6 * k, quadril.y - 2 * k, Math.round(2 * k), Math.round(5 * k), r.faixa[1]);

  if (typeof r.cabeca === 'function') r.cabeca(f, Math.round(pescoco.x), Math.round(pescoco.y + 1));
  else f.mapa(Math.round(pescoco.x + r.cabecaEm.x), Math.round(pescoco.y + r.cabecaEm.y), r.cabeca, r.cores);
  if (r.pano && r.pano.altura >= 0) {
    f.membro(pescoco.x - 4 * k, pescoco.y + 1, pescoco.x + 4 * k, pescoco.y + 1, 2 * k, 1.7 * k, r.pano.tons);
  }
  const ombroFrente = { x: ombro.x - k, y: ombro.y + k };
  braco(f, ombroFrente, p.maoFrente, r, k, false);
  if (r.placas) ombreira(f, ombroFrente, r.placas, k);
  f.contornar();
  return f;
}

/** Peito e saia de placas costuradas com cordão. */
function placas(f: Folha, pescoco: Ponto, quadril: Ponto, r: Figurino, k: number): void {
  const { tons, friso } = r.placas!;
  const alto = quadril.y - pescoco.y;
  for (let j = Math.round(2 * k); j < alto + 6 * k; j++) {
    const t = Math.min(1, j / alto);
    const centro = pescoco.x + (quadril.x - pescoco.x) * t;
    const meia = (j > alto ? 5 + ((j - alto) / k) * 0.35 : 4.6) * k;
    const fila = Math.floor(j / Math.max(3, Math.round(2.6 * k)));
    const costura = j % Math.max(3, Math.round(2.6 * k)) === 0;
    for (let i = -Math.round(meia); i <= meia; i++) {
      const lado = i / meia;
      const cor = tons[lado < -0.45 ? 0 : lado < 0.2 ? 1 : lado < 0.7 ? 2 : 3];
      const ponto = costura && (i + fila * 2) % 4 !== 0;
      f.ponto(centro + i, pescoco.y + j, ponto ? friso : cor);
    }
  }
}

function ombreira(f: Folha, ombro: Ponto, { tons, friso }: { tons: Tons; friso: string }, k: number): void {
  for (let j = 0; j < 7 * k; j++) {
    const meia = (3 + (j / (7 * k)) * 1.4) * k;
    const costura = j % Math.max(2, Math.round(2.2 * k)) === 0;
    for (let i = -Math.round(meia); i <= meia; i++) {
      const lado = i / meia;
      f.ponto(ombro.x - k + i, ombro.y - 3 * k + j, costura ? friso : tons[lado < -0.3 ? 0 : lado < 0.4 ? 1 : 2]);
    }
  }
}

interface Elmo {
  elmo: Tons;
  rosto: Tons;
  /** Máscara de ferro que cobre a boca. */
  mascara: Tons;
  olho: string;
  crista: Tons;
  chifre: number;
}

function elmo(k: number, e: Elmo): (f: Folha, x: number, y: number) => void {
  return (f, x, y) => {
    const m = (x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, tons: Tons) =>
      f.membro(x + x0 * k, y + y0 * k, x + x1 * k, y + y1 * k, r0 * k, r1 * k, tons);
    // Chifre de trás, casco, protetor de nuca, rosto e máscara, nesta ordem.
    m(-1, -11, -4, -11 - e.chifre, 1.5, 0.5, e.crista.slice(1));
    m(-0.5, -9, 0.8, -9, 5.8, 5.4, e.elmo);
    m(-4, -6, -6.5, -1, 2.6, 2, e.elmo.slice(1));
    m(-4, -4, -6.8, -1, 1.2, 0.8, e.elmo);
    m(1.2, -5, 1.4, -4, 4, 3.8, e.rosto);
    m(2, -2.4, 3.4, -2.4, 3.2, 2.5, e.mascara);
    for (let i = 0; i < 3; i++) f.caixa(x + (1.5 + i * 1.5) * k, y - 2.6 * k, 1, Math.round(1.8 * k), e.mascara[3]);
    f.caixa(x + 1.2 * k, y - 6 * k, Math.round(4.6 * k), Math.round(1.6 * k), '#1a1220');
    f.caixa(x + 2.6 * k, y - 5.6 * k, Math.round(2 * k), Math.max(1, Math.round(0.7 * k)), e.olho);
    m(-5.5, -7.6, 6.6, -7, 1.3, 0.9, e.elmo);
    m(-4, -8.6, 5, -8.4, 0.5, 0.5, [e.crista[1]]);
    m(2.4, -10, 6, -11 - e.chifre, 1.7, 0.5, e.crista);
    m(3, -9.6, 3, -9.6, 1.6, 1.6, e.crista);
  };
}

/** Chapéu cônico de aba larga: só os olhos aparecem. */
function chapeu(k: number, palha: Tons, olho: string): (f: Folha, x: number, y: number) => void {
  return (f, x, y) => {
    f.membro(x + k, y - 5 * k, x + k, y - 3 * k, 4.2 * k, 4 * k, ['#4a3340', '#33232f', '#231823']);
    f.caixa(x + 2 * k, y - 4.4 * k, Math.round(1.6 * k), 1, olho);
    f.caixa(x + 4.4 * k, y - 4.4 * k, Math.max(1, Math.round(0.8 * k)), 1, olho);
    const alto = Math.round(8 * k);
    for (let j = 0; j <= alto; j++) {
      const meia = 0.8 + (j / alto) ** 0.85 * 10.5 * k;
      for (let i = -Math.round(meia); i <= meia; i++) {
        const lado = i / meia;
        const trama = (i + j * 2) % 5 === 0 ? 1 : 0;
        const cor = (lado < -0.4 ? 0 : lado < 0.15 ? 1 : 2) + trama;
        f.ponto(x + k + i, y - 14 * k + j, palha[Math.min(palha.length - 1, j > alto - 2 ? 3 : cor)]);
      }
    }
  };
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

/** Velho de guerra: armadura gasta cor de vinho e verde, um chifre curto de cada lado. */
const VETERANO: Figurino = {
  cabeca: elmo(1.22, {
    elmo: ['#6f9a86', '#4b7566', '#33544c', '#213a38'],
    rosto: ['#d8a27c', '#ad775b', '#7e5344'],
    mascara: ['#8d8798', '#6a6478', '#4b4659', '#332f40'],
    olho: '#ffe08a',
    crista: ['#ffe7a0', '#e8b95c', '#a87434'],
    chifre: 3,
  }),
  cores: {},
  cabecaEm: { x: 0, y: 0 },
  casaco: ['#8d5a62', '#6d414c', '#4e2d39', '#361f2b'],
  manga: ['#8d5a62', '#6d414c', '#4e2d39', '#361f2b'],
  gola: '#d8c6a4',
  faixa: ['#f0d9a0', '#c79a52', '#8a6234'],
  calca: ['#5f5668', '#494152', '#352f3e', '#26212e'],
  canela: ['#6f9a86', '#4b7566', '#33544c'],
  sapato: ['#4c382e', '#2f221f'],
  pele: ['#d8a27c', '#ad775b', '#7e5344'],
  pano: null,
  gordo: 0.8,
  folego: 0.7,
  tamanho: 1.22,
  placas: { tons: ['#7fae98', '#568371', '#3a6056', '#274540'], friso: '#e0bd6d' },
};

/** Dono do vale: o dobro do Ren, laca vermelha, capa roxa e chifres dourados altos. */
const CAPITAO: Figurino = {
  cabeca: elmo(1.85, {
    elmo: ['#ff8a62', '#d64a3e', '#9c2c37', '#681e2f'],
    rosto: ['#a06a58', '#7a4a44', '#553236'],
    mascara: ['#5d5470', '#443c56', '#302a40', '#1f1a2c'],
    olho: '#fff0a0',
    crista: ['#fff3b8', '#f5c65a', '#b57a30'],
    chifre: 9,
  }),
  cores: {},
  cabecaEm: { x: 0, y: 0 },
  casaco: ['#5a4f78', '#443a60', '#312948', '#211b34'],
  manga: ['#5a4f78', '#443a60', '#312948', '#211b34'],
  gola: '#f0d9a0',
  faixa: ['#fff0b8', '#f0bd55', '#a8702f'],
  calca: ['#5a4f78', '#443a60', '#312948', '#211b34'],
  canela: ['#e8604a', '#b53a3c', '#7e2633', '#561b2a'],
  sapato: ['#3a2c38', '#231a26'],
  pele: ['#8b83a0', '#686080', '#4a435e'],
  pano: null,
  gordo: 1.3,
  folego: 0.7,
  tamanho: 1.85,
  capa: ['#8a5cc8', '#6a43a2', '#482d78'],
  placas: { tons: ['#f2735a', '#cc4440', '#962c38', '#651f30'], friso: '#f5c65a' },
};

/** O homem da lâmina vermelha, que derruba Ren na abertura. */
const RUBRO: Figurino = {
  cabeca: chapeu(1.4, ['#6d6480', '#4e4662', '#373048', '#221d30'], '#ff5a5a'),
  cores: {},
  cabecaEm: { x: 0, y: 0 },
  casaco: ['#5b5470', '#403a54', '#2c273d', '#1d1929'],
  manga: ['#5b5470', '#403a54', '#2c273d', '#1d1929'],
  gola: '#d8323c',
  faixa: ['#f0525a', '#b82a36', '#7c1c2a'],
  calca: ['#4a4460', '#353047', '#252134', '#191624'],
  canela: ['#a59cae', '#7d748a', '#575064'],
  sapato: ['#2c2433', '#1a1520'],
  pele: ['#d9c2b8', '#a98f8a', '#786264'],
  pano: { tons: ['#ff6a6a', '#d8323c', '#9c2032', '#681828'], tamanho: 32, altura: 2 },
  gordo: 0,
  folego: 0.8,
  tamanho: 1.4,
  capa: ['#4a4360', '#363049', '#252035'],
};

const PALHA: Tons = ['#fff0a8', '#e8c860', '#b8923f', '#7a5c34'];

/** Colheu juncos a vida toda; agora colhe viajantes. */
const CEIFEIRO: Figurino = {
  ...renegado(['#f0ead8', '#cfc3a4', '#a08f74', '#6f6052'], ['#f0525a', '#b82a36', '#7c1c2a']),
  cabeca: chapeu(0.95, PALHA, '#ffe08a'),
  cabecaEm: { x: 0, y: 0 },
  manga: ['#dba57e', '#b07a5e', '#865846', '#5f4038'],
  calca: ['#5f7fb0', '#466292', '#344a74', '#263655'],
  pano: null,
};

/** Pano azul na cabeça e no rosto: vive com os pés na água. */
function lanceiro(casaco: Tons, pano: Tons): Figurino {
  const base = renegado(casaco, pano);
  return {
    ...base,
    cabeca: [
      '...............',
      '....ffffff.....',
      '..ffFFffffff...',
      '.fffffffffffF..',
      '.ffFFFFfffffFF.',
      '.fFF...FFFFFFF.',
      'ffF.Kssssssss..',
      'fF..KSsBBsBBs..',
      'F...kSssesses..',
      '....kSsssssss..',
      '.....mmmmmmmm..',
      '.....MmmmmmM...',
      '......MMMM.....',
    ],
    cores: { ...base.cores, m: pano[1], M: pano[2] },
    cabecaEm: { x: -8, y: -12 },
    canela: ['#efe2c6', '#cdb894', '#a08a6e'],
    pano: { tons: pano, tamanho: 9, altura: -7 },
    gordo: 0.2,
  };
}

/** Casco de tartaruga do rio nas costas e no peito: lâmina nenhuma entra de lado. */
const COURACADO: Figurino = {
  ...VETERANO,
  cabeca: elmo(1.28, {
    elmo: ['#b8c46a', '#8a9a4a', '#5f7040', '#3f4d34'],
    rosto: ['#c99a78', '#9c7058', '#6f4c42'],
    mascara: ['#d8b060', '#a88040', '#785830', '#4a3626'],
    olho: '#ffd24a',
    crista: ['#f4e8c8', '#cfb98c', '#8f7a5a'],
    chifre: 1,
  }),
  casaco: ['#6d6a50', '#524f3e', '#3b392f', '#282722'],
  manga: ['#6d6a50', '#524f3e', '#3b392f', '#282722'],
  faixa: ['#7ab0e0', '#4a80b8', '#335a88'],
  canela: ['#8a9a4a', '#5f7040', '#3f4d34'],
  gordo: 2.6,
  folego: 0.5,
  tamanho: 1.28,
  placas: { tons: ['#c9d07c', '#97a552', '#687842', '#445236'], friso: '#4a3c28' },
};

/** Guardião do brejo: chapéu de palha enorme, armadura azul de rio e manto de juncos secos. */
const BREJEIRO: Figurino = {
  ...CAPITAO,
  cabeca: chapeu(1.75, PALHA, '#8af0ff'),
  casaco: ['#4a6a8c', '#36506e', '#273a54', '#1b283c'],
  manga: ['#4a6a8c', '#36506e', '#273a54', '#1b283c'],
  faixa: ['#fff0b8', '#e8b95c', '#a8702f'],
  calca: ['#4a5a78', '#38455e', '#283247', '#1b2232'],
  canela: ['#efe2c6', '#c4ae88', '#93805f', '#665742'],
  gordo: 0.8,
  tamanho: 1.75,
  capa: ['#f0d470', '#c4a04a', '#8c7038'],
  placas: { tons: ['#7cc0ea', '#4a8cc8', '#30629a', '#214470'], friso: '#f5dc8a' },
};

const FIGURINOS: Record<string, Figurino> = {
  ceifeiro: CEIFEIRO,
  lanceiro: lanceiro(['#6fa8dc', '#4a80b8', '#335a88', '#243f62'], ['#e0685c', '#bd443f', '#8f2f35']),
  batedor: lanceiro(['#ffd76a', '#dba53c', '#a37228', '#74501f'], ['#4fc0b4', '#2f968f', '#22716f']),
  couracado: COURACADO,
  brejeiro: BREJEIRO,
  heroi: REN,
  espadachim: renegado(['#e0685c', '#bd443f', '#8f2f35', '#66222c'], ['#f4e9d8', '#cbb79c', '#9a836c']),
  armado: renegado(['#4fc0b4', '#2f968f', '#22716f', '#195254'], ['#ffd76a', '#dba53c', '#a37228']),
  elite: VETERANO,
  capitao: CAPITAO,
  rubro: RUBRO,
};

const maos = new Map<string, Ponto>();

/** Onde fica a mão da arma em cada quadro, a partir dos pés. */
export function maoDaArma(quadro: string): Ponto {
  return maos.get(quadro) ?? { x: 7, y: -17 };
}

export function criarPersonagens(cena: Phaser.Scene): void {
  const registrar = (quadro: string, p: Pose, figurino: Figurino): Folha => {
    const folha = boneco(p, figurino);
    folha.registrar(cena, quadro);
    // O sprite é centrado na própria largura, não no corpo.
    const mao = crescer(p, figurino.tamanho ?? 1, folha.largura, folha.altura).maoFrente;
    maos.set(quadro, { x: Math.round(mao.x - folha.largura / 2), y: Math.round(mao.y - (folha.altura - 2)) });
    return folha;
  };
  for (const [nome, figurino] of Object.entries(FIGURINOS)) {
    for (const movimento of Object.keys(QUADROS) as Movimento[]) {
      for (let i = 0; i < QUADROS[movimento]; i++) {
        const quadro = `${nome}_${movimento}_${i}`;
        if (movimento === 'cair' && i >= 3) {
          const deitado = boneco(pose('dano', 0, 1), figurino).deitar(i === 3 ? 2 : 0);
          deitado.registrar(cena, quadro);
          continue;
        }
        const folha = registrar(quadro, pose(movimento, i, figurino.folego), figurino);
        if (quadro.endsWith('_parado_0')) {
          const k = figurino.tamanho ?? 1;
          const lado = Math.round(20 * k) + 4;
          const topo = folha.altura - 2 - Math.round(42 * k) - (k > 1.5 ? 8 : 0);
          folha.recortar(Math.round(folha.largura / 2 - 2 * k - lado / 2), Math.max(0, topo), lado, lado).registrar(cena, `retrato_${nome}`);
        }
      }
    }
  }
  for (let golpe = 0; golpe < QUADROS.atacar; golpe++) {
    for (let passo = 0; passo < QUADROS.andar; passo++) {
      registrar(`heroi_correrAtacar_${golpe}_${passo}`, golpeCorrendo(golpe, passo), REN);
    }
  }
}
