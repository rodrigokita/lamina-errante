/**
 * A corrida, desenho por desenho. São 16 por volta das pernas e cada um fica parado na tela até o próximo: é
 * essa troca seca, e não um movimento liso, que dá peso ao corpo. O lugar no mapa continua andando liso.
 */
import type { Ponto } from '../sistemas/espaco';

type Par = readonly [x: number, y: number];
/** Meio da sola, a partir do chão debaixo do corpo, e para onde a ponta do pé vira: 0 é para a frente, 90 para o chão. */
type Pe = readonly [x: number, sobe: number, giro: number];

/** Meia volta: a perna `a` pousa e empurra enquanto a `b` passa. Na outra metade elas trocam. */
const MEIA_VOLTA: readonly { quadril: Par; pescoco: Par; a: Pe; b: Pe }[] = [
  // Salto, com as pernas abertas e o corpo no alto.
  { quadril: [-1, 18.5], pescoco: [5, 29], a: [16, 9, -28], b: [-17, 15, 152] },
  { quadril: [-1, 17.5], pescoco: [5.5, 28], a: [16, 5, -24], b: [-16, 12, 145] },
  { quadril: [-1, 15], pescoco: [5.5, 25.5], a: [12, 0.5, -16], b: [-13, 9, 128] },
  // Pouso: o corpo afunda em cima da perna da frente.
  { quadril: [-1.5, 13], pescoco: [5, 23], a: [5, 0, 0], b: [-11, 7, 112] },
  { quadril: [-1.5, 12], pescoco: [4.5, 21.5], a: [-1, 0, 0], b: [-6, 4, 84] },
  // Empurrão: a de trás estica e o joelho da frente sobe.
  { quadril: [-1, 13], pescoco: [5, 22.5], a: [-8, 0, 14], b: [1, 4, 48] },
  { quadril: [-0.5, 15], pescoco: [5.5, 25], a: [-15, 0.5, 48], b: [4, 5, 34] },
  { quadril: [-0.5, 17.5], pescoco: [5.5, 27.5], a: [-18, 7, 98], b: [10, 7, 6] },
];

export const DESENHOS_DA_CORRIDA = MEIA_VOLTA.length * 2;
/** Chão andado em cada desenho: é o quanto o pé apoiado recua de um para o outro. */
export const CHAO_POR_DESENHO = 6.6;
/** De pé, o corpo sai do parado já neste desenho: agachado, no empurrão. */
export const DESENHO_DA_LARGADA = 5;

/** Mão livre: soca para a frente no salto de uma perna e dobra no peito no da outra. */
const SOCO: readonly Par[] = [
  [15, 24], [18, 22], [16.5, 19], [13, 17], [11, 15], [9, 15], [6, 17], [4, 19],
  [2, 20], [1, 19], [1, 17], [3, 15], [6, 14], [9, 15], [11.5, 18], [14, 21],
];
/** Quanto a espada levada atrás do quadril sobe e desce com o corpo, em graus. */
const BALANCO = [-9, -8, -5, -2, 0, 0, 3, 9, 13, 12, 10, 7, 4, 0, -4, -7];

export interface Passada {
  quadril: Ponto;
  pescoco: Ponto;
  peFrente: Ponto;
  peTras: Ponto;
  giroFrente: number;
  giroTras: number;
  soco: Ponto;
  balanco: number;
}

/** Quadril de quem está parado, acima do chão. */
export const DE_PE = 16.5;

/** `tamanho` é o da passada: 1 corre, menos que isso anda. Os pontos saem a partir do chão, com y para baixo. */
export function passadaEm(desenho: number, tamanho = 1): Passada {
  const n = MEIA_VOLTA.length;
  const i = ((Math.floor(desenho) % (n * 2)) + n * 2) % (n * 2);
  const { quadril, pescoco, a, b } = MEIA_VOLTA[i % n];
  const [frente, tras] = i < n ? [a, b] : [b, a];
  const alto = DE_PE + (quadril[1] - DE_PE) * tamanho;
  const pe = ([x, sobe]: Pe): Ponto => ({ x: x * tamanho, y: -sobe * tamanho });
  return {
    quadril: { x: quadril[0], y: -alto },
    pescoco: { x: quadril[0] + (pescoco[0] - quadril[0]) * tamanho, y: -alto - (pescoco[1] - quadril[1]) },
    peFrente: pe(frente),
    peTras: pe(tras),
    giroFrente: frente[2] * tamanho,
    giroTras: tras[2] * tamanho,
    soco: { x: SOCO[i][0] * (0.4 + 0.6 * tamanho), y: -alto + quadril[1] - SOCO[i][1] },
    balanco: BALANCO[i],
  };
}
