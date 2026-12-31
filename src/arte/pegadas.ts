/**
 * Como Ren segura, carrega e golpeia com cada formato de espada. Ângulo 0 aponta para a frente, 90 para o chão
 * e 180 para trás. Todos os pontos partem do chão debaixo do corpo.
 */
import type { DadosArma } from '../dados/armas';

export type Jeito = DadosArma['forma']['jeito'];
type Par = readonly [x: number, y: number];

export interface Desenho {
  /** Segundos, desde o começo do golpe, em que este desenho sai da tela. */
  ate: number;
  giro: number;
  /** Mão da espada e a outra. */
  mao: Par;
  outra: Par;
  quadril: Par;
  pescoco: Par;
  /** Pé da frente e o de trás: só para os lados. */
  pes: Par;
  vento: number;
  /** De 0 a 1: quanto o giro acontece deitado, na altura da cintura, em vez de em pé. */
  deitado: number;
}

interface Pegada {
  parado: { mao: Par; outra: Par; pes: Par; giro: number; quadril: Par; pescoco: Par };
  /** As mãos correndo partem do pescoço. `solta` diz se a outra mão fica livre para bombear. */
  correndo: { mao: Par; outra: Par; giro: number; solta: boolean };
  /**
   * Arma e segura, bate de uma vez e segura de novo. A lâmina chega no inimigo na hora de BATIDA.mao. São dois
   * golpes que se revezam: o segundo começa de onde o primeiro parou.
   */
  golpes: readonly [Desenho[], Desenho[]];
}

const desenho = (
  ate: number, giro: number, mao: Par, outra: Par, quadril: Par, pescoco: Par, pes: Par, vento: number, deitado = 0,
): Desenho => ({ ate, giro, mao, outra, quadril, pescoco, pes, vento, deitado });

/** Corte de cima a baixo dos espadachins inimigos: ergue, passa, bate, segura, volta. */
export const CORTE_DE_ESPADACHIM: Desenho[] = [
  desenho(0.055, -150, [-8, -30], [8, -22], [-2, -14.5], [-3.5, -25], [6, -7], 0.3),
  desenho(0.085, -60, [9, -31], [2, -19], [1, -14.5], [4, -25], [10, -9], 0.9),
  desenho(0.115, 12, [17, -18], [-8, -20], [4, -12], [10, -21], [14, -11], 1),
  desenho(0.17, 58, [15, -10], [-9, -19], [4.5, -11.5], [10.5, -20], [14, -11], 0.7),
  desenho(0.3, 118, [4, -14], [6, -16], [1, -15], [2, -26], [7, -5], 0.3),
];

export const PEGADA: Record<Jeito, Pegada> = {
  // Saque de samurai: a katana fica na cintura, com a mão no cabo. Agacha, sai com a lâmina para baixo, corta
  // na horizontal e termina com a lâmina jogada para trás. Correndo, vai baixa atrás do quadril.
  arco: {
    parado: { mao: [6, -16], outra: [2, -14], pes: [7, -5], giro: 160, quadril: [0, -15.5], pescoco: [1, -26.5] },
    correndo: { mao: [-9, 11.5], outra: [5, 9], giro: 196, solta: true },
    golpes: [[
      desenho(0.04, 164, [2, -14], [4, -13], [-2, -13], [3, -23], [10, -8], 0.4),
      desenho(0.085, 172, [0, -14], [3, -12.5], [-3, -12], [4, -21], [11, -9], 0.5),
      desenho(0.115, 4, [18, -19], [-8, -17], [4, -12], [11, -20.5], [15, -12], 1, 1),
      desenho(0.145, -78, [6, -26], [-6, -15], [4.5, -11.5], [12, -19.5], [15, -12], 1, 1),
      desenho(0.27, -150, [-6, -25], [9, -12], [4, -11.5], [11.5, -19], [15, -12], 0.8),
      desenho(0.31, -158, [-5, -22], [7, -14], [2, -13.5], [7, -22.5], [11, -8], 0.5),
      desenho(0.35, 158, [5, -16], [3, -13], [0, -14.5], [2.5, -25], [8, -6], 0.3),
    ], [
      // Volta: do alto atrás da cabeça, desce na diagonal e termina baixa, atrás do quadril.
      desenho(0.04, -152, [-7, -29], [7, -20], [-3, -13.5], [-3, -24.5], [7, -10], 0.4),
      desenho(0.085, -140, [-6, -32], [9, -22], [-3.5, -13], [-4.5, -24], [7, -10], 0.4),
      desenho(0.115, 18, [18, -17], [-7, -20], [4, -12], [11, -20], [14, -13], 1, 0.3),
      desenho(0.145, 132, [2, -19], [-9, -21], [4.5, -11], [12.5, -18], [14, -13], 1),
      desenho(0.27, 166, [-7, -13], [10, -22], [4, -11.5], [12, -19], [14, -13], 0.8),
      desenho(0.31, 162, [-3, -14], [7, -17], [2, -13.5], [6.5, -23], [10, -9], 0.5),
      desenho(0.35, 160, [4, -16], [3, -14], [0, -14.5], [2, -25.5], [8, -6], 0.3),
    ]],
  },
  // Guarda de esgrima: ponta virada para o inimigo e a outra mão nas costas. Recolhe e estoca.
  linha: {
    parado: { mao: [9, -18], outra: [-7, -17], pes: [7, -6], giro: -24, quadril: [0, -15.5], pescoco: [0, -26.5] },
    correndo: { mao: [3, 11], outra: [-7, 8], giro: -14, solta: false },
    golpes: [[
      desenho(0.05, -8, [-3, -20], [9, -20], [-4, -13.5], [-4, -24], [5, -10], 0.2),
      desenho(0.095, -4, [-7, -20], [11, -21], [-5.5, -12.5], [-5.5, -22.5], [5, -10], 0.2),
      desenho(0.14, 0, [23, -18], [-11, -21], [5, -11.5], [11.5, -20], [18, -14], 1),
      desenho(0.27, 1, [21, -17.5], [-11, -19], [4.5, -11.5], [11, -20], [18, -14], 0.8),
      desenho(0.32, -14, [12, -18], [-8, -17], [2, -13.5], [4.5, -23.5], [12, -9], 0.4),
      desenho(0.36, -22, [9, -18], [-7, -17], [0.5, -15], [1, -26], [8, -7], 0.3),
    ], [
      // Finta para baixo e estoca de baixo para cima, com o corpo subindo junto.
      desenho(0.05, 14, [2, -14], [-8, -20], [-2, -12], [1, -22], [8, -9], 0.2),
      desenho(0.095, 22, [-3, -12], [-9, -21], [-3, -11], [1, -20.5], [9, -10], 0.2),
      desenho(0.14, -22, [21, -24], [-10, -13], [5, -14], [9, -25], [15, -14], 1),
      desenho(0.27, -20, [19.5, -23], [-10, -14], [4.5, -13.5], [8.5, -24.5], [15, -14], 0.8),
      desenho(0.32, -24, [12, -20], [-8, -17], [2, -14.5], [4, -25], [11, -9], 0.4),
      desenho(0.36, -24, [9, -18], [-7, -17], [0.5, -15], [1, -26], [8, -7], 0.3),
    ]],
  },
  // Duas mãos no cabo e a lâmina no ombro. Ergue tudo na ponta dos pés e desce no chão.
  queda: {
    parado: { mao: [5, -20], outra: [8, -17], pes: [6, -6], giro: -128, quadril: [-0.5, -15], pescoco: [-0.5, -26] },
    correndo: { mao: [-1, 9], outra: [3, 11], giro: -146, solta: false },
    golpes: [[
      desenho(0.05, -136, [1, -26], [4, -24], [-2, -13], [-2.5, -24], [8, -7], 0.2),
      desenho(0.1, -142, [-5, -34], [-1, -33], [-1, -16.5], [-4, -27.5], [8, -7], 0.3),
      desenho(0.16, -148, [-7, -35], [-3, -34], [-1, -17], [-5, -28], [8, -7], 0.3),
      desenho(0.195, -58, [9, -34], [8, -31], [2, -15], [6, -25.5], [12, -9], 1),
      desenho(0.24, 16, [18, -10], [13, -12], [5, -10], [13, -17.5], [16, -11], 1),
      desenho(0.4, 13, [17, -11], [12, -13], [4.5, -11], [12, -19], [16, -11], 0.6),
      desenho(0.45, -40, [12, -19], [10, -17], [2, -13], [5, -23], [11, -8], 0.4),
      desenho(0.5, -110, [6, -20], [8, -18], [0, -14.5], [0.5, -25], [8, -7], 0.3),
    ], [
      // Arrasta a lâmina por trás, no chão, e a traz numa volta inteira por cima.
      desenho(0.05, 170, [-6, -13], [-2, -13], [-1, -12], [4, -21.5], [10, -8], 0.3),
      desenho(0.13, 162, [-9, -11], [-5, -11], [-2, -11], [3, -20], [11, -9], 0.3),
      desenho(0.165, -150, [-6, -31], [-2, -31], [0, -15.5], [-1, -26.5], [10, -9], 0.8),
      desenho(0.195, -62, [9, -34], [8, -31], [3, -16], [7, -26], [12, -10], 1),
      desenho(0.24, 14, [19, -10], [14, -12], [6, -10], [14, -17], [17, -12], 1),
      desenho(0.4, 11, [18, -11], [13, -13], [5.5, -11], [13, -18.5], [17, -12], 0.6),
      desenho(0.45, -40, [12, -19], [10, -17], [2, -13], [5, -23], [11, -8], 0.4),
      desenho(0.5, -110, [6, -20], [8, -18], [0, -14.5], [0.5, -25], [8, -7], 0.3),
    ]],
  },
};

export const duracaoDoGolpe = (jeito: Jeito): number => PEGADA[jeito].golpes[0].at(-1)!.ate;
