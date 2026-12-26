import type { TipoDano } from './tipos';

export type Raridade = 'comum' | 'incomum' | 'raro' | 'epico' | 'lendario' | 'mitico';

export const RARIDADES: Record<Raridade, { nome: string; cor: string }> = {
  comum: { nome: 'Comum', cor: '#8d8a94' },
  incomum: { nome: 'Incomum', cor: '#4f9e58' },
  raro: { nome: 'Raro', cor: '#3f78c9' },
  epico: { nome: 'Épico', cor: '#8a4fc4' },
  lendario: { nome: 'Lendário', cor: '#d19a2e' },
  mitico: { nome: 'Mítico', cor: '#c23a3a' },
};

export interface DadosArma {
  nome: string;
  raridade: Raridade;
  tipo: TipoDano;
  danoPorCopia: number;
  /** Segundos entre golpes. */
  recarga: number;
  /** Distância em pixels do mundo. */
  alcance: number;
  /** Arco pega vários em volta; linha atravessa quem estiver na frente. */
  forma: { jeito: 'arco'; meioArco: number } | { jeito: 'linha'; meiaLargura: number };
}

export type IdArma = 'laminaCurvaComum' | 'espadaRetaComum';

export const ARMAS: Record<IdArma, DadosArma> = {
  laminaCurvaComum: {
    nome: 'Lâmina Curva',
    raridade: 'comum',
    tipo: 'corte',
    danoPorCopia: 10,
    recarga: 1,
    alcance: 38,
    forma: { jeito: 'arco', meioArco: 80 },
  },
  espadaRetaComum: {
    nome: 'Espada Reta',
    raridade: 'comum',
    tipo: 'perfuracao',
    danoPorCopia: 13,
    recarga: 1.3,
    alcance: 70,
    forma: { jeito: 'linha', meiaLargura: 12 },
  },
};

/** Espaços da barra de baixo e como cada um abre. */
export const ESPACOS_DE_ARMA = [
  'Aberto desde o começo.',
  'Vença o chefe da Região 1.',
  'Complete a missão da Região 3.',
  'Complete a missão da Região 6.',
  'Chegue ao topo da Torre.',
];
export const ESPACOS_DE_PECA = [
  { nome: 'Cabeça', comoAbre: 'Vença o chefe da Região 4.' },
  { nome: 'Corpo', comoAbre: 'Vença o chefe da Região 5.' },
];
