import type { TipoDano } from './tipos';

export interface DadosArma {
  nome: string;
  tipo: TipoDano;
  danoPorCopia: number;
  /** Segundos entre golpes. */
  recarga: number;
  /** Distância em pixels do mundo. */
  alcance: number;
  /** Metade da abertura do arco, em graus. */
  meioArco: number;
}

export const ARMAS = {
  laminaCurvaComum: {
    nome: 'Lâmina Curva',
    tipo: 'corte',
    danoPorCopia: 10,
    recarga: 1,
    alcance: 38,
    meioArco: 80,
  },
} satisfies Record<string, DadosArma>;

export type IdArma = keyof typeof ARMAS;
