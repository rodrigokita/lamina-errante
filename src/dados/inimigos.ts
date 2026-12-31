import { RETORNO } from './balanceamento';
import type { Relacao, TipoDano } from './tipos';

/** Os fatores multiplicam os números do inimigo comum da região. */
export interface DadosInimigo {
  nome: string;
  classe: 'planta' | 'normal' | 'elite' | 'chefe';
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
  /** Distância em que para e bate. */
  distanciaAtaque: number;
  /** Segundos com a arma erguida antes de bater. Não é aviso: o golpe sempre pega. */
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
  /** Só dos chefes: segundos com a área marcada no chão antes do golpe especial. */
  aviso?: number;
}

export type IdInimigo =
  | 'planta' | 'espadachim' | 'armado' | 'elite' | 'capitao'
  | 'junco' | 'ceifeiro' | 'lanceiro' | 'batedor' | 'couracado' | 'brejeiro'
  | 'cardo' | 'arqueiro' | 'sentinela' | 'sentinelaArmada' | 'monge' | 'lobo' | 'guardiao'
  | 'loboSombra' | 'loboAlfa'
  | 'cogumelo' | 'vulto' | 'vultoArmado' | 'maceiro' | 'guardaLua' | 'tecela'
  | 'brasa' | 'foguista' | 'foguistaArmado' | 'cinzento' | 'caldeireiro' | 'ogro'
  | 'lotus' | 'pescador' | 'pescadorArmado' | 'zarabatana' | 'afogado' | 'barqueiro'
  | 'demonio' | 'demonioVeloz' | 'demonioBruto' | 'rubro'
  | 'cascoVelho' | 'maeRaiz' | 'tresBrasas' | 'sanguessuga' | 'milCaras' | 'lacraia' | 'tambor';

const ESPADACHIM: DadosInimigo = {
  nome: 'Espadachim',
  classe: 'normal',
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
  preparo: 0.3,
  duracaoGolpe: 0.18,
  descanso: 0.9,
  recuo: 4,
  relacoes: {},
};

/** Só daqui para cima caem espadas e peças. Quem usa o molde pode trocar a altura e o ritmo. */
const ELITE = { classe: 'elite', fatorVida: 4, fatorAtaque: 1.3, retorno: RETORNO.elite, recuo: 1 } as const;

const PLANTA: DadosInimigo = {
  nome: 'Broto de glicínia',
  classe: 'planta',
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
  preparo: 0,
  duracaoGolpe: 0,
  descanso: 0,
  recuo: 0,
  relacoes: {},
};

/** Estoca a uma lança de distância. */
const LANCEIRO: DadosInimigo = {
  ...ESPADACHIM,
  nome: 'Lanceiro',
  comportamento: 'lanceiro',
  velocidade: 58,
  visao: 110,
  coleira: 150,
  distanciaAtaque: 58,
  duracaoGolpe: 0.2,
  descanso: 1,
  da: 'perfuracao',
};

/** Atira de longe. Bate menos: aguenta pouco, mas começa antes. */
const ARQUEIRO: DadosInimigo = {
  ...LANCEIRO,
  nome: 'Arqueiro da Crista',
  comportamento: 'arqueiro',
  fatorVida: 0.8,
  velocidade: 62,
  visao: 135,
  coleira: 170,
  distanciaAtaque: 115,
  preparo: 0.4,
  duracaoGolpe: 0.15,
  descanso: 1.5,
  da: 'impacto',
};

/** Corre e esquiva. */
const VELOZ: DadosInimigo = {
  ...ESPADACHIM,
  nome: 'Vulto',
  comportamento: 'veloz',
  fatorVida: 0.8,
  velocidade: 105,
  visao: 120,
  coleira: 170,
  distanciaAtaque: 26,
  preparo: 0.2,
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
  altura: 40,
  velocidade: 120,
  visao: 140,
  coleira: 400,
  distanciaAtaque: 30,
  descanso: 1,
  recuo: 1,
  desvio: 0.25,
  da: 'corte',
};

/** Chefes da Caçada: menores que os das regiões, porque voltam a cada etapa. */
const DA_CACADA: DadosInimigo = {
  nome: '',
  classe: 'chefe',
  comportamento: 'chefe',
  fatorVida: 13,
  fatorAtaque: 3,
  fatorAbsorcao: 3,
  retorno: Infinity,
  altura: 62,
  velocidade: 70,
  visao: 1000,
  coleira: Infinity,
  distanciaAtaque: 42,
  preparo: 0.3,
  aviso: 0.8,
  duracaoGolpe: 0.28,
  descanso: 0.9,
  recuo: 0,
  relacoes: {},
};

export const INIMIGOS: Record<IdInimigo, DadosInimigo> = {
  planta: PLANTA,
  espadachim: ESPADACHIM,
  armado: { ...ESPADACHIM, ...ELITE, nome: 'Espadachim armado', altura: 48 },
  elite: {
    ...ESPADACHIM,
    nome: 'Veterano',
    ...ELITE,
    altura: 50,
    velocidade: 56,
    distanciaAtaque: 30,
    recuo: 1,
  },
  capitao: {
    nome: 'Capitão Renegado',
    classe: 'chefe',
    comportamento: 'chefe',
    // O plano sugeria 40 e 2: o robô vencia em menos de 5 minutos.
    // Assim ele leva de 9 a 16 (meta da Região 1: 10 a 20).
    fatorVida: 50,
    fatorAtaque: 9,
    fatorAbsorcao: 25,
    retorno: RETORNO.chefe,
    altura: 80,
    velocidade: 40,
    visao: 200,
    coleira: Infinity,
    distanciaAtaque: 46,
    preparo: 0.35,
    aviso: 0.8,
    duracaoGolpe: 0.3,
    descanso: 1.1,
    recuo: 0,
    relacoes: { corte: 'resisteLeve' },
  },
  junco: { ...PLANTA, nome: 'Tufo de junco', da: 'perfuracao' },
  ceifeiro: { ...ESPADACHIM, nome: 'Ceifeiro', velocidade: 70, da: 'corte' },
  lanceiro: LANCEIRO,
  batedor: { ...LANCEIRO, ...ELITE, nome: 'Batedor armado', altura: 48 },
  couracado: {
    ...ESPADACHIM,
    nome: 'Couraçado',
    ...ELITE,
    comportamento: 'bruto',
    altura: 50,
    velocidade: 40,
    distanciaAtaque: 34,
    preparo: 0.45,
    duracaoGolpe: 0.25,
    descanso: 1.3,
    recuo: 0,
    relacoes: { corte: 'resiste', perfuracao: 'normal', impacto: 'fraco' },
    da: 'impacto',
  },
  brejeiro: {
    nome: 'Lanceiro do Brejo',
    classe: 'chefe',
    comportamento: 'chefe',
    // Era 260 e 7: exigia mais de dez idas ao chefe.
    fatorVida: 95,
    fatorAtaque: 8.5,
    fatorAbsorcao: 25,
    retorno: RETORNO.chefe,
    altura: 78,
    velocidade: 46,
    visao: 200,
    coleira: Infinity,
    distanciaAtaque: 56,
    preparo: 0.35,
    aviso: 0.85,
    duracaoGolpe: 0.32,
    descanso: 1.1,
    recuo: 0,
    relacoes: { corte: 'resiste', perfuracao: 'fraco' },
    da: 'perfuracao',
  },
  cardo: { ...PLANTA, nome: 'Cardo do trovão', da: 'impacto' },
  arqueiro: ARQUEIRO,
  sentinela: { ...LANCEIRO, nome: 'Sentinela do Passo', da: 'corte' },
  sentinelaArmada: { ...LANCEIRO, ...ELITE, nome: 'Sentinela armada', altura: 48 },
  monge: {
    ...ESPADACHIM,
    nome: 'Monge do Trovão',
    ...ELITE,
    comportamento: 'bruto',
    altura: 50,
    velocidade: 46,
    distanciaAtaque: 34,
    preparo: 0.45,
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
    altura: 50,
    velocidade: 125,
    distanciaAtaque: 34,
    recuo: 0,
    desvio: 0.3,
  },
  guardiao: {
    nome: 'Guardião de Bronze',
    classe: 'chefe',
    comportamento: 'chefe',
    fatorVida: 120,
    fatorAtaque: 11,
    fatorAbsorcao: 25,
    retorno: RETORNO.chefe,
    altura: 84,
    velocidade: 36,
    visao: 210,
    coleira: Infinity,
    distanciaAtaque: 50,
    preparo: 0.35,
    aviso: 0.95,
    duracaoGolpe: 0.35,
    descanso: 1.1,
    recuo: 0,
    relacoes: { perfuracao: 'resiste', impacto: 'fraco' },
    da: 'impacto',
  },
  cogumelo: { ...PLANTA, nome: 'Cogumelo-lampião', da: 'corte' },
  vulto: { ...VELOZ, nome: 'Vulto Lunar', da: 'corte' },
  vultoArmado: { ...VELOZ, ...ELITE, nome: 'Vulto armado', desvio: 0.25, altura: 48 },
  maceiro: {
    ...ESPADACHIM,
    nome: 'Maceiro',
    comportamento: 'bruto',
    fatorVida: 1.3,
    fatorAtaque: 1.2,
    velocidade: 48,
    distanciaAtaque: 32,
    preparo: 0.45,
    duracaoGolpe: 0.22,
    descanso: 1.2,
    recuo: 2,
    da: 'corte',
  },
  guardaLua: {
    ...ESPADACHIM,
    nome: 'Guarda-Lua',
    ...ELITE,
    comportamento: 'bruto',
    altura: 52,
    velocidade: 44,
    distanciaAtaque: 36,
    preparo: 0.45,
    duracaoGolpe: 0.25,
    descanso: 1.2,
    recuo: 0,
    relacoes: { corte: 'normal', impacto: 'resiste', perfuracao: 'fraco' },
    da: 'perfuracao',
  },
  tecela: {
    nome: 'Tecelã Noturna',
    classe: 'chefe',
    comportamento: 'chefe',
    fatorVida: 210,
    fatorAtaque: 9.5,
    fatorAbsorcao: 25,
    retorno: RETORNO.chefe,
    altura: 80,
    velocidade: 52,
    visao: 210,
    coleira: Infinity,
    distanciaAtaque: 52,
    preparo: 0.35,
    aviso: 0.85,
    duracaoGolpe: 0.3,
    descanso: 1,
    recuo: 0,
    relacoes: { corte: 'fraco', impacto: 'resiste' },
    da: 'corte',
    desvio: 0.1,
  },
  brasa: { ...PLANTA, nome: 'Flor de brasa', da: 'perfuracao' },
  foguista: { ...ESPADACHIM, nome: 'Foguista', velocidade: 72, da: 'perfuracao' },
  foguistaArmado: { ...ESPADACHIM, ...ELITE, nome: 'Foguista armado', velocidade: 72, altura: 48 },
  cinzento: { ...VELOZ, nome: 'Cinzento', desvio: 0.25, da: 'corte' },
  caldeireiro: {
    ...ESPADACHIM,
    nome: 'Caldeireiro',
    ...ELITE,
    comportamento: 'bruto',
    altura: 52,
    velocidade: 44,
    distanciaAtaque: 36,
    preparo: 0.45,
    duracaoGolpe: 0.25,
    descanso: 1.2,
    recuo: 0,
    relacoes: { corte: 'resiste', perfuracao: 'normal', impacto: 'fraco' },
    da: 'impacto',
  },
  ogro: {
    nome: 'Ogro das Caldeiras',
    classe: 'chefe',
    comportamento: 'chefe',
    fatorVida: 145,
    fatorAtaque: 11,
    fatorAbsorcao: 25,
    retorno: RETORNO.chefe,
    altura: 86,
    velocidade: 42,
    visao: 210,
    coleira: Infinity,
    distanciaAtaque: 54,
    preparo: 0.35,
    aviso: 0.95,
    duracaoGolpe: 0.35,
    descanso: 1.1,
    recuo: 0,
    relacoes: { corte: 'resiste', perfuracao: 'fraco' },
    da: 'perfuracao',
  },
  lotus: { ...PLANTA, nome: 'Lótus-lampião', da: 'corte' },
  pescador: { ...LANCEIRO, nome: 'Pescador do mangue', da: 'corte' },
  pescadorArmado: { ...LANCEIRO, ...ELITE, nome: 'Pescador armado', altura: 48 },
  zarabatana: { ...ARQUEIRO, nome: 'Sopradora de dardos', da: 'impacto' },
  afogado: {
    ...ESPADACHIM,
    nome: 'Afogado',
    ...ELITE,
    comportamento: 'bruto',
    altura: 52,
    velocidade: 40,
    distanciaAtaque: 36,
    preparo: 0.45,
    duracaoGolpe: 0.25,
    descanso: 1.3,
    recuo: 0,
    relacoes: { perfuracao: 'resiste', corte: 'normal', impacto: 'fraco' },
    da: 'impacto',
  },
  barqueiro: {
    nome: 'Barqueiro sem Rosto',
    classe: 'chefe',
    comportamento: 'chefe',
    fatorVida: 165,
    fatorAtaque: 11,
    fatorAbsorcao: 25,
    retorno: RETORNO.chefe,
    altura: 84,
    velocidade: 48,
    visao: 210,
    coleira: Infinity,
    distanciaAtaque: 56,
    preparo: 0.35,
    aviso: 0.85,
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
    preparo: 0.45,
    duracaoGolpe: 0.22,
    descanso: 1.2,
    recuo: 1,
  },
  /** Topo da Torre: o homem que venceu Ren na abertura. */
  rubro: {
    nome: 'Rubro',
    classe: 'chefe',
    comportamento: 'chefe',
    fatorVida: 180,
    fatorAtaque: 11,
    fatorAbsorcao: 25,
    retorno: RETORNO.chefe,
    altura: 64,
    velocidade: 74,
    visao: 600,
    coleira: Infinity,
    distanciaAtaque: 46,
    preparo: 0.35,
    aviso: 0.7,
    duracaoGolpe: 0.28,
    descanso: 0.8,
    recuo: 0,
    relacoes: { corte: 'normal', perfuracao: 'normal', impacto: 'normal' },
    da: 'corte',
    desvio: 0.1,
  },
  cascoVelho: { ...DA_CACADA, nome: 'Casco Velho', fatorVida: 11, velocidade: 52, distanciaAtaque: 44, preparo: 0.4 },
  maeRaiz: { ...DA_CACADA, nome: 'Mãe das Raízes', velocidade: 54, distanciaAtaque: 50 },
  tresBrasas: { ...DA_CACADA, nome: 'Três Brasas', fatorAtaque: 2.6 },
  sanguessuga: { ...DA_CACADA, nome: 'Dama Sanguessuga', fatorVida: 11, velocidade: 84 },
  milCaras: { ...DA_CACADA, nome: 'Mil Caras', velocidade: 76 },
  lacraia: { ...DA_CACADA, nome: 'Rainha Lacraia', fatorAtaque: 2.5, velocidade: 80, distanciaAtaque: 48 },
  tambor: { ...DA_CACADA, nome: 'Tambor da Noite', fatorVida: 10, velocidade: 52, preparo: 0.4 },
};

export const ehDaCacada = (especie: IdInimigo): boolean => INIMIGOS[especie].classe === 'chefe' && INIMIGOS[especie].retorno === Infinity;

/** Os lobos das caçadas de Kiba: um por vez, e não voltam. */
export const ehLobo = (especie: IdInimigo): boolean => especie === 'lobo' || especie === 'loboSombra' || especie === 'loboAlfa';

export function porteDe(especie: IdInimigo): 'planta' | 'comum' | 'forte' {
  const { classe } = INIMIGOS[especie];
  if (classe === 'planta') return 'planta';
  return classe === 'normal' && !ehLobo(especie) ? 'comum' : 'forte';
}

/** O que muda em um inimigo normal que nasceu raro. Só cresce no desenho e nos atributos que dá. */
export const RARO = { chance: 0.12, vida: 1.8, ataque: 1.25, absorcao: 5 };

/** Tinta que cada um deixa. Plantas não deixam nada. */
export const TINTA = { planta: 0, normal: 1, raro: 2, elite: 3, chefe: 20 };
export const TINTA_DO_LOBO = 5;
export const TINTA_DA_CACADA = 4;

/** A cor de cada classe no chão, na moldura da barra e no mapa. */
export const COR_DA_CLASSE: Partial<Record<keyof typeof TINTA, number>> = { raro: 0x4db2ff, elite: 0xb56cff };

export type Jeito = 'giro' | 'investida' | 'salto' | 'raio';

/** O golpe especial de cada chefe: o único do jogo que avisa no chão e dá para evitar. */
export const ESPECIAL: Partial<Record<IdInimigo, Jeito>> = {
  capitao: 'giro',
  brejeiro: 'salto',
  guardiao: 'raio',
  tecela: 'raio',
  ogro: 'raio',
  barqueiro: 'raio',
  rubro: 'investida',
  cascoVelho: 'giro',
  maeRaiz: 'raio',
  tresBrasas: 'raio',
  sanguessuga: 'investida',
  milCaras: 'raio',
  lacraia: 'investida',
  tambor: 'salto',
};

/** Raio da onda de poeira da pancada dos brutos. */
export const RAIO_PANCADA = 34;

/** Quem persegue sem alcançar corre cada vez mais: fugir atirando não vence ninguém. */
export const PRESSA = { porSegundo: 0.8, maxima: 5 };

export const CHEFE = {
  /** Segundos entre um especial e outro, e quantas vezes ele é mais forte que o golpe comum. */
  espera: 5,
  forca: 2.5,
  /** Raio do giro em volta dele. */
  giro: 62,
  /** Comprimento e meia largura da investida. */
  investida: 170,
  investidaLargura: 20,
  /** Raio da área em que o chefe cai depois do salto. */
  salto: 44,
  /** Golpe à distância, em cima do herói. Na fúria caem três, com este espaço entre eles. */
  raio: 32,
  raioEspaco: 72,
  /** Abaixo desta parte da vida fica mais agressivo. */
  furia: 0.5,
  /** Na fúria, aviso, descanso e espera são multiplicados por isto. */
  ritmoFuria: 0.7,
};
