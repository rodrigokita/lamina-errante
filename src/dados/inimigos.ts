import { RETORNO } from './balanceamento';
import type { Relacao, TipoDano } from './tipos';

/** Os fatores multiplicam os números do inimigo comum da região. */
export interface DadosInimigo {
  nome: string;
  comportamento: 'planta' | 'espadachim' | 'chefe';
  fatorVida: number;
  fatorAtaque: number;
  fatorAbsorcao: number;
  /** Segundos até voltar. */
  retorno: number;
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
  relacoes: Partial<Record<TipoDano, Relacao>>;
}

export type IdInimigo = 'planta' | 'espadachim' | 'armado' | 'elite' | 'capitao';

const ESPADACHIM: DadosInimigo = {
  nome: 'Espadachim',
  comportamento: 'espadachim',
  fatorVida: 1,
  fatorAtaque: 1,
  fatorAbsorcao: 1,
  retorno: RETORNO.comum,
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
  relacoes: {},
};

export const INIMIGOS: Record<IdInimigo, DadosInimigo> = {
  planta: {
    nome: 'Broto de glicínia',
    comportamento: 'planta',
    fatorVida: 0.2,
    fatorAtaque: 0,
    fatorAbsorcao: 0.2,
    retorno: RETORNO.comum,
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
    relacoes: {},
  },
  espadachim: ESPADACHIM,
  /** Dá uma cópia da arma que carrega, no lugar de atributo. */
  armado: { ...ESPADACHIM, nome: 'Espadachim armado', fatorVida: 1.6, retorno: RETORNO.armado },
  elite: {
    ...ESPADACHIM,
    nome: 'Veterano',
    fatorVida: 4,
    fatorAtaque: 1.5,
    fatorAbsorcao: 3,
    retorno: RETORNO.elite,
    altura: 50,
    velocidade: 38,
    distanciaAtaque: 30,
    alcanceGolpe: 42,
    preparo: 0.55,
    recuo: 1,
  },
  capitao: {
    nome: 'Capitão Renegado',
    comportamento: 'chefe',
    // O plano sugeria 40 e 2: o robô vencia em menos de 5 minutos.
    // Assim ele leva de 9 a 16 (meta da Região 1: 10 a 20).
    fatorVida: 100,
    fatorAtaque: 6,
    fatorAbsorcao: 25,
    retorno: RETORNO.chefe,
    altura: 80,
    velocidade: 40,
    visao: 200,
    coleira: Infinity,
    distanciaAtaque: 46,
    alcanceGolpe: 62,
    preparo: 0.8,
    duracaoGolpe: 0.3,
    descanso: 1.1,
    recuo: 0,
    relacoes: { corte: 'resisteLeve' },
  },
};

export const CHEFE = {
  /** Comprimento e meia largura da investida. */
  investida: 170,
  investidaLargura: 20,
  /** Chance de usar a investida mesmo com o herói perto. */
  chanceInvestida: 0.35,
  /** Espera antes da primeira investida contra quem está longe. */
  esperaLonge: 1.4,
  /** Abaixo desta parte da vida fica mais agressivo. */
  furia: 0.5,
  /** Na fúria, os tempos de aviso e descanso são multiplicados por isto. */
  ritmoFuria: 0.7,
};
