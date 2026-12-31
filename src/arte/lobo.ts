/** Os lobos das caçadas de Kiba, únicos inimigos de quatro patas. */
import type { Ponto } from '../sistemas/espaco';
import { volta } from './curva';
import { FOLEGO, type Movimento } from './personagens';
import { Folha, type Tons } from './pincel';

interface Pelagem {
  pelo: Tons;
  barriga: Tons;
  /** Pontas da crina e da cauda. */
  ponta: Tons;
  olho: string;
  tamanho: number;
}

const PELAGENS: Record<string, Pelagem> = {
  lobo: {
    pelo: ['#eef2ff', '#b4bedc', '#7a86ac', '#4c5678'],
    barriga: ['#ffffff', '#dde4f4', '#a8b2cc'],
    ponta: ['#fff8b0', '#ffe04a', '#d09a20'],
    olho: '#ffd21c',
    tamanho: 0.86,
  },
  loboSombra: {
    pelo: ['#8a7cc0', '#5c4c90', '#3e3268', '#282046'],
    barriga: ['#c8c0ec', '#9a8ccc', '#6c5ca0'],
    ponta: ['#d8fff4', '#6ce0d0', '#2c948c'],
    olho: '#8cffe8',
    tamanho: 0.86,
  },
  loboAlfa: {
    pelo: ['#6c6494', '#443a6c', '#2e264e', '#1e1834'],
    barriga: ['#d8d4e8', '#a49cc0', '#746a98'],
    ponta: ['#ffd8f0', '#f06cb8', '#983478'],
    olho: '#ff8ad0',
    tamanho: 1.1,
  },
};
/** O corpo fica um pouco atrás do meio da folha, para o focinho parar na beira do alvo. */
const L = 96;
const A = 54;
const CHAO = A - 2;
const ESCURO = '#2a2338';

type Par = readonly [x: number, sobe: number];

/**
 * Galope em seis tempos: esticado no ar, pousa na frente, passa, encolhe no ar, pousa atrás, empurra. As patas
 * partem do ombro e do quadril; `garupa` e `peito` são o quanto cada ponta do corpo vai para a frente e sobe.
 */
const GALOPE: readonly { tras: Par; frente: Par; garupa: Par; peito: Par }[] = [
  { tras: [-15, 6], frente: [15, 7], garupa: [-2, 5], peito: [2, 6] },
  { tras: [-10, 10], frente: [10, 0], garupa: [-1, 5], peito: [1, 0] },
  { tras: [4, 8], frente: [-6, 0], garupa: [2, 5], peito: [0, -1] },
  { tras: [13, 4], frente: [-12, 6], garupa: [4, 4], peito: [-2, 4] },
  { tras: [9, 0], frente: [-2, 9], garupa: [3, 0], peito: [-1, 5] },
  { tras: [-6, 0], frente: [10, 11], garupa: [0, 0], peito: [1, 7] },
];

export const QUADROS_DO_GALOPE = GALOPE.length * 2;

interface PoseDeLobo {
  garupa: Par;
  peito: Par;
  /** Cabeça a partir do peito, e quanto o focinho desce, em graus. */
  cabeca: Par;
  focinho: number;
  /** De 0, fechada, a 1. */
  boca: number;
  tras: Par;
  frente: Par;
  /** As duas patas do lado de lá. */
  trasLonge: Par;
  frenteLonge: Par;
  /** Pontos da cauda a partir da garupa. */
  cauda: readonly Par[];
  orelha: number;
}

const CAUDA_EM_PE: readonly Par[] = [[-7, 1], [-13, -1], [-18, 4], [-18, 12], [-14, 18]];

const EM_PE: PoseDeLobo = {
  garupa: [0, 0], peito: [0, 0], cabeca: [10, 13], focinho: 8, boca: 0,
  tras: [-3, 0], frente: [1, 0], trasLonge: [3, 0], frenteLonge: [-3, 0], cauda: CAUDA_EM_PE, orelha: 0,
};

function poseDoLobo(movimento: Movimento, i: number): PoseDeLobo {
  switch (movimento) {
    case 'andar': {
      const t = i / 2;
      const v = (qual: 'tras' | 'frente' | 'garupa' | 'peito', atraso = 0): Par => [
        volta(GALOPE.map((g) => g[qual][0]), t + GALOPE.length - atraso),
        volta(GALOPE.map((g) => g[qual][1]), t + GALOPE.length - atraso),
      ];
      const onda = (k: number) => Math.sin((t / GALOPE.length) * Math.PI * 2 - k * 0.9) * k * 1.1;
      return {
        ...EM_PE,
        garupa: v('garupa'),
        peito: v('peito'),
        // A cabeça vai baixa e à frente e chega um pouco depois do peito.
        cabeca: [14, 8 + (v('peito', 0.5)[1] - v('peito')[1]) * 0.6],
        focinho: 4,
        tras: v('tras'),
        frente: v('frente'),
        trasLonge: v('tras', 0.55),
        frenteLonge: v('frente', 0.55),
        cauda: [[-7, 2], [-13, 3 + onda(1)], [-19, 4 + onda(2)], [-25, 4 + onda(3)]],
        orelha: 1,
      };
    }
    case 'atacar':
      return ([
        // Encolhe com a garupa no alto, rosnando.
        { ...EM_PE, garupa: [-3, -3], peito: [-4, -8], cabeca: [13, 7], focinho: 2, boca: 0.35, tras: [-6, 0], trasLonge: [0, 0], frente: [6, 0], frenteLonge: [2, 0], cauda: [[-6, 4], [-12, 9], [-15, 15], [-13, 21]], orelha: 1 },
        // Bote: o corpo inteiro vira uma linha.
        { ...EM_PE, garupa: [2, 5], peito: [7, 10], cabeca: [14, 8], focinho: -12, boca: 1, tras: [-15, 3], trasLonge: [-11, 1], frente: [14, 13], frenteLonge: [10, 10], cauda: [[-7, 0], [-13, -3], [-19, -4], [-25, -2]], orelha: 1 },
        // Morde e puxa para baixo.
        { ...EM_PE, garupa: [3, 4], peito: [8, 1], cabeca: [15, 1], focinho: 30, boca: 0.1, tras: [-9, 0], trasLonge: [-5, 0], frente: [7, 0], frenteLonge: [3, 0], cauda: [[-6, 4], [-11, 10], [-13, 17], [-10, 22]], orelha: 1 },
        { ...EM_PE, garupa: [1, 0], peito: [2, -2], cabeca: [12, 8], focinho: 16, boca: 0.3, tras: [-4, 0], frente: [4, 0] },
        { ...EM_PE, peito: [0, -1], cabeca: [11, 11] },
      ] satisfies PoseDeLobo[])[i];
    case 'dano':
      return { ...EM_PE, garupa: [-2, -2], peito: [-3, 1], cabeca: [5, 14], focinho: -22, boca: 0.5, frente: [5, 0], frenteLonge: [2, 0], orelha: 1 };
    default: {
      // Respira: o peito baixa e a cabeça vai um desenho depois. A ponta da cauda balança.
      const desce = FOLEGO.corpo[i % 8];
      const depois = FOLEGO.cabeca[i % 8];
      const balanco = Math.sin((i / 8) * Math.PI * 2);
      return {
        ...EM_PE,
        garupa: [0, -desce * 0.5],
        peito: [0, -desce],
        cabeca: [10, 13 - (depois - desce)],
        cauda: CAUDA_EM_PE.map(([x, y], k) => [x + balanco * k * 0.5, y] as const),
      };
    }
  }
}

/** Joelho no meio do caminho, dobrando para a frente (1) ou para trás (-1). */
function dobra(de: Ponto, ate: Ponto, parte: number, sentido: number): Ponto {
  const dx = ate.x - de.x;
  const dy = ate.y - de.y;
  const d = Math.hypot(dx, dy) || 1;
  const fora = Math.sqrt(Math.max(0, parte * parte - (d / 2) ** 2)) * sentido;
  return { x: (de.x + ate.x) / 2 + (dy / d) * fora, y: (de.y + ate.y) / 2 - (dx / d) * fora };
}

/** Desenha nas medidas do lobo comum e aumenta tudo para o alfa. */
class Lapis {
  private readonly folha: Folha;

  constructor(private readonly k: number) {
    this.folha = new Folha(Math.round(L * k), Math.round(A * k));
  }

  membro(a: Ponto, b: Ponto, r: number, r2: number, tons: Tons): void {
    const { k } = this;
    this.folha.membro(a.x * k, a.y * k, b.x * k, b.y * k, r * k, r2 * k, tons);
  }

  caixa({ x, y }: Ponto, l: number, a: number, cor: string): void {
    const { k } = this;
    this.folha.caixa(Math.round(x * k), Math.round(y * k), Math.max(1, Math.round(l * k)), Math.max(1, Math.round(a * k)), cor);
  }

  pronto(): Folha {
    this.folha.contornar();
    return this.folha;
  }
}

const mais = (p: Ponto, x: number, y: number): Ponto => ({ x: p.x + x, y: p.y + y });

function girado(x: number, y: number, graus: number): Ponto {
  const r = (graus * Math.PI) / 180;
  return { x: x * Math.cos(r) - y * Math.sin(r), y: x * Math.sin(r) + y * Math.cos(r) };
}

export function lobo(movimento: Movimento, i: number, quem: string): Folha {
  const { pelo, barriga, ponta, olho, tamanho } = PELAGENS[quem];
  const f = new Lapis(tamanho);
  const p = poseDoLobo(movimento, i);
  const garupa = { x: 28 + p.garupa[0], y: CHAO - 20 - p.garupa[1] };
  const peito = { x: 48 + p.peito[0], y: CHAO - 21 - p.peito[1] };

  const pata = ([dx, sobe]: Par, base: number, longe: boolean) => {
    const pe = { x: base + dx, y: CHAO - 1 - sobe };
    // Atrás do corpo a pata aponta para o chão; à frente, levanta a ponta.
    const giro = Math.max(-35, Math.min(75, -dx * 4 + sobe * 3));
    return { pe, dedos: mais(pe, girado(3, 0, giro).x, girado(3, 0, giro).y), giro, tons: longe ? pelo.slice(2) : pelo.slice(1) };
  };
  const pernaDeTras = (onde: Par, longe: boolean) => {
    const { pe, dedos, giro, tons } = pata(onde, 26 + (longe ? 3 : 0), longe);
    const alto = girado(-3, -7, giro);
    const jarrete = mais(pe, alto.x, alto.y);
    const coxa = mais(garupa, longe ? 2 : 0, 1);
    const joelho = dobra(coxa, jarrete, 7.5, 1);
    f.membro(jarrete, pe, 1.7, 1.5, tons);
    f.membro(pe, dedos, 1.5, 1.2, longe ? tons : barriga);
    f.membro(joelho, jarrete, 3, 1.7, tons);
    f.membro(coxa, joelho, 5.6, 3.4, longe ? tons : pelo);
  };
  const pernaDaFrente = (onde: Par, longe: boolean) => {
    const { pe, dedos, giro, tons } = pata(onde, 48 + (longe ? 3 : 0), longe);
    const alto = girado(-0.6, -4.5, giro);
    const pulso = mais(pe, alto.x, alto.y);
    const ombro = mais(peito, longe ? 3 : 0, 3);
    const cotovelo = dobra(ombro, pulso, 7.6, -1);
    f.membro(pulso, pe, 1.6, 1.5, longe ? tons : barriga);
    f.membro(pe, dedos, 1.5, 1.2, longe ? tons : barriga);
    f.membro(cotovelo, pulso, 2.4, 1.6, tons);
    f.membro(ombro, cotovelo, 4.6, 2.8, longe ? tons : pelo);
  };

  if (movimento === 'cair' && i >= 2) return deitado(f, PELAGENS[quem]);
  pernaDeTras(p.trasLonge, true);
  pernaDaFrente(p.frenteLonge, true);

  // Cauda cheia, que afina e acende na ponta.
  const nos = [mais(garupa, -3, -2), ...p.cauda.map(([x, sobe]) => mais(garupa, x, -sobe))];
  const grossura = [2.6, 3.4, 4.2, 4, 2.8, 1];
  for (let n = 0; n < nos.length - 1; n++) {
    const fim = n === nos.length - 2;
    f.membro(nos[n], nos[n + 1], grossura[n], fim ? 0.7 : grossura[n + 1], n >= nos.length - 3 ? ponta : pelo);
  }

  // Peito fundo, cintura fina e garupa redonda.
  const cintura = { x: (garupa.x + peito.x) / 2 - 2, y: (garupa.y + peito.y) / 2 - 1 };
  f.membro(garupa, cintura, 6.4, 5.8, pelo);
  f.membro(cintura, peito, 5.8, 8.8, pelo);
  f.membro(mais(cintura, 3, 5), mais(peito, 2, 7), 1.6, 3, barriga);

  const cabeca = mais(peito, p.cabeca[0], -p.cabeca[1]);
  const nuca = mais(cabeca, -2, 1);
  f.membro(mais(peito, 2, -2), nuca, 7.8, 5, pelo);
  // Peitoral claro que desce do queixo.
  f.membro(mais(cabeca, 0.5, 5), mais(peito, 6.5, 2), 2.6, 3.8, barriga);
  pernaDeTras(p.tras, false);
  pernaDaFrente(p.frente, false);

  // Crina em tufos, da nuca até o lombo: pelo escuro e, entre eles, os de ponta acesa.
  for (let n = 0; n < 7; n++) {
    const t = n / 6;
    const raiz = { x: nuca.x - 1 + (cintura.x - nuca.x) * t, y: nuca.y - 3 + (cintura.y - 4 - nuca.y + 3) * t ** 0.8 };
    const alto = 7.5 - t * 3;
    f.membro(raiz, mais(raiz, -alto * 0.85, -alto * (0.75 - p.orelha * 0.3)), 2.3, 0.4, n % 2 ? ponta : pelo.slice(1));
  }

  // Cabeça: orelhas, crânio, bochecha, focinho e queixo.
  const em = (x: number, y: number): Ponto => {
    const g = girado(x, y, p.focinho);
    return mais(cabeca, g.x, g.y);
  };
  for (const [x, tons] of [[1.5, pelo.slice(2)], [-2, pelo]] as const) {
    f.membro(em(x, -3), em(x - 1.5 - p.orelha * 4.5, -10.5 + p.orelha * 3), 2.2, 0.4, tons);
  }
  f.membro(em(-1, 0), em(1.5, 0), 5.2, 4.6, pelo);
  if (p.boca > 0.2) {
    f.membro(em(3, 3), em(8.5, 3.4 + p.boca * 4), 1.8, 1, barriga);
    f.membro(em(4, 2.4), em(8, 2.6 + p.boca * 2), 1, 0.7, ['#d8485c', '#9c2c44']);
  }
  f.membro(em(3, 0.6), em(10.5, 1.8), 3, 1.9, pelo);
  f.membro(em(3.5, 3), em(9, 3.1), 1.2, 0.9, barriga);
  f.membro(em(-2.5, 3), em(-6, 6.5), 2.6, 0.5, barriga);
  if (p.boca > 0.2) for (const x of [6, 9]) f.caixa(em(x, 3.6), 1, 2, '#ffffff');
  f.caixa(em(10.5, 0.2), 2, 2, ESCURO);
  f.caixa(em(2, -2), 3, 1, ESCURO);
  f.caixa(em(2.5, -1), 2, 1, movimento === 'dano' ? ESCURO : olho);
  return f.pronto();
}

function deitado(f: Lapis, { pelo, barriga, ponta }: Pelagem): Folha {
  const no = (x: number, sobe: number): Ponto => ({ x, y: CHAO - sobe });
  f.membro(no(24, 4), no(14, 2), 3, 3, pelo);
  f.membro(no(14, 2), no(6, 1), 2.6, 0.7, ponta);
  f.membro(no(30, 6), no(50, 7), 6, 7, pelo);
  f.membro(no(36, 3), no(50, 3), 2, 3, barriga);
  for (const x of [32, 50]) f.membro(no(x, 4), no(x + 11, 1), 2.6, 1.4, pelo.slice(1));
  f.membro(no(56, 6), no(62, 4.5), 5.6, 4.6, pelo);
  f.membro(no(65, 3.6), no(72, 2.4), 2.8, 1.7, pelo);
  f.membro(no(58, 9), no(53, 12), 2, 0.4, pelo);
  f.caixa(no(64, 6), 3, 1, ESCURO);
  f.caixa(no(72, 4), 2, 2, ESCURO);
  return f.pronto();
}
