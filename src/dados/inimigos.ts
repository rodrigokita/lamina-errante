/** Os valores multiplicam os números do inimigo comum da região. */
export interface DadosInimigo {
  nome: string;
  comportamento: 'planta' | 'espadachim';
  fatorVida: number;
  fatorAtaque: number;
  fatorAbsorcao: number;
  altura: number;
  velocidade: number;
  /** Distância em que percebe o herói. */
  visao: number;
  /** Até onde se afasta do lugar de origem. */
  coleira: number;
  /** Distância em que para e prepara o golpe. */
  distanciaAtaque: number;
  /** Distância que o golpe alcança. */
  alcanceGolpe: number;
  /** Aviso antes do golpe, em segundos. */
  preparo: number;
  duracaoGolpe: number;
  descanso: number;
  /** Quanto recua ao levar um golpe. */
  recuo: number;
}

export const INIMIGOS = {
  planta: {
    nome: 'Broto de glicínia',
    comportamento: 'planta',
    fatorVida: 0.2,
    fatorAtaque: 0,
    fatorAbsorcao: 0.5,
    altura: 22,
    velocidade: 0,
    visao: 0,
    coleira: 0,
    distanciaAtaque: 0,
    alcanceGolpe: 0,
    preparo: 0,
    duracaoGolpe: 0,
    descanso: 0,
    recuo: 0,
  },
  espadachim: {
    nome: 'Espadachim',
    comportamento: 'espadachim',
    fatorVida: 1,
    fatorAtaque: 1,
    fatorAbsorcao: 1,
    altura: 40,
    velocidade: 42,
    visao: 95,
    coleira: 130,
    distanciaAtaque: 24,
    alcanceGolpe: 32,
    preparo: 0.4,
    duracaoGolpe: 0.18,
    descanso: 0.9,
    recuo: 4,
  },
} satisfies Record<string, DadosInimigo>;

export type IdInimigo = keyof typeof INIMIGOS;
