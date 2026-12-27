import type { TipoDano } from './tipos';

export type Raridade = 'comum' | 'incomum' | 'raro' | 'epico' | 'lendario' | 'mitico';

/** `copias` é quanto precisa juntar para evoluir. O plano pedia o dobro: levaria horas até ver a primeira estrela. */
export const RARIDADES: Record<Raridade, { nome: string; cor: string; brilho: string; copias: number }> = {
  comum: { nome: 'Comum', cor: '#8d8a94', brilho: '#d0ced8', copias: 30 },
  incomum: { nome: 'Incomum', cor: '#4f9e58', brilho: '#8cf09a', copias: 25 },
  raro: { nome: 'Raro', cor: '#3f78c9', brilho: '#7ab8ff', copias: 20 },
  epico: { nome: 'Épico', cor: '#8a4fc4', brilho: '#d08cff', copias: 15 },
  lendario: { nome: 'Lendário', cor: '#d19a2e', brilho: '#ffd24a', copias: 10 },
  mitico: { nome: 'Mítico', cor: '#c23a3a', brilho: '#ff6a5a', copias: 5 },
};

/**
 * A estrela gasta só metade das cópias pedidas. No plano gastava quase todas,
 * e a arma saía muito mais fraca do que entrou.
 */
export const EVOLUCAO = { maximo: 5, multiplicador: 2.5, parteGasta: 0.5 };

export type IdHabilidade = 'sede' | 'ritmo' | 'tremor' | 'olhoClinico' | 'eco';

export const HABILIDADES: Record<IdHabilidade, { nome: string; efeito: string }> = {
  sede: { nome: 'Sede', efeito: 'Golpe crítico tem 7% de chance de curar 9% da vida.' },
  ritmo: { nome: 'Ritmo', efeito: 'Cada ataque deixa esta arma 5% mais rápida, até 10 vezes, por 30 s.' },
  tremor: { nome: 'Tremor', efeito: 'Deixa o inimigo tonto por 0,35 s. Chefes só ficam lentos.' },
  olhoClinico: { nome: 'Olho Clínico', efeito: '+25% de dano em quem é fraco a este tipo.' },
  eco: { nome: 'Eco', efeito: '15% de chance de repetir o golpe com metade do dano.' },
};

export const EFEITO_HABILIDADE = {
  sede: { chance: 0.07, cura: 0.09 },
  ritmo: { porAtaque: 0.05, maximo: 10, duracao: 30 },
  tremor: { duracao: 0.35, lentidaoDoChefe: 0.5 },
  olhoClinico: { bonus: 0.25 },
  eco: { chance: 0.15, dano: 0.5 },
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
  /** Arco pega vários em volta; linha atravessa quem estiver na frente; queda cai em cima do alvo. */
  forma:
    | { jeito: 'arco'; meioArco: number }
    | { jeito: 'linha'; meiaLargura: number }
    | { jeito: 'queda'; raio: number };
  /** Abre na primeira estrela; de Épico para cima, já vem aberta. */
  habilidade: IdHabilidade;
  /** Só de Épico para cima: abre na primeira estrela. */
  segunda?: IdHabilidade;
}

// Ritmo de cada formato. Cada espada tem o seu, perto deste: duas iguais bateriam sempre juntas.
const CURVA = { tipo: 'corte', recarga: 0.53, alcance: 38, forma: { jeito: 'arco', meioArco: 80 } } as const;
const RETA = { tipo: 'perfuracao', recarga: 0.7, alcance: 70, forma: { jeito: 'linha', meiaLargura: 12 } } as const;
const LARGA = { tipo: 'impacto', recarga: 0.95, alcance: 60, forma: { jeito: 'queda', raio: 34 } } as const;

/** Parte do dano que sai em cada golpe. As espadas batem mais rápido que no plano, e cada golpe pesa menos na mesma medida. */
export const PESO_DO_GOLPE = 0.7;

/** Segundos entre a espada começar o golpe e a lâmina chegar: é nessa hora que sai o dano. */
export const BATIDA = {
  mao: { arco: 0.1, linha: 0.115, queda: 0.21 },
  flutuante: { arco: 0.15, linha: 0.16, queda: 0.27 },
} as const;

/** As flutuantes voam até o inimigo: mesmo as curtas começam o golpe de longe. */
export const ALCANCE_FLUTUANTE = 64;

/** Cada espada segue o próprio ritmo; isto só separa as que chegariam juntas. */
export const REVEZAMENTO = {
  /** Segundos entre a lâmina de uma chegar no inimigo e a da próxima. */
  folga: 0.1,
  /** Com muitas espadas rápidas a folga encolhe, para nunca tomar mais que esta parte do tempo. */
  ocupacao: 0.6,
  /** Segundos sem ninguém por perto até a luta acabar; na próxima, a espada da mão abre de novo. */
  descanso: 0.6,
  /** Segundos que as flutuantes esperam a da mão abrir. Se ela não alcança o inimigo, elas entram. */
  paciencia: 0.5,
};

export type IdArma =
  | 'laminaCurvaComum'
  | 'espadaRetaComum'
  | 'laminaCurvaIncomum'
  | 'espadaRetaIncomum'
  | 'espadaLargaIncomum'
  | 'laminaCurvaRara'
  | 'espadaRetaRara'
  | 'laminaCurvaEpica'
  | 'espadaRetaEpica'
  | 'espadaLargaEpica'
  | 'laminaCurvaLendaria'
  | 'espadaRetaLendaria'
  | 'espadaLargaLendaria'
  | 'laminaCurvaMitica'
  | 'espadaRetaMitica'
  | 'laminaCurvaLunar'
  | 'espadaRetaLunar'
  | 'espadaLargaMitica';

export const ARMAS: Record<IdArma, DadosArma> = {
  laminaCurvaComum: { ...CURVA, nome: 'Lâmina Curva', raridade: 'comum', danoPorCopia: 10, habilidade: 'ritmo' },
  espadaRetaComum: { ...RETA, nome: 'Espada Reta', raridade: 'comum', danoPorCopia: 13, habilidade: 'olhoClinico' },
  laminaCurvaIncomum: { ...CURVA, nome: 'Foice de Jade', recarga: 0.57, raridade: 'incomum', danoPorCopia: 44, habilidade: 'sede' },
  espadaRetaIncomum: { ...RETA, nome: 'Ferrão do Brejo', recarga: 0.64, raridade: 'incomum', danoPorCopia: 52, habilidade: 'eco' },
  espadaLargaIncomum: { ...LARGA, nome: 'Espada Larga', raridade: 'incomum', danoPorCopia: 72, habilidade: 'tremor' },
  laminaCurvaRara: { ...CURVA, nome: 'Garra da Tempestade', recarga: 0.48, raridade: 'raro', danoPorCopia: 130, habilidade: 'ritmo' },
  espadaRetaRara: { ...RETA, nome: 'Agulha da Lua', recarga: 0.67, raridade: 'raro', danoPorCopia: 170, habilidade: 'olhoClinico' },
  // O plano dava 450 ao Épico: na Região 5 isso sumia perto da força absorvida.
  laminaCurvaEpica: { ...CURVA, nome: 'Barbatana Negra', recarga: 0.55, raridade: 'epico', danoPorCopia: 9000, habilidade: 'sede', segunda: 'olhoClinico' },
  espadaRetaEpica: { ...RETA, nome: 'Atiçador', recarga: 0.76, raridade: 'epico', danoPorCopia: 11_700, habilidade: 'eco', segunda: 'ritmo' },
  espadaLargaEpica: { ...LARGA, nome: 'Remo do Silêncio', recarga: 0.88, raridade: 'epico', danoPorCopia: 16_200, habilidade: 'tremor', segunda: 'eco' },
  laminaCurvaLendaria: { ...CURVA, nome: 'Maré Dourada', recarga: 0.5, raridade: 'lendario', danoPorCopia: 80_000, habilidade: 'ritmo', segunda: 'sede' },
  espadaRetaLendaria: { ...RETA, nome: 'Fio do Amanhecer', recarga: 0.63, raridade: 'lendario', danoPorCopia: 104_000, habilidade: 'olhoClinico', segunda: 'eco' },
  espadaLargaLendaria: { ...LARGA, nome: 'Queda do Sino', recarga: 1.05, raridade: 'lendario', danoPorCopia: 160_000, habilidade: 'tremor', segunda: 'ritmo' },
  laminaCurvaMitica: { ...CURVA, nome: 'Lâmina de Rubro', recarga: 0.46, raridade: 'mitico', danoPorCopia: 1_500_000, habilidade: 'sede', segunda: 'ritmo' },
  espadaRetaMitica: { ...RETA, nome: 'Alvorada', recarga: 0.68, raridade: 'mitico', danoPorCopia: 1_500_000, habilidade: 'olhoClinico', segunda: 'ritmo' },
  // As três da Caçada Sombria.
  laminaCurvaLunar: { ...CURVA, nome: 'Meia-Noite', recarga: 0.52, raridade: 'mitico', danoPorCopia: 1_300_000, habilidade: 'olhoClinico', segunda: 'eco' },
  espadaRetaLunar: { ...RETA, nome: 'Espinho Lunar', recarga: 0.61, raridade: 'mitico', danoPorCopia: 1_400_000, habilidade: 'ritmo', segunda: 'sede' },
  espadaLargaMitica: { ...LARGA, nome: 'Lua Cheia', recarga: 0.98, raridade: 'mitico', danoPorCopia: 2_300_000, habilidade: 'tremor', segunda: 'olhoClinico' },
};

/** Espaços da barra de baixo e como cada um abre. */
export const ESPACOS_DE_ARMA = [
  'Aberto desde o começo.',
  'Vença o chefe da Região 1.',
  'Complete a missão de Kiba, na Região 3.',
  'Complete a missão de Umi, na Região 6.',
  'Chegue ao topo da Torre.',
];
export const ESPACOS_DE_PECA = [
  { lugar: 'cabeca', nome: 'Cabeça', comoAbre: 'Vença o chefe da Região 4.' },
  { lugar: 'corpo', nome: 'Corpo', comoAbre: 'Vença o chefe da Região 5.' },
] as const;
