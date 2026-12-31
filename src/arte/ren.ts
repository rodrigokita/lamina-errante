/**
 * Ren de pé, desenho por desenho. Cada pose fica parada um instante e troca de uma vez, como animação feita à
 * mão; quem anda liso é o lugar dele no mapa, as espadas soltas e o cachecol.
 */
import type { Ponto } from '../sistemas/espaco';
import { DESENHOS_DA_CORRIDA, passadaEm } from './passada';
import { PEGADA, type Jeito } from './pegadas';
import { FOLEGO, misturar, pose, type Pose } from './personagens';

export interface Postura {
  pose: Pose;
  giro: number;
  /** Lado do fio: 1 para baixo, -1 para cima. */
  fio: number;
  /** Comprimento aparente da lâmina: no corte deitado ela encurta quando aponta para quem olha. */
  alonga: number;
  /** Muda só quando o desenho muda. */
  nome: string;
}

export interface Momento {
  jeito: Jeito;
  corpo: 'parado' | 'correndo' | 'freando';
  /** Desenhos da corrida já passados. */
  passo: number;
  /** Desenhos da respiração já passados. */
  folego: number;
  /** Segundos desde que o golpe começou. */
  golpe: number | null;
  /** Qual dos dois golpes que se revezam. */
  qual: 0 | 1;
  /** Encolhido por ter levado um golpe. */
  dor: boolean;
}

/** Quanto um círculo deitado no ar parece achatado na tela. */
const ACHATA = 0.62;
export const CHAO = 46;
const MEIO = 26;
const noChao = ({ x, y }: Ponto): Ponto => ({ x: MEIO + x, y: CHAO + y });
const em = ([x, y]: readonly [number, number]): Ponto => noChao({ x, y });
const mais = (p: Ponto, [x, y]: readonly [number, number]): Ponto => ({ x: p.x + x, y: p.y + y });

type Base = Pick<Postura, 'pose' | 'giro' | 'fio' | 'nome'>;

function parado(jeito: Jeito, folego: number): Base {
  const { parado: p } = PEGADA[jeito];
  const i = Math.floor(folego) % FOLEGO.corpo.length;
  const desce = FOLEGO.corpo[i];
  const depois = FOLEGO.cabeca[i];
  return {
    pose: {
      ...pose('parado', i, 1),
      quadril: mais(em(p.quadril), [0, desce * 0.5]),
      pescoco: mais(em(p.pescoco), [0, desce]),
      maoFrente: mais(em(p.mao), [0, depois]),
      maoTras: mais(em(p.outra), [0, depois]),
      peFrente: em([p.pes[0], 0]),
      peTras: em([p.pes[1], 0]),
      vento: 0.15,
    },
    // A lâmina pesa: desce por último.
    giro: p.giro + (jeito === 'arco' ? -1 : 2) * (FOLEGO.cabeca[(i + 7) % 8] * 2 - 1),
    fio: jeito === 'arco' ? -1 : 1,
    nome: `p${i}`,
  };
}

function correndo(jeito: Jeito, passo: number): Base {
  const { correndo: c } = PEGADA[jeito];
  const n = DESENHOS_DA_CORRIDA;
  const i = ((Math.floor(passo) % n) + n) % n;
  const p = passadaEm(i);
  return {
    pose: {
      ...pose('andar', i, 1),
      maoFrente: mais(noChao(p.pescoco), c.mao),
      maoTras: c.solta ? noChao(p.soco) : mais(noChao(p.pescoco), c.outra),
      vento: 0.95,
    },
    giro: c.giro + p.balanco * (jeito === 'arco' ? 1 : 0.5),
    fio: jeito === 'arco' ? -1 : 1,
    nome: `c${i}`,
  };
}

/** Um desenho só entre a corrida e o parado: calcanhar cravado e corpo para trás. */
function freando(jeito: Jeito): Base {
  const base = parado(jeito, 2);
  return {
    ...base,
    pose: {
      ...base.pose,
      quadril: em([-1.5, -13.5]),
      pescoco: em([-3, -24.5]),
      peFrente: em([9, 0]),
      giroFrente: -14,
      peTras: em([-6, 0]),
      maoFrente: mais(base.pose.maoFrente, [-3, 1]),
      maoTras: mais(base.pose.maoTras, [-1, 1]),
      vento: 0.4,
    },
    nome: 'f',
  };
}

export function posturaDeRen({ jeito, corpo, passo, folego, golpe, qual, dor }: Momento): Postura {
  const base = corpo === 'correndo' ? correndo(jeito, passo) : corpo === 'freando' ? freando(jeito) : parado(jeito, folego);
  const desenhos = PEGADA[jeito].golpes[qual];
  const i = golpe === null ? -1 : desenhos.findIndex(({ ate }) => golpe < ate);
  if (i < 0) {
    if (dor && corpo !== 'correndo') {
      base.pose.quadril = mais(base.pose.quadril, [-1, 1]);
      base.pose.pescoco = mais(base.pose.pescoco, [-4, 1]);
      base.pose.maoTras = mais(base.pose.maoTras, [1, -3]);
      base.nome += 'd';
    }
    return { ...base, alonga: 1 };
  }
  const g = desenhos[i];
  const p: Pose = { ...base.pose, vento: g.vento, cabeca: 0 };
  if (corpo === 'correndo') {
    // Correndo, quem manda são as pernas: só o tronco e os braços golpeiam.
    const { pescoco } = p;
    const de = (mao: readonly [number, number]) => mais(pescoco, [mao[0] - g.pescoco[0], mao[1] - g.pescoco[1]]);
    p.maoFrente = de(g.mao);
    p.maoTras = de(g.outra);
  } else {
    p.quadril = em(g.quadril);
    p.pescoco = em(g.pescoco);
    p.maoFrente = em(g.mao);
    p.maoTras = em(g.outra);
    p.peFrente = em([g.pes[0], 0]);
    p.peTras = em([g.pes[1], 0]);
    p.giroFrente = 0;
    // Na estocada longa o calcanhar de trás sai do chão.
    p.giroTras = g.pes[1] < -9 ? 26 : 0;
  }
  const rad = (g.giro * Math.PI) / 180;
  const x = Math.cos(rad);
  const y = Math.sin(rad) * (1 - ACHATA * g.deitado);
  return {
    pose: p,
    giro: (Math.atan2(y, x) * 180) / Math.PI,
    fio: jeito === 'arco' && x < 0 ? -1 : 1,
    alonga: Math.hypot(x, y),
    nome: `${corpo === 'correndo' ? base.nome : ''}g${qual}${i}`,
  };
}

/** Cambaleia e cai de joelhos, em quatro desenhos. `t` vai de 0 a 1. */
export function renCaindo(t: number): Pose {
  const i = Math.min(3, Math.floor(t * 4)) / 1.5;
  const de = Math.floor(i);
  return misturar(pose('cair', de, 1), pose('cair', Math.min(2, de + 1), 1), i % 1);
}
