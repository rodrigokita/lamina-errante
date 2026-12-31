/** Torre e Caçada Sombria: lutas fora do mapa. */
import type { IdArma } from './armas';
import type { IdInimigo } from './inimigos';
import type { IdPeca } from './pecas';
import type { DadosRegiao, IdRegiao, LugarInimigo } from './regioes';
import type { TipoDano } from './tipos';

export const TORRE = {
  andares: 30,
  /** Quanto cada andar é mais forte que o de baixo. */
  cresce: 1.07,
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

/** A cada cinco andares, alguém forte com uma arma. O Elmo da Lua protege logo dos cinco seguintes. */
export const GUARDAS: Record<number, { especie: IdInimigo; arma: IdArma; peca?: IdPeca }> = {
  5: { especie: 'monge', arma: 'espadaLargaLendaria', peca: 'elmoLua' },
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
      // Rubro, no topo, aguenta os três tipos do mesmo jeito.
      fraqueza: andar === TORRE.andares ? null : fraqueza,
      // Os chefes daqui têm centenas de vezes a vida do comum: sozinhos no andar, um quarto basta.
      vida: 90_000 * forca * (andar % 10 === 0 ? 0.25 : 1),
      ataque: 30_000 * forca * (andar % 10 === 0 ? 0.6 : 1),
      danoAbsorvido: 12 * forca,
      vidaAbsorvida: 600 * forca,
      tipoDanoAbsorvido: fraqueza,
    },
    lugares: guarda
      ? [{ ...guarda, x: 370, y: 300 }]
      : GRUPOS[andar % GRUPOS.length].map((especie, i) => ({ especie, ...LUGARES[i] })),
  };
}

/** O que cada chefe da Caçada faz de diferente. */
export type Poder = 'casca' | 'cura' | 'fogo' | 'roubo' | 'caras' | 'veneno' | 'bando';

/** Uma noite da Caçada: o chefe, o poder dele e o que muda nos demônios. */
export interface Noite {
  dia: string;
  chefe: IdInimigo;
  poder: Poder;
  /** O que o chefe faz, para a janela da Caçada. */
  sobre: string;
  /** O que muda na noite. */
  regra: string;
  fraqueza?: TipoDano;
  /** Quanto os demônios são mais rápidos. */
  pressa?: number;
  /** Soma na chance de golpe crítico. */
  critico?: number;
  /** Quanto as armas do herói são mais rápidas. */
  armas?: number;
  /** Quanto muda a vida e a força que os demônios dão. */
  vida?: number;
  absorcao?: number;
  /** A mítica da última meta deste chefe. */
  mitica: IdArma;
  /** O que esta noite dá depois da Torre vencida. */
  depois: IdArma;
}

/** Uma por dia da semana, a partir de domingo. */
export const NOITES: Noite[] = [
  {
    dia: 'Domingo', chefe: 'cascoVelho', poder: 'casca', armas: 1.4,
    sobre: 'Fecha uma casca que segura os golpes. Quebre a casca para ferir.',
    regra: 'Suas armas batem 40% mais rápido.',
    mitica: 'espadaLargaMitica', depois: 'espadaRetaMitica',
  },
  {
    dia: 'Segunda', chefe: 'maeRaiz', poder: 'cura', fraqueza: 'corte',
    sobre: 'Cria raízes e recupera vida sem parar. Bata forte e depressa.',
    regra: 'Todos são fracos a corte.',
    mitica: 'laminaCurvaLunar', depois: 'laminaCurvaLunar',
  },
  {
    dia: 'Terça', chefe: 'tresBrasas', poder: 'fogo', pressa: 1.25, vida: 0.8,
    sobre: 'Nasce furioso: o fogo dele cai em três lugares de uma vez.',
    regra: 'Todos são mais rápidos, mas têm menos vida.',
    mitica: 'laminaCurvaLunar', depois: 'laminaCurvaMitica',
  },
  {
    dia: 'Quarta', chefe: 'sanguessuga', poder: 'roubo', fraqueza: 'perfuracao',
    sobre: 'Cada golpe dela em você devolve vida para ela.',
    regra: 'Todos são fracos a perfuração.',
    mitica: 'espadaRetaLunar', depois: 'espadaRetaLunar',
  },
  {
    dia: 'Quinta', chefe: 'milCaras', poder: 'caras', critico: 0.3,
    sobre: 'Troca de máscara, e a fraqueza muda junto. Leve armas de tipos diferentes.',
    regra: 'Golpes críticos saem muito mais: +30% de chance.',
    mitica: 'espadaRetaLunar', depois: 'espadaRetaMitica',
  },
  {
    dia: 'Sexta', chefe: 'lacraia', poder: 'veneno', fraqueza: 'impacto',
    sobre: 'O golpe dela envenena: você perde vida por alguns segundos.',
    regra: 'Todos são fracos a impacto.',
    mitica: 'espadaLargaMitica', depois: 'espadaLargaMitica',
  },
  {
    dia: 'Sábado', chefe: 'tambor', poder: 'bando', vida: 1.3, absorcao: 1.5,
    sobre: 'Bate o tambor e chama demônios no meio da luta.',
    regra: 'Todos têm mais vida, mas dão mais força.',
    mitica: 'espadaLargaMitica', depois: 'laminaCurvaLunar',
  },
];

export const CACADA = {
  duracao: 180,
  /** Segundos entre o último demônio cair e o chefe chegar, e entre o chefe cair e a próxima etapa. */
  pausa: 1.2,
  /** Em relação ao inimigo comum da última região vencida. */
  vida: 1.2,
  ataque: 0.8,
  absorcao: 0.5,
  /** Quanto cada etapa é mais forte que a anterior. */
  cresce: { vida: 1.35, ataque: 1.18, absorcao: 1.08 },
  /** Parte da vida que volta ao vencer uma etapa. */
  folego: 0.25,
  /** Etapas para cada cópia de arma no fim, e o máximo de cópias. */
  etapasPorCopia: 3,
  maximoDeCopias: 2,
  /** Distância mínima do herói para um demônio aparecer. */
  longe: 110,
  /** Quem vem em cada etapa, antes do chefe. */
  demonios: ['demonio', 'demonioVeloz', 'demonio', 'demonioBruto', 'demonioVeloz'] as IdInimigo[],
};

/** Prêmios que cada chefe dá uma vez só. O último é a mítica da noite, e pede as seis regiões vencidas. */
export const METAS: ({ etapa: number } & ({ copias: number } | { tinta: number } | { mitica: true }))[] = [
  { etapa: 3, copias: 3 },
  { etapa: 5, tinta: 60 },
  { etapa: 7, copias: 6 },
  { etapa: 10, mitica: true },
];

export const PODER = {
  /** Vida da casca, em parte da vida do chefe, e segundos até fechar outra. */
  casca: { vida: 0.3, volta: 7 },
  /** Parte da vida que volta por segundo. */
  cura: 0.02,
  /** Quanto do dano no herói vira vida, em parte da vida máxima do chefe por parte da vida do herói. */
  roubo: 0.8,
  /** Segundos com cada máscara. */
  caras: 6,
  /** Parte do dano do golpe que sai a cada segundo, por quantos segundos. */
  veneno: { parte: 0.25, duracao: 4 },
  /** Abaixo destas partes da vida, chama gente. */
  bando: { quando: [0.7, 0.35], quantos: 2 },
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
