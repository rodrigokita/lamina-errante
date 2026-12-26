/** Como Ren segura, carrega e golpeia com cada formato de espada. Ângulo 0 aponta para a frente e 90 para o chão. */
import type { DadosArma } from '../dados/armas';

export type Jeito = DadosArma['forma']['jeito'];
type Par = readonly [x: number, y: number];

interface Pegada {
  /** Mão da espada e a outra, a partir do meio dos pés. */
  parado: { mao: Par; outra: Par; pes: Par; giro: number; inclina: number };
  correndo: { mao: Par; outra: Par; giro: number; inclina: number };
  /** Cinco poses com tempos desiguais: arma e bate rápido, segura o fim. */
  golpe: { tempo: number; giro: number; mao: Par; outra: Par; inclina: number; desce: number; frente: number; tras: number; vento: number }[];
}

const passo = (
  tempo: number, giro: number, mao: Par, outra: Par, inclina: number, desce: number, frente: number, tras: number, vento: number,
) => ({ tempo, giro, mao, outra, inclina, desce, frente, tras, vento });

export const PEGADA: Record<Jeito, Pegada> = {
  // Uma mão só, lâmina baixa e para trás: corta de cima a baixo num arco largo.
  arco: {
    parado: { mao: [-4, -15], outra: [5, -16], pes: [-3, 4], giro: 152, inclina: 0 },
    correndo: { mao: [-6, -17], outra: [6, -20], giro: 172, inclina: 2 },
    golpe: [
      passo(0.02, -150, [-6, -31], [7, -24], -2, 0, 0, 2, 0.3),
      passo(0.035, -60, [8, -32], [4, -20], 1, 0, 3, 3, 0.9),
      passo(0.065, 15, [14, -21], [-7, -21], 3, 3, 8, 6, 1),
      passo(0.14, 62, [11, -12], [-8, -19], 3, 3, 8, 6, 0.7),
      passo(0.075, 105, [2, -14], [4, -17], 0, 0, 2, 1, 0.3),
    ],
  },
  // Guarda de esgrima: ponta virada para o inimigo e a outra mão nas costas. Recolhe e estoca.
  linha: {
    parado: { mao: [8, -18], outra: [-7, -17], pes: [-6, 7], giro: -24, inclina: 0 },
    correndo: { mao: [7, -18], outra: [-8, -20], giro: -10, inclina: 3 },
    golpe: [
      passo(0.045, -5, [-5, -20], [7, -23], -3, 1, 0, 3, 0.2),
      passo(0.02, -2, [6, -20], [-3, -21], 2, 2, 5, 5, 0.9),
      passo(0.11, 0, [18, -20], [-11, -23], 5, 4, 11, 9, 1),
      passo(0.08, 0, [16, -20], [-10, -21], 4, 4, 10, 8, 0.7),
      passo(0.06, -16, [9, -18], [-7, -18], 1, 1, 4, 3, 0.3),
    ],
  },
  // Duas mãos no cabo e a lâmina no ombro. Ergue tudo e desce no chão.
  queda: {
    parado: { mao: [5, -21], outra: [8, -18], pes: [-5, 6], giro: -128, inclina: -1 },
    correndo: { mao: [4, -21], outra: [8, -18], giro: -146, inclina: 3 },
    golpe: [
      passo(0.075, -138, [-2, -35], [2, -34], -4, 0, 2, 3, 0.2),
      passo(0.055, -92, [5, -37], [6, -34], -1, -1, 3, 3, 0.6),
      passo(0.025, -30, [13, -26], [10, -25], 4, 2, 8, 5, 1),
      passo(0.19, 14, [14, -11], [9, -13], 6, 5, 10, 6, 0.8),
      passo(0.075, -50, [9, -18], [8, -16], 1, 1, 6, 4, 0.3),
    ],
  },
};

export const duracaoDoGolpe = (jeito: Jeito): number => PEGADA[jeito].golpe.reduce((soma, g) => soma + g.tempo, 0);

/** Momento em que a lâmina chega no inimigo. */
export const horaDoCorte = (jeito: Jeito): number => {
  const { golpe } = PEGADA[jeito];
  return golpe[0].tempo + golpe[1].tempo + (jeito === 'queda' ? golpe[2].tempo : 0);
};

/** Pose do golpe depois de `passou` segundos. */
export function poseDoGolpe(jeito: Jeito, passou: number): number {
  let fim = 0;
  const { golpe } = PEGADA[jeito];
  const i = golpe.findIndex((g) => (fim += g.tempo) > passou);
  return i < 0 ? golpe.length - 1 : i;
}
