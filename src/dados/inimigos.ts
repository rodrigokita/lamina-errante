import { RETORNO } from './balanceamento';
import type { Relacao, TipoDano } from './tipos';

/** Os fatores multiplicam os números do inimigo comum da região. */
export interface DadosInimigo {
  nome: string;
  comportamento: 'planta' | 'espadachim' | 'lanceiro' | 'bruto' | 'arqueiro' | 'veloz' | 'chefe';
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
  /** Chance de esquivar de um golpe do herói. */
  desvio?: number;
}

export type IdInimigo =
  | 'planta' | 'espadachim' | 'armado' | 'elite' | 'capitao'
  | 'junco' | 'ceifeiro' | 'lanceiro' | 'batedor' | 'couracado' | 'brejeiro'
  | 'cardo' | 'arqueiro' | 'sentinela' | 'sentinelaArmada' | 'monge' | 'lobo' | 'guardiao'
  | 'loboSombra' | 'loboAlfa'
  | 'cogumelo' | 'vulto' | 'vultoArmado' | 'maceiro' | 'guardaLua' | 'tecela'
  | 'brasa' | 'foguista' | 'foguistaArmado' | 'cinzento' | 'caldeireiro' | 'ogro'
  | 'lotus' | 'pescador' | 'pescadorArmado' | 'zarabatana' | 'afogado' | 'barqueiro'
  | 'demonio' | 'demonioVeloz' | 'demonioBruto' | 'rubro';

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

/** Atira de longe, com a linha da flecha marcada no chão, e foge de quem chega perto. */
const ARQUEIRO: DadosInimigo = {
  ...LANCEIRO,
  nome: 'Arqueiro da Crista',
  comportamento: 'arqueiro',
  fatorVida: 0.8,
  velocidade: 62,
  visao: 135,
  coleira: 170,
  distanciaAtaque: 115,
  alcanceGolpe: 165,
  preparo: 0.75,
  duracaoGolpe: 0.15,
  descanso: 1.5,
  da: 'impacto',
};

/** Rodeia o herói, dá o bote em linha e para um instante para respirar. */
const VELOZ: DadosInimigo = {
  ...ESPADACHIM,
  nome: 'Vulto',
  comportamento: 'veloz',
  fatorVida: 0.8,
  velocidade: 105,
  visao: 120,
  coleira: 170,
  distanciaAtaque: 58,
  alcanceGolpe: 85,
  preparo: 0.45,
  duracaoGolpe: 0.2,
  descanso: 1.1,
  recuo: 3,
  desvio: 0.4,
};

const LOBO: DadosInimigo = {
  ...VELOZ,
  nome: 'Lobo do Passo',
  fatorVida: 6,
  fatorAtaque: 1.4,
  fatorAbsorcao: 5,
  retorno: Infinity,
  altura: 30,
  velocidade: 120,
  visao: 140,
  coleira: 400,
  distanciaAtaque: 66,
  alcanceGolpe: 100,
  descanso: 1,
  recuo: 1,
  desvio: 0.25,
  da: 'corte',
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
    // Era 260 e 7: exigia mais de dez idas ao chefe.
    fatorVida: 170,
    fatorAtaque: 6,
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
  cardo: { ...PLANTA, nome: 'Cardo do trovão', da: 'impacto' },
  arqueiro: ARQUEIRO,
  sentinela: { ...LANCEIRO, nome: 'Sentinela do Passo', da: 'corte' },
  sentinelaArmada: { ...LANCEIRO, nome: 'Sentinela armada', fatorVida: 1.6, retorno: RETORNO.armado },
  monge: {
    ...ESPADACHIM,
    nome: 'Monge do Trovão',
    comportamento: 'bruto',
    fatorVida: 4,
    fatorAtaque: 1.6,
    fatorAbsorcao: 3,
    retorno: RETORNO.elite,
    altura: 50,
    velocidade: 46,
    distanciaAtaque: 34,
    alcanceGolpe: 48,
    preparo: 0.8,
    duracaoGolpe: 0.25,
    descanso: 1.2,
    recuo: 0,
    relacoes: { perfuracao: 'resiste' },
    da: 'impacto',
  },
  lobo: LOBO,
  /** Desvia mais que o do trovão. */
  loboSombra: { ...LOBO, nome: 'Lobo da Sombra', velocidade: 130, desvio: 0.35 },
  loboAlfa: {
    ...LOBO,
    nome: 'Alfa da Sombra',
    fatorVida: 14,
    fatorAtaque: 1.8,
    fatorAbsorcao: 10,
    altura: 42,
    velocidade: 125,
    distanciaAtaque: 74,
    alcanceGolpe: 112,
    preparo: 0.6,
    recuo: 0,
    desvio: 0.3,
  },
  guardiao: {
    nome: 'Guardião de Bronze',
    comportamento: 'chefe',
    fatorVida: 300,
    fatorAtaque: 6,
    fatorAbsorcao: 25,
    retorno: RETORNO.chefe,
    altura: 84,
    velocidade: 36,
    visao: 210,
    coleira: Infinity,
    distanciaAtaque: 50,
    alcanceGolpe: 66,
    preparo: 0.95,
    duracaoGolpe: 0.35,
    descanso: 1.1,
    recuo: 0,
    relacoes: { perfuracao: 'resiste', impacto: 'fraco' },
    da: 'impacto',
  },
  cogumelo: { ...PLANTA, nome: 'Cogumelo-lampião', da: 'corte' },
  vulto: { ...VELOZ, nome: 'Vulto Lunar', da: 'corte' },
  vultoArmado: { ...VELOZ, nome: 'Vulto armado', fatorVida: 1.4, desvio: 0.25, retorno: RETORNO.armado },
  maceiro: {
    ...ESPADACHIM,
    nome: 'Maceiro',
    comportamento: 'bruto',
    fatorVida: 1.3,
    fatorAtaque: 1.2,
    velocidade: 48,
    distanciaAtaque: 32,
    alcanceGolpe: 46,
    preparo: 0.75,
    duracaoGolpe: 0.22,
    descanso: 1.2,
    recuo: 2,
    da: 'corte',
  },
  guardaLua: {
    ...ESPADACHIM,
    nome: 'Guarda-Lua',
    comportamento: 'bruto',
    fatorVida: 4,
    fatorAtaque: 1.6,
    fatorAbsorcao: 3,
    retorno: RETORNO.elite,
    altura: 52,
    velocidade: 44,
    distanciaAtaque: 36,
    alcanceGolpe: 50,
    preparo: 0.85,
    duracaoGolpe: 0.25,
    descanso: 1.2,
    recuo: 0,
    relacoes: { corte: 'normal', impacto: 'resiste', perfuracao: 'fraco' },
    da: 'perfuracao',
  },
  tecela: {
    nome: 'Tecelã Noturna',
    comportamento: 'chefe',
    fatorVida: 420,
    fatorAtaque: 6,
    fatorAbsorcao: 25,
    retorno: RETORNO.chefe,
    altura: 80,
    velocidade: 52,
    visao: 210,
    coleira: Infinity,
    distanciaAtaque: 52,
    alcanceGolpe: 62,
    preparo: 0.85,
    duracaoGolpe: 0.3,
    descanso: 1,
    recuo: 0,
    relacoes: { corte: 'fraco', impacto: 'resiste' },
    da: 'corte',
    desvio: 0.1,
  },
  brasa: { ...PLANTA, nome: 'Flor de brasa', da: 'perfuracao' },
  foguista: { ...ESPADACHIM, nome: 'Foguista', velocidade: 72, da: 'perfuracao' },
  foguistaArmado: { ...ESPADACHIM, nome: 'Foguista armado', fatorVida: 1.6, velocidade: 72, retorno: RETORNO.armado },
  cinzento: { ...VELOZ, nome: 'Cinzento', desvio: 0.25, da: 'corte' },
  caldeireiro: {
    ...ESPADACHIM,
    nome: 'Caldeireiro',
    comportamento: 'bruto',
    fatorVida: 4,
    fatorAtaque: 1.6,
    fatorAbsorcao: 3,
    retorno: RETORNO.elite,
    altura: 52,
    velocidade: 44,
    distanciaAtaque: 36,
    alcanceGolpe: 50,
    preparo: 0.85,
    duracaoGolpe: 0.25,
    descanso: 1.2,
    recuo: 0,
    relacoes: { corte: 'resiste', perfuracao: 'normal', impacto: 'fraco' },
    da: 'impacto',
  },
  ogro: {
    nome: 'Ogro das Caldeiras',
    comportamento: 'chefe',
    fatorVida: 340,
    fatorAtaque: 6,
    fatorAbsorcao: 25,
    retorno: RETORNO.chefe,
    altura: 86,
    velocidade: 42,
    visao: 210,
    coleira: Infinity,
    distanciaAtaque: 54,
    alcanceGolpe: 70,
    preparo: 0.95,
    duracaoGolpe: 0.35,
    descanso: 1.1,
    recuo: 0,
    relacoes: { corte: 'resiste', perfuracao: 'fraco' },
    da: 'perfuracao',
  },
  lotus: { ...PLANTA, nome: 'Lótus-lampião', da: 'corte' },
  pescador: { ...LANCEIRO, nome: 'Pescador do mangue', da: 'corte' },
  pescadorArmado: { ...LANCEIRO, nome: 'Pescador armado', fatorVida: 1.6, retorno: RETORNO.armado },
  zarabatana: { ...ARQUEIRO, nome: 'Sopradora de dardos', da: 'impacto' },
  afogado: {
    ...ESPADACHIM,
    nome: 'Afogado',
    comportamento: 'bruto',
    fatorVida: 4,
    fatorAtaque: 1.6,
    fatorAbsorcao: 3,
    retorno: RETORNO.elite,
    altura: 52,
    velocidade: 40,
    distanciaAtaque: 36,
    alcanceGolpe: 50,
    preparo: 0.9,
    duracaoGolpe: 0.25,
    descanso: 1.3,
    recuo: 0,
    relacoes: { perfuracao: 'resiste', corte: 'normal', impacto: 'fraco' },
    da: 'impacto',
  },
  barqueiro: {
    nome: 'Barqueiro sem Rosto',
    comportamento: 'chefe',
    fatorVida: 380,
    fatorAtaque: 6,
    fatorAbsorcao: 25,
    retorno: RETORNO.chefe,
    altura: 84,
    velocidade: 48,
    visao: 210,
    coleira: Infinity,
    distanciaAtaque: 56,
    alcanceGolpe: 68,
    preparo: 0.85,
    duracaoGolpe: 0.32,
    descanso: 1,
    recuo: 0,
    relacoes: { corte: 'fraco', perfuracao: 'resiste' },
    da: 'corte',
  },
  demonio: { ...ESPADACHIM, nome: 'Demônio', velocidade: 74, visao: 600, coleira: 1000 },
  demonioVeloz: { ...VELOZ, nome: 'Demônio ligeiro', visao: 600, coleira: 1000, desvio: 0.15, fatorVida: 0.7 },
  demonioBruto: {
    ...ESPADACHIM,
    nome: 'Demônio bruto',
    comportamento: 'bruto',
    fatorVida: 1.8,
    fatorAtaque: 1.4,
    fatorAbsorcao: 2,
    altura: 48,
    velocidade: 46,
    visao: 600,
    coleira: 1000,
    distanciaAtaque: 32,
    alcanceGolpe: 46,
    preparo: 0.8,
    duracaoGolpe: 0.22,
    descanso: 1.2,
    recuo: 1,
  },
  /** Topo da Torre: o homem que venceu Ren na abertura. */
  rubro: {
    nome: 'Rubro',
    comportamento: 'chefe',
    fatorVida: 420,
    fatorAtaque: 6,
    fatorAbsorcao: 25,
    retorno: RETORNO.chefe,
    altura: 64,
    velocidade: 74,
    visao: 600,
    coleira: Infinity,
    distanciaAtaque: 46,
    alcanceGolpe: 58,
    preparo: 0.7,
    duracaoGolpe: 0.28,
    descanso: 0.8,
    recuo: 0,
    relacoes: { corte: 'normal', perfuracao: 'normal', impacto: 'normal' },
    da: 'corte',
    desvio: 0.1,
  },
};

/** Os lobos das caçadas de Kiba: um por vez, e não voltam. */
export const ehLobo = (especie: IdInimigo): boolean => especie === 'lobo' || especie === 'loboSombra' || especie === 'loboAlfa';

export function porteDe(especie: IdInimigo): 'planta' | 'comum' | 'forte' {
  const { comportamento, altura } = INIMIGOS[especie];
  if (comportamento === 'planta') return 'planta';
  return comportamento === 'chefe' || altura >= 50 || ehLobo(especie) ? 'forte' : 'comum';
}

/** Tinta que cada um deixa. Plantas não deixam nada. */
export function tintaDe(especie: IdInimigo): number {
  const { comportamento, altura } = INIMIGOS[especie];
  if (comportamento === 'planta') return 0;
  if (comportamento === 'chefe') return 20;
  return altura >= 50 || ehLobo(especie) ? 5 : 1;
}

export type Jeito = 'giro' | 'investida' | 'salto' | 'estocada' | 'pancada' | 'flecha' | 'bote' | 'raio';

/** Golpes de cada chefe e a chance de cada um, com o herói perto e longe. */
export const GOLPES_DO_CHEFE: Partial<Record<IdInimigo, { perto: [Jeito, number][]; longe: [Jeito, number][] }>> = {
  capitao: { perto: [['investida', 0.35], ['giro', 1]], longe: [['investida', 1]] },
  brejeiro: { perto: [['salto', 0.25], ['investida', 0.55], ['giro', 1]], longe: [['salto', 0.5], ['investida', 1]] },
  guardiao: { perto: [['raio', 0.3], ['salto', 0.5], ['giro', 1]], longe: [['raio', 0.65], ['salto', 1]] },
  tecela: { perto: [['raio', 0.35], ['investida', 0.6], ['giro', 1]], longe: [['raio', 0.6], ['investida', 1]] },
  ogro: { perto: [['raio', 0.25], ['salto', 0.55], ['giro', 1]], longe: [['raio', 0.5], ['salto', 1]] },
  barqueiro: { perto: [['raio', 0.25], ['investida', 0.55], ['giro', 1]], longe: [['raio', 0.45], ['investida', 1]] },
  rubro: { perto: [['investida', 0.35], ['salto', 0.55], ['giro', 1]], longe: [['investida', 0.5], ['raio', 0.8], ['salto', 1]] },
};

/** Meia largura da faixa da estocada dos lanceiros e raio da pancada dos brutos. */
export const LARGURA_ESTOCADA = 9;
export const RAIO_PANCADA = 34;
export const LARGURA_FLECHA = 7;
/** Meia largura do bote e tempo que o veloz passa rodeando antes dele. */
export const LARGURA_BOTE = 13;
export const TEMPO_RODEANDO = 0.8;

export const CHEFE = {
  /** Comprimento e meia largura da investida. */
  investida: 170,
  investidaLargura: 20,
  /** Raio da área em que o chefe cai depois do salto. */
  salto: 44,
  /** Golpe à distância, em cima do herói. Na fúria caem três, com este espaço entre eles. */
  raio: 32,
  raioEspaco: 72,
  /** Espera antes da primeira investida contra quem está longe. */
  esperaLonge: 1.4,
  /** Abaixo desta parte da vida fica mais agressivo. */
  furia: 0.5,
  /** Na fúria, os tempos de aviso e descanso são multiplicados por isto. */
  ritmoFuria: 0.7,
};
