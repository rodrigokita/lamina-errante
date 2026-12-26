import { RETORNO } from './balanceamento';
import type { Relacao, TipoDano } from './tipos';

/** Os fatores multiplicam os números do inimigo comum da região. */
export interface DadosInimigo {
  nome: string;
  comportamento: 'planta' | 'espadachim' | 'lanceiro' | 'bruto' | 'chefe';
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
  /** Diferenças em relação à fraqueza da região. */
  relacoes: Partial<Record<TipoDano, Relacao>>;
  /** Tipo do dano que ele dá ao ser absorvido, quando não é o da região. */
  da?: TipoDano;
}

export type IdInimigo =
  | 'planta' | 'espadachim' | 'armado' | 'elite' | 'capitao'
  | 'junco' | 'ceifeiro' | 'lanceiro' | 'batedor' | 'couracado' | 'brejeiro';

const ESPADACHIM: DadosInimigo = {
  nome: 'Espadachim',
  comportamento: 'espadachim',
  fatorVida: 1,
  fatorAtaque: 1,
  fatorAbsorcao: 1,
  retorno: RETORNO.comum,
  altura: 40,
  velocidade: 64,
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

const PLANTA: DadosInimigo = {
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
};

/** Fica a uma lança de distância e avisa a estocada com uma faixa no chão. */
const LANCEIRO: DadosInimigo = {
  ...ESPADACHIM,
  nome: 'Lanceiro',
  comportamento: 'lanceiro',
  velocidade: 58,
  visao: 110,
  coleira: 150,
  distanciaAtaque: 58,
  alcanceGolpe: 74,
  preparo: 0.6,
  duracaoGolpe: 0.2,
  descanso: 1,
  da: 'perfuracao',
};

export const INIMIGOS: Record<IdInimigo, DadosInimigo> = {
  planta: PLANTA,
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
    velocidade: 56,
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
  junco: { ...PLANTA, nome: 'Tufo de junco', da: 'perfuracao' },
  ceifeiro: { ...ESPADACHIM, nome: 'Ceifeiro', velocidade: 70, da: 'corte' },
  lanceiro: LANCEIRO,
  batedor: { ...LANCEIRO, nome: 'Batedor armado', fatorVida: 1.6, retorno: RETORNO.armado },
  couracado: {
    ...ESPADACHIM,
    nome: 'Couraçado',
    comportamento: 'bruto',
    fatorVida: 4,
    fatorAtaque: 1.6,
    fatorAbsorcao: 3,
    retorno: RETORNO.elite,
    altura: 50,
    velocidade: 40,
    distanciaAtaque: 34,
    alcanceGolpe: 46,
    preparo: 0.9,
    duracaoGolpe: 0.25,
    descanso: 1.3,
    recuo: 0,
    relacoes: { corte: 'resiste', perfuracao: 'normal', impacto: 'fraco' },
    da: 'impacto',
  },
  brejeiro: {
    nome: 'Lanceiro do Brejo',
    comportamento: 'chefe',
    fatorVida: 260,
    fatorAtaque: 7,
    fatorAbsorcao: 25,
    retorno: RETORNO.chefe,
    altura: 78,
    velocidade: 46,
    visao: 200,
    coleira: Infinity,
    distanciaAtaque: 56,
    alcanceGolpe: 66,
    preparo: 0.85,
    duracaoGolpe: 0.32,
    descanso: 1.1,
    recuo: 0,
    relacoes: { corte: 'resiste', perfuracao: 'fraco' },
    da: 'perfuracao',
  },
};

export type Jeito = 'giro' | 'investida' | 'salto' | 'estocada' | 'pancada';

/** Golpes de cada chefe e a chance de cada um, com o herói perto e longe. */
export const GOLPES_DO_CHEFE: Partial<Record<IdInimigo, { perto: [Jeito, number][]; longe: [Jeito, number][] }>> = {
  capitao: { perto: [['investida', 0.35], ['giro', 1]], longe: [['investida', 1]] },
  brejeiro: { perto: [['salto', 0.25], ['investida', 0.55], ['giro', 1]], longe: [['salto', 0.5], ['investida', 1]] },
};

/** Meia largura da faixa da estocada dos lanceiros e raio da pancada dos brutos. */
export const LARGURA_ESTOCADA = 9;
export const RAIO_PANCADA = 34;

export const CHEFE = {
  /** Comprimento e meia largura da investida. */
  investida: 170,
  investidaLargura: 20,
  /** Raio da área em que o chefe cai depois do salto. */
  salto: 44,
  /** Espera antes da primeira investida contra quem está longe. */
  esperaLonge: 1.4,
  /** Abaixo desta parte da vida fica mais agressivo. */
  furia: 0.5,
  /** Na fúria, os tempos de aviso e descanso são multiplicados por isto. */
  ritmoFuria: 0.7,
};
