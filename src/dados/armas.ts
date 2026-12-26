import type { TipoDano } from './tipos';

export type Raridade = 'comum' | 'incomum' | 'raro' | 'epico' | 'lendario' | 'mitico';

/** `copias` é quanto precisa juntar para evoluir. O plano pedia o dobro: levaria horas até ver a primeira estrela. */
export const RARIDADES: Record<Raridade, { nome: string; cor: string; copias: number }> = {
  comum: { nome: 'Comum', cor: '#8d8a94', copias: 30 },
  incomum: { nome: 'Incomum', cor: '#4f9e58', copias: 25 },
  raro: { nome: 'Raro', cor: '#3f78c9', copias: 20 },
  epico: { nome: 'Épico', cor: '#8a4fc4', copias: 15 },
  lendario: { nome: 'Lendário', cor: '#d19a2e', copias: 10 },
  mitico: { nome: 'Mítico', cor: '#c23a3a', copias: 5 },
};

/**
 * A estrela gasta só metade das cópias pedidas. No plano gastava quase todas,
 * e a arma saía muito mais fraca do que entrou.
 */
export const EVOLUCAO = { maximo: 5, multiplicador: 2.5, parteGasta: 0.5 };

export type IdHabilidade = 'sede' | 'ritmo' | 'tremor' | 'olhoClinico' | 'eco';

export const HABILIDADES: Record<IdHabilidade, { nome: string; efeito: string }> = {
  sede: { nome: 'Sede', efeito: 'Golpe crítico tem 10% de chance de curar 9% da vida.' },
  ritmo: { nome: 'Ritmo', efeito: 'Cada ataque deixa esta arma 5% mais rápida, até 10 vezes, por 30 s.' },
  tremor: { nome: 'Tremor', efeito: 'Deixa o inimigo tonto por 0,5 s. Chefes só ficam lentos.' },
  olhoClinico: { nome: 'Olho Clínico', efeito: '+25% de dano em quem é fraco a este tipo.' },
  eco: { nome: 'Eco', efeito: '15% de chance de repetir o golpe com metade do dano.' },
};

export const EFEITO_HABILIDADE = {
  sede: { chance: 0.1, cura: 0.09 },
  ritmo: { porAtaque: 0.05, maximo: 10, duracao: 30 },
  tremor: { duracao: 0.5, lentidaoDoChefe: 0.5 },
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

const CURVA = { tipo: 'corte', recarga: 0.75, alcance: 38, forma: { jeito: 'arco', meioArco: 80 } } as const;
const RETA = { tipo: 'perfuracao', recarga: 1, alcance: 70, forma: { jeito: 'linha', meiaLargura: 12 } } as const;
const LARGA = { tipo: 'impacto', recarga: 1.35, alcance: 60, forma: { jeito: 'queda', raio: 34 } } as const;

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
  | 'espadaRetaMitica';

export const ARMAS: Record<IdArma, DadosArma> = {
  laminaCurvaComum: { ...CURVA, nome: 'Lâmina Curva', raridade: 'comum', danoPorCopia: 10, habilidade: 'ritmo' },
  espadaRetaComum: { ...RETA, nome: 'Espada Reta', raridade: 'comum', danoPorCopia: 13, habilidade: 'olhoClinico' },
  laminaCurvaIncomum: { ...CURVA, nome: 'Foice de Jade', raridade: 'incomum', danoPorCopia: 40, habilidade: 'sede' },
  espadaRetaIncomum: { ...RETA, nome: 'Ferrão do Brejo', raridade: 'incomum', danoPorCopia: 52, habilidade: 'eco' },
  espadaLargaIncomum: { ...LARGA, nome: 'Espada Larga', raridade: 'incomum', danoPorCopia: 72, habilidade: 'tremor' },
  laminaCurvaRara: { ...CURVA, nome: 'Garra da Tempestade', raridade: 'raro', danoPorCopia: 130, habilidade: 'ritmo' },
  espadaRetaRara: { ...RETA, nome: 'Agulha da Lua', raridade: 'raro', danoPorCopia: 170, habilidade: 'olhoClinico' },
  // O plano dava 450 ao Épico: na Região 5 isso sumia perto da força absorvida.
  laminaCurvaEpica: { ...CURVA, nome: 'Barbatana Negra', raridade: 'epico', danoPorCopia: 9000, habilidade: 'sede', segunda: 'olhoClinico' },
  espadaRetaEpica: { ...RETA, nome: 'Atiçador', raridade: 'epico', danoPorCopia: 11_700, habilidade: 'eco', segunda: 'ritmo' },
  espadaLargaEpica: { ...LARGA, nome: 'Remo do Silêncio', raridade: 'epico', danoPorCopia: 16_200, habilidade: 'tremor', segunda: 'eco' },
  laminaCurvaLendaria: { ...CURVA, nome: 'Maré Dourada', raridade: 'lendario', danoPorCopia: 80_000, habilidade: 'ritmo', segunda: 'sede' },
  espadaRetaLendaria: { ...RETA, nome: 'Fio do Amanhecer', raridade: 'lendario', danoPorCopia: 104_000, habilidade: 'olhoClinico', segunda: 'eco' },
  espadaLargaLendaria: { ...LARGA, nome: 'Queda do Sino', raridade: 'lendario', danoPorCopia: 144_000, habilidade: 'tremor', segunda: 'ritmo' },
  laminaCurvaMitica: { ...CURVA, nome: 'Lâmina de Rubro', raridade: 'mitico', danoPorCopia: 1_500_000, habilidade: 'sede', segunda: 'ritmo' },
  espadaRetaMitica: { ...RETA, nome: 'Alvorada', raridade: 'mitico', danoPorCopia: 1_500_000, habilidade: 'olhoClinico', segunda: 'ritmo' },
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
