/** Torre e Caçada Sombria: lutas fora do mapa. */
import type { IdArma } from './armas';
import type { IdInimigo } from './inimigos';
import type { DadosRegiao, IdRegiao, LugarInimigo } from './regioes';
import type { TipoDano } from './tipos';

export const TORRE = {
  andares: 30,
  /** Quanto cada andar é mais forte que o de baixo. */
  cresce: 1.12,
  /** Segundos entre vencer um andar e chegar ao próximo. */
  subida: 1.5,
  chefes: ['capitao', 'brejeiro', 'guardiao', 'tecela', 'ogro', 'barqueiro'] as IdInimigo[],
};

const TIPOS: TipoDano[] = ['corte', 'perfuracao', 'impacto'];

const GRUPOS: IdInimigo[][] = [
  ['foguista', 'foguista', 'cinzento'],
  ['pescador', 'zarabatana', 'pescador'],
  ['maceiro', 'vulto', 'maceiro'],
  ['sentinela', 'arqueiro', 'sentinela'],
  ['vulto', 'cinzento', 'vulto'],
  ['foguista', 'zarabatana', 'maceiro'],
];
const LUGARES = [{ x: 290, y: 245 }, { x: 400, y: 300 }, { x: 310, y: 365 }];

/** A cada cinco andares, alguém forte com uma arma. */
const GUARDAS: Record<number, { especie: IdInimigo; arma: IdArma }> = {
  5: { especie: 'monge', arma: 'espadaLargaLendaria' },
  10: { especie: 'guardiao', arma: 'espadaRetaLendaria' },
  15: { especie: 'afogado', arma: 'laminaCurvaLendaria' },
  20: { especie: 'tecela', arma: 'espadaLargaLendaria' },
  25: { especie: 'caldeireiro', arma: 'espadaRetaLendaria' },
  30: { especie: 'rubro', arma: 'laminaCurvaMitica' },
};

export function andarDaTorre(andar: number): { regiao: DadosRegiao; lugares: LugarInimigo[] } {
  const guarda = GUARDAS[andar];
  const forca = TORRE.cresce ** (andar - 1);
  // O tipo muda a cada cinco andares, junto com o guarda.
  const bloco = Math.floor((andar - 1) / 5);
  const fraqueza = TIPOS[bloco % 3];
  return {
    regiao: {
      nome: `Torre: andar ${andar}`,
      inimigosUsam: TIPOS[(bloco + 1) % 3],
      fraqueza,
      // Os chefes daqui têm centenas de vezes a vida do comum: sozinhos no andar, um quarto basta.
      vida: 7_000_000 * forca * (andar % 10 === 0 ? 0.25 : 1),
      ataque: 1_100_000 * forca * (andar % 10 === 0 ? 0.6 : 1),
      danoAbsorvido: 25_000 * forca,
      vidaAbsorvida: 250_000 * forca,
      tipoDanoAbsorvido: fraqueza,
    },
    lugares: guarda
      ? [{ ...guarda, x: 370, y: 300 }]
      : GRUPOS[andar % GRUPOS.length].map((especie, i) => ({ especie, ...LUGARES[i] })),
  };
}

export interface Regra {
  nome: string;
  texto: string;
  fraqueza?: TipoDano;
  /** Quanto os demônios são mais rápidos. */
  pressa?: number;
  /** Soma na chance de golpe crítico. */
  critico?: number;
  /** Quanto as armas do herói são mais rápidas. */
  armas?: number;
  vida?: number;
  /** Quantos pontos vale cada demônio. */
  vale?: number;
}

/** Uma por dia da semana, a partir de domingo. */
export const REGRAS: Regra[] = [
  { nome: 'Mãos de vento', texto: 'Suas armas batem 40% mais rápido.', armas: 1.4 },
  { nome: 'Noite do corte', texto: 'Os demônios são fracos a corte.', fraqueza: 'corte' },
  { nome: 'Pés de brasa', texto: 'Os demônios são mais rápidos, e cada um vale 2.', pressa: 1.35, vale: 2 },
  { nome: 'Noite da ponta', texto: 'Os demônios são fracos a perfuração.', fraqueza: 'perfuracao' },
  { nome: 'Olho da lua', texto: 'Golpes críticos saem muito mais: +30% de chance.', critico: 0.3 },
  { nome: 'Noite do peso', texto: 'Os demônios são fracos a impacto.', fraqueza: 'impacto' },
  { nome: 'Couro grosso', texto: 'Os demônios têm o dobro da vida, e cada um vale 2.', vida: 2, vale: 2 },
];

export const CACADA = {
  duracao: 180,
  /** Segundos até outro demônio tomar o lugar do que caiu. */
  retorno: 1.2,
  /** Segundos até a vida dos demônios dobrar. O ataque cresce mais devagar. */
  dobra: 40,
  vida: 1.8,
  ataque: 0.9,
  absorcao: 0.5,
  /** Pontos para cada cópia de arma no fim, e o máximo de cópias. */
  pontosPorCopia: 20,
  maximoDeCopias: 4,
  /** Distância mínima do herói para um demônio aparecer. */
  longe: 110,
  demonios: ['demonio', 'demonioVeloz', 'demonio', 'demonioBruto', 'demonio', 'demonioVeloz', 'demonio'] as IdInimigo[],
};

/** Pela última região vencida: sempre do tipo que é fraqueza na seguinte. */
export const ARMA_DA_CACADA: Partial<Record<IdRegiao, IdArma>> = {
  1: 'espadaRetaComum',
  2: 'espadaLargaIncomum',
  3: 'laminaCurvaRara',
  4: 'espadaRetaRara',
  5: 'laminaCurvaEpica',
  6: 'espadaLargaEpica',
};
