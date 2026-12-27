/** Como Ren segura, carrega e golpeia com cada formato de espada. Ângulo 0 aponta para a frente e 90 para o chão. */
import type { DadosArma } from '../dados/armas';

export type Jeito = DadosArma['forma']['jeito'];
type Par = readonly [x: number, y: number];

interface PoseDeGolpe {
  /** Segundos desde o começo do golpe em que o corpo passa por esta pose. */
  quando: number;
  giro: number;
  /** Mão da espada e a outra, a partir do meio dos pés. */
  mao: Par;
  outra: Par;
  inclina: number;
  desce: number;
  frente: number;
  tras: number;
  vento: number;
  /** De 0 a 1: quanto o giro acontece deitado, na altura da cintura, em vez de em pé. */
  deitado: number;
}

interface Pegada {
  parado: { mao: Par; outra: Par; pes: Par; giro: number; inclina: number; desce?: number };
  correndo: { mao: Par; outra: Par; giro: number; inclina: number };
  /** A lâmina chega no inimigo na hora de BATIDA.mao. Recolhe devagar, bate rápido, segura o fim e volta. Entre as poses o movimento é contínuo. */
  golpe: PoseDeGolpe[];
  duracao: number;
}

const passo = (
  quando: number, giro: number, mao: Par, outra: Par, inclina: number, desce: number, frente: number, tras: number, vento: number, deitado = 0,
): PoseDeGolpe => ({ quando, giro, mao, outra, inclina, desce, frente, tras, vento, deitado });

/** Corte de cima a baixo dos espadachins inimigos. */
export const CORTE_DE_ESPADACHIM: PoseDeGolpe[] = [
  passo(0.055, -150, [-6, -31], [7, -24], -2, 0, 0, 2, 0.3),
  passo(0.085, -60, [8, -32], [4, -20], 1, 0, 3, 3, 0.9),
  passo(0.115, 15, [14, -21], [-7, -21], 3, 3, 8, 6, 1),
  passo(0.17, 66, [11, -12], [-8, -19], 3, 3, 8, 6, 0.7),
  passo(0.3, 105, [2, -14], [4, -17], 0, 0, 2, 1, 0.3),
];

export const PEGADA: Record<Jeito, Pegada> = {
  // Saque de samurai: a katana fica na cintura, com a mão no cabo. Sai com a lâmina para baixo, corta na
  // horizontal e volta para a cintura. Correndo, vai baixa atrás do quadril.
  arco: {
    parado: { mao: [8, -17], outra: [3, -15], pes: [-6, 7], giro: 158, inclina: 1, desce: 2 },
    correndo: { mao: [-7, -17], outra: [5, -19], giro: 170, inclina: 5 },
    golpe: [
      passo(0.045, 150, [14, -19], [1, -16], 2, 1, 3, 3, 0.4, 0.3),
      passo(0.07, 88, [16, -19], [-2, -17], 3, 2, 7, 5, 0.9, 1),
      passo(0.1, 6, [15, -20], [-4, -17], 4, 3, 9, 7, 1, 1),
      passo(0.135, -44, [12, -21], [-5, -18], 4, 3, 9, 7, 0.9, 1),
      passo(0.22, -52, [11, -21], [-5, -18], 3, 3, 8, 6, 0.6, 1),
      passo(0.31, 65, [13, -20], [0, -16], 2, 2, 5, 4, 0.3, 1),
      passo(0.35, 125, [14, -19], [2, -15], 1, 1, 3, 2, 0.3, 0.9),
    ],
    duracao: 0.43,
  },
  // Guarda de esgrima: ponta virada para o inimigo e a outra mão nas costas. Recolhe e estoca.
  linha: {
    parado: { mao: [8, -18], outra: [-7, -17], pes: [-6, 7], giro: -24, inclina: 0 },
    correndo: { mao: [7, -18], outra: [-6, -20], giro: -10, inclina: 5 },
    golpe: [
      passo(0.07, -5, [-5, -20], [7, -23], -3, 1, 0, 3, 0.2),
      passo(0.1, -2, [6, -20], [-3, -21], 2, 2, 5, 5, 0.9),
      passo(0.13, 0, [18, -20], [-11, -23], 5, 4, 11, 9, 1),
      passo(0.23, 0, [17, -20], [-10, -21], 4, 4, 10, 8, 0.7),
      passo(0.34, -16, [9, -18], [-7, -18], 1, 1, 4, 3, 0.3),
    ],
    duracao: 0.46,
  },
  // Duas mãos no cabo e a lâmina no ombro. Ergue tudo e desce no chão.
  queda: {
    parado: { mao: [5, -21], outra: [8, -18], pes: [-5, 6], giro: -128, inclina: -1 },
    correndo: { mao: [4, -21], outra: [8, -18], giro: -146, inclina: 5 },
    golpe: [
      passo(0.1, -138, [-2, -35], [2, -34], -4, 0, 2, 3, 0.2),
      passo(0.155, -92, [5, -37], [6, -34], -1, -1, 3, 3, 0.6),
      passo(0.185, -30, [13, -26], [10, -25], 4, 2, 8, 5, 1),
      passo(0.215, 14, [14, -11], [9, -13], 6, 5, 10, 6, 0.8),
      passo(0.33, 12, [14, -11], [9, -13], 6, 5, 10, 6, 0.5),
    ],
    duracao: 0.56,
  },
};
