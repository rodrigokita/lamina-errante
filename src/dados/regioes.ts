import type { IdArma } from './armas';
import type { IdInimigo } from './inimigos';
import type { IdPeca } from './pecas';
import { ligar, salasDosRamais } from './ramais';
import type { TipoDano } from './tipos';

/** 7 é a Torre e 8, a Caçada: só emprestam cenário e música. */
export type IdRegiao = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export type IdSala = `${1 | 2 | 3 | 4 | 5 | 6}-${1 | 2 | 3 | 4 | 5 | 6}` | 'torre' | 'cacada';
export type IdPessoa = 'kiba' | 'corujao' | 'tomo' | 'umi';

export interface DadosRegiao {
  nome: string;
  inimigosUsam: TipoDano;
  /** Tipo que machuca mais os inimigos daqui. */
  fraqueza: TipoDano | null;
  vida: number;
  ataque: number;
  danoAbsorvido: number;
  vidaAbsorvida: number;
  /** Tipo de dano que os inimigos daqui dão ao herói. */
  tipoDanoAbsorvido: TipoDano;
}

export interface LugarInimigo {
  especie: IdInimigo;
  x: number;
  y: number;
  /** Quem tem o mesmo grupo divide uma bandeira de retorno. */
  grupo?: string;
  arma?: IdArma;
  peca?: IdPeca;
}

export interface Passagem {
  x: number;
  y: number;
  /** Nulo: o caminho ainda não existe no jogo. */
  para: { sala: IdSala; x: number; y: number } | null;
  /** Chefe que precisa ser vencido para abrir. */
  exigeChefe?: IdInimigo;
  motivo?: string;
  /** Caminho pelo fundo (sobe) ou pela frente (desce) da sala, em vez dos lados. */
  vertical?: 'sobe' | 'desce';
}

export interface DadosSala {
  regiao: IdRegiao;
  largura: number;
  altura: number;
  /** Faixa do chão em que dá para andar. */
  chaoTopo: number;
  chaoBase: number;
  santuario?: { x: number; y: number };
  passagens: Passagem[];
  inimigos: LugarInimigo[];
  pessoas?: { id: IdPessoa; x: number; y: number }[];
  /** Abre uma vez só, depois que quem guarda cai. */
  bau?: { x: number; y: number; arma: IdArma; copias: number };
  /** Só nos ramais: em cima ou embaixo de qual sala do caminho principal. */
  noMapa?: { linha: -1 | 1; junto: IdSala };
}

export const REGIAO_1: DadosRegiao = {
  nome: 'Vale das Glicínias',
  inimigosUsam: 'corte',
  fraqueza: null,
  vida: 50,
  // O plano sugeria 8; o simulador mostrou que ninguém corria perigo.
  ataque: 12,
  danoAbsorvido: 1,
  vidaAbsorvida: 10,
  tipoDanoAbsorvido: 'corte',
};

export const REGIAO_2: DadosRegiao = {
  nome: 'Campos de Junco',
  inimigosUsam: 'corte',
  fraqueza: 'perfuracao',
  vida: 350,
  ataque: 65,
  danoAbsorvido: 6,
  vidaAbsorvida: 60,
  tipoDanoAbsorvido: 'perfuracao',
};

export const REGIAO_3: DadosRegiao = {
  nome: 'Passo do Trovão',
  inimigosUsam: 'perfuracao',
  fraqueza: 'impacto',
  vida: 2400,
  ataque: 360,
  danoAbsorvido: 35,
  vidaAbsorvida: 350,
  tipoDanoAbsorvido: 'impacto',
};

export const REGIAO_4: DadosRegiao = {
  nome: 'Bambuzal da Lua',
  inimigosUsam: 'impacto',
  fraqueza: 'corte',
  // O plano sugeria 16.000 e 2.300: o robô atravessava a região em 10 minutos.
  vida: 32_000,
  ataque: 4600,
  danoAbsorvido: 280,
  vidaAbsorvida: 2600,
  tipoDanoAbsorvido: 'corte',
};

export const REGIAO_5: DadosRegiao = {
  nome: 'Termas de Brasa',
  inimigosUsam: 'corte',
  fraqueza: 'perfuracao',
  vida: 230_000,
  ataque: 32_000,
  danoAbsorvido: 1900,
  vidaAbsorvida: 18_000,
  tipoDanoAbsorvido: 'perfuracao',
};

export const REGIAO_6: DadosRegiao = {
  nome: 'Mangue dos Lampiões',
  inimigosUsam: 'perfuracao',
  fraqueza: 'corte',
  vida: 2_300_000,
  ataque: 260_000,
  danoAbsorvido: 13_000,
  vidaAbsorvida: 125_000,
  tipoDanoAbsorvido: 'corte',
};

/** A força de verdade das arenas é calculada ao entrar (arenas.ts). */
export const REGIOES: Record<IdRegiao, DadosRegiao> = {
  1: REGIAO_1,
  2: REGIAO_2,
  3: REGIAO_3,
  4: REGIAO_4,
  5: REGIAO_5,
  6: REGIAO_6,
  7: { ...REGIAO_6, nome: 'Torre' },
  8: { ...REGIAO_1, nome: 'Caçada Sombria' },
};

const CHAO = { altura: 478, chaoTopo: 192, chaoBase: 405 };
const MEIO = 300;
/** Distância da borda em que ficam a passagem e o ponto de chegada. */
const BORDA = 20;
const CHEGADA = 62;

const L1 = 680;
const L2 = 760;
const L3 = 760;
const L4 = 620;
const L5 = 720;
const L6 = 780;
const L7 = 780;
const L8 = 640;
/** Larguras das salas da Região 3 em diante. */
const LARGURAS = { '3-1': 740, '3-2': 800, '3-3': 800, '3-4': 660, '4-1': 740, '4-2': 800, '4-3': 820, '4-4': 660,
  '5-1': 740, '5-2': 800, '5-3': 820, '5-4': 660, '6-1': 760, '6-2': 820, '6-3': 820, '6-4': 660 };

/** Passagens de uma sala no meio do caminho: volta à esquerda, segue à direita. */
function entre(sala: keyof typeof LARGURAS, antes: IdSala, larguraAntes: number, depois: IdSala): Passagem[] {
  return [
    { x: BORDA, y: MEIO, para: { sala: antes, x: larguraAntes - CHEGADA, y: MEIO } },
    { x: LARGURAS[sala] - BORDA, y: MEIO, para: { sala: depois, x: CHEGADA, y: MEIO } },
  ];
}

export const SALA_INICIAL: IdSala = '1-1';
export const SANTUARIO = { x: 60, y: 235 };
const SANTUARIO_2 = { x: 120, y: 235 };

export const SALAS: Record<IdSala, DadosSala> = {
  '1-1': {
    ...CHAO,
    regiao: 1,
    largura: L1,
    santuario: SANTUARIO,
    passagens: [{ x: L1 - BORDA, y: MEIO, para: { sala: '1-2', x: CHEGADA, y: MEIO } }],
    inimigos: [
      // As plantas vêm primeiro no caminho: ensinam a absorver sem perigo.
      { especie: 'planta', x: 130, y: 260 },
      { especie: 'planta', x: 158, y: 335 },
      { especie: 'planta', x: 190, y: 225 },
      { especie: 'planta', x: 215, y: 385 },
      { especie: 'planta', x: 330, y: 210 },
      { especie: 'planta', x: 400, y: 390 },
      { especie: 'planta', x: 560, y: 215 },
      { especie: 'espadachim', x: 300, y: 300, grupo: 'a' },
      { especie: 'espadachim', x: 410, y: 250, grupo: 'b' },
      { especie: 'espadachim', x: 455, y: 340, grupo: 'b' },
    ],
  },
  '1-2': {
    ...CHAO,
    regiao: 1,
    largura: L2,
    passagens: [
      { x: BORDA, y: MEIO, para: { sala: '1-1', x: L1 - CHEGADA, y: MEIO } },
      { x: L2 - BORDA, y: MEIO, para: { sala: '1-3', x: CHEGADA, y: MEIO } },
    ],
    inimigos: [
      { especie: 'planta', x: 170, y: 212 },
      { especie: 'planta', x: 175, y: 390 },
      { especie: 'planta', x: 470, y: 205 },
      { especie: 'planta', x: 500, y: 395 },
      { especie: 'espadachim', x: 255, y: 250, grupo: 'a' },
      { especie: 'espadachim', x: 290, y: 345, grupo: 'a' },
      { especie: 'armado', x: 390, y: 295, arma: 'laminaCurvaComum' },
      { especie: 'espadachim', x: 520, y: 260, grupo: 'b' },
      { especie: 'espadachim', x: 555, y: 340, grupo: 'b' },
      { especie: 'armado', x: 610, y: 215, arma: 'laminaCurvaComum' },
    ],
    pessoas: [{ id: 'tomo', x: 100, y: 222 }],
  },
  '1-3': {
    ...CHAO,
    regiao: 1,
    largura: L3,
    passagens: [
      { x: BORDA, y: MEIO, para: { sala: '1-2', x: L2 - CHEGADA, y: MEIO } },
      { x: L3 - BORDA, y: MEIO, para: { sala: '1-4', x: CHEGADA, y: MEIO } },
    ],
    inimigos: [
      { especie: 'planta', x: 150, y: 385 },
      { especie: 'planta', x: 350, y: 205 },
      { especie: 'planta', x: 640, y: 390 },
      { especie: 'espadachim', x: 235, y: 235, grupo: 'a' },
      { especie: 'espadachim', x: 265, y: 310, grupo: 'a' },
      { especie: 'espadachim', x: 230, y: 385, grupo: 'a' },
      { especie: 'armado', x: 390, y: 350, arma: 'laminaCurvaComum' },
      { especie: 'elite', x: 495, y: 275, arma: 'laminaCurvaComum' },
      { especie: 'armado', x: 600, y: 225, arma: 'laminaCurvaComum' },
    ],
    pessoas: [{ id: 'corujao', x: 105, y: 222 }],
  },
  '1-4': {
    ...CHAO,
    regiao: 1,
    largura: L4,
    passagens: [
      { x: BORDA, y: MEIO, para: { sala: '1-3', x: L3 - CHEGADA, y: MEIO } },
      {
        x: L4 - BORDA,
        y: MEIO,
        para: { sala: '2-1', x: CHEGADA, y: MEIO },
        exigeChefe: 'capitao',
        motivo: 'Vença o chefe da Região 1',
      },
    ],
    inimigos: [
      { especie: 'planta', x: 95, y: 215 },
      { especie: 'planta', x: 110, y: 390 },
      { especie: 'capitao', x: 350, y: MEIO, arma: 'espadaRetaComum' },
    ],
  },
  '2-1': {
    ...CHAO,
    regiao: 2,
    largura: L5,
    santuario: SANTUARIO_2,
    passagens: [
      { x: BORDA, y: MEIO, para: { sala: '1-4', x: L4 - CHEGADA, y: MEIO } },
      { x: L5 - BORDA, y: MEIO, para: { sala: '2-2', x: CHEGADA, y: MEIO } },
    ],
    inimigos: [
      { especie: 'junco', x: 190, y: 215 },
      { especie: 'junco', x: 215, y: 385 },
      { especie: 'junco', x: 250, y: 300 },
      { especie: 'junco', x: 390, y: 205 },
      { especie: 'junco', x: 560, y: 390 },
      { especie: 'ceifeiro', x: 350, y: 320, grupo: 'a' },
      { especie: 'lanceiro', x: 450, y: 255, grupo: 'b' },
      { especie: 'ceifeiro', x: 480, y: 350, grupo: 'b' },
      { especie: 'batedor', x: 545, y: 235, arma: 'espadaRetaComum' },
    ],
  },
  '2-2': {
    ...CHAO,
    regiao: 2,
    largura: L6,
    passagens: [
      { x: BORDA, y: MEIO, para: { sala: '2-1', x: L5 - CHEGADA, y: MEIO } },
      { x: L6 - BORDA, y: MEIO, para: { sala: '2-3', x: CHEGADA, y: MEIO } },
    ],
    inimigos: [
      { especie: 'junco', x: 140, y: 210 },
      { especie: 'junco', x: 170, y: 390 },
      { especie: 'junco', x: 430, y: 395 },
      { especie: 'junco', x: 650, y: 210 },
      { especie: 'lanceiro', x: 270, y: 235, grupo: 'a' },
      { especie: 'ceifeiro', x: 290, y: 330, grupo: 'a' },
      { especie: 'batedor', x: 380, y: 280, arma: 'espadaRetaComum' },
      { especie: 'lanceiro', x: 490, y: 340, grupo: 'b' },
      { especie: 'lanceiro', x: 520, y: 240, grupo: 'b' },
      { especie: 'batedor', x: 600, y: 330, arma: 'laminaCurvaIncomum' },
    ],
  },
  '2-3': {
    ...CHAO,
    regiao: 2,
    largura: L7,
    passagens: [
      { x: BORDA, y: MEIO, para: { sala: '2-2', x: L6 - CHEGADA, y: MEIO } },
      { x: L7 - BORDA, y: MEIO, para: { sala: '2-4', x: CHEGADA, y: MEIO } },
    ],
    inimigos: [
      { especie: 'junco', x: 150, y: 390 },
      { especie: 'junco', x: 360, y: 205 },
      { especie: 'junco', x: 660, y: 390 },
      { especie: 'ceifeiro', x: 250, y: 235, grupo: 'a' },
      { especie: 'lanceiro', x: 280, y: 310, grupo: 'a' },
      { especie: 'ceifeiro', x: 245, y: 385, grupo: 'a' },
      { especie: 'batedor', x: 400, y: 350, arma: 'espadaRetaIncomum' },
      { especie: 'couracado', x: 505, y: 280, arma: 'espadaRetaIncomum' },
      { especie: 'batedor', x: 610, y: 235, arma: 'espadaRetaIncomum' },
    ],
  },
  '2-4': {
    ...CHAO,
    regiao: 2,
    largura: L8,
    passagens: [
      { x: BORDA, y: MEIO, para: { sala: '2-3', x: L7 - CHEGADA, y: MEIO } },
      { x: L8 - BORDA, y: MEIO, para: { sala: '3-1', x: CHEGADA, y: MEIO }, exigeChefe: 'brejeiro', motivo: 'Vença o chefe da Região 2' },
    ],
    inimigos: [
      { especie: 'junco', x: 100, y: 215 },
      { especie: 'junco', x: 115, y: 390 },
      { especie: 'brejeiro', x: 370, y: MEIO, arma: 'espadaLargaIncomum' },
    ],
  },
  '3-1': {
    ...CHAO,
    regiao: 3,
    largura: LARGURAS['3-1'],
    santuario: SANTUARIO_2,
    passagens: entre('3-1', '2-4', L8, '3-2'),
    pessoas: [{ id: 'kiba', x: 205, y: 222 }],
    inimigos: [
      { especie: 'cardo', x: 150, y: 385 },
      { especie: 'cardo', x: 240, y: 340 },
      { especie: 'cardo', x: 300, y: 210 },
      { especie: 'cardo', x: 430, y: 395 },
      { especie: 'cardo', x: 640, y: 390 },
      { especie: 'sentinela', x: 390, y: 310, grupo: 'a' },
      { especie: 'arqueiro', x: 520, y: 250, grupo: 'b' },
      { especie: 'sentinela', x: 495, y: 350, grupo: 'b' },
      { especie: 'sentinelaArmada', x: 600, y: 228, arma: 'espadaLargaIncomum' },
    ],
  },
  '3-2': {
    ...CHAO,
    regiao: 3,
    largura: LARGURAS['3-2'],
    passagens: entre('3-2', '3-1', LARGURAS['3-1'], '3-3'),
    inimigos: [
      { especie: 'cardo', x: 130, y: 210 },
      { especie: 'cardo', x: 175, y: 390 },
      { especie: 'cardo', x: 420, y: 205 },
      { especie: 'cardo', x: 680, y: 390 },
      { especie: 'sentinela', x: 270, y: 250, grupo: 'a' },
      { especie: 'arqueiro', x: 330, y: 345, grupo: 'a' },
      { especie: 'sentinelaArmada', x: 400, y: 280, arma: 'espadaLargaIncomum' },
      { especie: 'arqueiro', x: 560, y: 230, grupo: 'b' },
      { especie: 'sentinela', x: 520, y: 330, grupo: 'b' },
      { especie: 'sentinelaArmada', x: 655, y: 222, arma: 'laminaCurvaIncomum' },
    ],
  },
  '3-3': {
    ...CHAO,
    regiao: 3,
    largura: LARGURAS['3-3'],
    passagens: entre('3-3', '3-2', LARGURAS['3-2'], '3-4'),
    inimigos: [
      { especie: 'cardo', x: 150, y: 385 },
      { especie: 'cardo', x: 370, y: 205 },
      { especie: 'cardo', x: 690, y: 395 },
      { especie: 'sentinela', x: 250, y: 240, grupo: 'a' },
      { especie: 'sentinela', x: 265, y: 360, grupo: 'a' },
      { especie: 'arqueiro', x: 340, y: 300, grupo: 'a' },
      { especie: 'sentinelaArmada', x: 430, y: 370, arma: 'espadaLargaIncomum' },
      { especie: 'monge', x: 545, y: 275, arma: 'espadaLargaIncomum' },
      { especie: 'sentinelaArmada', x: 670, y: 235, arma: 'espadaLargaIncomum' },
    ],
  },
  '3-4': {
    ...CHAO,
    regiao: 3,
    largura: LARGURAS['3-4'],
    passagens: [
      { x: BORDA, y: MEIO, para: { sala: '3-3', x: LARGURAS['3-3'] - CHEGADA, y: MEIO } },
      {
        x: LARGURAS['3-4'] - BORDA,
        y: MEIO,
        para: { sala: '4-1', x: CHEGADA, y: MEIO },
        exigeChefe: 'guardiao',
        motivo: 'Vença o chefe da Região 3',
      },
    ],
    inimigos: [
      { especie: 'cardo', x: 100, y: 215 },
      { especie: 'cardo', x: 115, y: 390 },
      { especie: 'guardiao', x: 380, y: MEIO, arma: 'laminaCurvaRara' },
    ],
  },
  '4-1': {
    ...CHAO,
    regiao: 4,
    largura: LARGURAS['4-1'],
    santuario: SANTUARIO_2,
    passagens: entre('4-1', '3-4', LARGURAS['3-4'], '4-2'),
    pessoas: [{ id: 'kiba', x: 205, y: 222 }],
    inimigos: [
      { especie: 'cogumelo', x: 310, y: 215 },
      { especie: 'cogumelo', x: 160, y: 385 },
      { especie: 'cogumelo', x: 255, y: 310 },
      { especie: 'cogumelo', x: 430, y: 205 },
      { especie: 'cogumelo', x: 600, y: 390 },
      { especie: 'maceiro', x: 380, y: 310, grupo: 'a' },
      { especie: 'vulto', x: 490, y: 250, grupo: 'b' },
      { especie: 'maceiro', x: 520, y: 350, grupo: 'b' },
      { especie: 'vultoArmado', x: 598, y: 222, arma: 'laminaCurvaRara' },
    ],
  },
  '4-2': {
    ...CHAO,
    regiao: 4,
    largura: LARGURAS['4-2'],
    passagens: entre('4-2', '4-1', LARGURAS['4-1'], '4-3'),
    inimigos: [
      { especie: 'cogumelo', x: 130, y: 210 },
      { especie: 'cogumelo', x: 180, y: 390 },
      { especie: 'cogumelo', x: 450, y: 395 },
      { especie: 'cogumelo', x: 690, y: 390 },
      { especie: 'vulto', x: 275, y: 240, grupo: 'a' },
      { especie: 'maceiro', x: 300, y: 340, grupo: 'a' },
      { especie: 'vultoArmado', x: 410, y: 285, arma: 'laminaCurvaRara' },
      { especie: 'vulto', x: 530, y: 340, grupo: 'b' },
      { especie: 'vulto', x: 565, y: 235, grupo: 'b' },
      { especie: 'vultoArmado', x: 640, y: 225, peca: 'elmoLua' },
    ],
  },
  '4-3': {
    ...CHAO,
    regiao: 4,
    largura: LARGURAS['4-3'],
    passagens: entre('4-3', '4-2', LARGURAS['4-2'], '4-4'),
    inimigos: [
      { especie: 'cogumelo', x: 150, y: 390 },
      { especie: 'cogumelo', x: 380, y: 205 },
      { especie: 'cogumelo', x: 710, y: 390 },
      { especie: 'maceiro', x: 255, y: 235, grupo: 'a' },
      { especie: 'vulto', x: 300, y: 310, grupo: 'a' },
      { especie: 'maceiro', x: 255, y: 385, grupo: 'a' },
      { especie: 'vultoArmado', x: 430, y: 350, arma: 'laminaCurvaRara' },
      { especie: 'guardaLua', x: 555, y: 275, peca: 'elmoLua' },
      { especie: 'vultoArmado', x: 672, y: 235, peca: 'elmoLua' },
    ],
  },
  '4-4': {
    ...CHAO,
    regiao: 4,
    largura: LARGURAS['4-4'],
    passagens: [
      { x: BORDA, y: MEIO, para: { sala: '4-3', x: LARGURAS['4-3'] - CHEGADA, y: MEIO } },
      { x: LARGURAS['4-4'] - BORDA, y: MEIO, para: { sala: '5-1', x: CHEGADA, y: MEIO }, exigeChefe: 'tecela', motivo: 'Vença o chefe da Região 4' },
    ],
    inimigos: [
      { especie: 'cogumelo', x: 100, y: 215 },
      { especie: 'cogumelo', x: 115, y: 390 },
      { especie: 'tecela', x: 385, y: MEIO, arma: 'espadaRetaRara', peca: 'elmoSeda' },
    ],
  },
  '5-1': {
    ...CHAO,
    regiao: 5,
    largura: LARGURAS['5-1'],
    santuario: SANTUARIO_2,
    passagens: entre('5-1', '4-4', LARGURAS['4-4'], '5-2'),
    inimigos: [
      { especie: 'brasa', x: 190, y: 215 },
      { especie: 'brasa', x: 160, y: 385 },
      { especie: 'brasa', x: 255, y: 310 },
      { especie: 'brasa', x: 430, y: 205 },
      { especie: 'brasa', x: 600, y: 390 },
      { especie: 'foguista', x: 370, y: 310, grupo: 'a' },
      { especie: 'cinzento', x: 490, y: 250, grupo: 'b' },
      { especie: 'foguista', x: 520, y: 350, grupo: 'b' },
      { especie: 'foguistaArmado', x: 598, y: 222, arma: 'espadaRetaRara' },
    ],
  },
  '5-2': {
    ...CHAO,
    regiao: 5,
    largura: LARGURAS['5-2'],
    passagens: entre('5-2', '5-1', LARGURAS['5-1'], '5-3'),
    inimigos: [
      { especie: 'brasa', x: 130, y: 210 },
      { especie: 'brasa', x: 180, y: 390 },
      { especie: 'brasa', x: 450, y: 395 },
      { especie: 'brasa', x: 690, y: 390 },
      { especie: 'foguista', x: 270, y: 240, grupo: 'a' },
      { especie: 'foguista', x: 295, y: 345, grupo: 'a' },
      { especie: 'foguistaArmado', x: 410, y: 285, arma: 'espadaRetaRara' },
      { especie: 'cinzento', x: 530, y: 340, grupo: 'b' },
      { especie: 'foguista', x: 565, y: 235, grupo: 'b' },
      { especie: 'foguistaArmado', x: 640, y: 225, peca: 'elmoSeda' },
    ],
  },
  '5-3': {
    ...CHAO,
    regiao: 5,
    largura: LARGURAS['5-3'],
    passagens: entre('5-3', '5-2', LARGURAS['5-2'], '5-4'),
    inimigos: [
      { especie: 'brasa', x: 150, y: 390 },
      { especie: 'brasa', x: 380, y: 205 },
      { especie: 'brasa', x: 710, y: 390 },
      { especie: 'foguista', x: 255, y: 235, grupo: 'a' },
      { especie: 'cinzento', x: 310, y: 310, grupo: 'a' },
      { especie: 'foguista', x: 255, y: 385, grupo: 'a' },
      { especie: 'foguistaArmado', x: 430, y: 350, arma: 'espadaRetaEpica' },
      { especie: 'caldeireiro', x: 555, y: 275, peca: 'elmoSeda' },
      { especie: 'foguistaArmado', x: 672, y: 235, arma: 'espadaRetaRara' },
    ],
  },
  '5-4': {
    ...CHAO,
    regiao: 5,
    largura: LARGURAS['5-4'],
    passagens: [
      { x: BORDA, y: MEIO, para: { sala: '5-3', x: LARGURAS['5-3'] - CHEGADA, y: MEIO } },
      { x: LARGURAS['5-4'] - BORDA, y: MEIO, para: { sala: '6-1', x: CHEGADA, y: MEIO }, exigeChefe: 'ogro', motivo: 'Vença o chefe da Região 5' },
    ],
    inimigos: [
      { especie: 'brasa', x: 100, y: 215 },
      { especie: 'brasa', x: 115, y: 390 },
      { especie: 'ogro', x: 385, y: MEIO, arma: 'laminaCurvaEpica', peca: 'couracaBrasa' },
    ],
  },
  '6-1': {
    ...CHAO,
    regiao: 6,
    largura: LARGURAS['6-1'],
    santuario: SANTUARIO_2,
    passagens: entre('6-1', '5-4', LARGURAS['5-4'], '6-2'),
    pessoas: [{ id: 'umi', x: 205, y: 222 }],
    inimigos: [
      { especie: 'lotus', x: 150, y: 385 },
      { especie: 'lotus', x: 240, y: 340 },
      { especie: 'lotus', x: 300, y: 210 },
      { especie: 'lotus', x: 430, y: 395 },
      { especie: 'lotus', x: 660, y: 390 },
      { especie: 'pescador', x: 390, y: 310, grupo: 'a' },
      { especie: 'zarabatana', x: 530, y: 250, grupo: 'b' },
      { especie: 'pescador', x: 500, y: 350, grupo: 'b' },
      { especie: 'pescadorArmado', x: 612, y: 228, arma: 'laminaCurvaEpica' },
    ],
  },
  '6-2': {
    ...CHAO,
    regiao: 6,
    largura: LARGURAS['6-2'],
    passagens: entre('6-2', '6-1', LARGURAS['6-1'], '6-3'),
    inimigos: [
      { especie: 'lotus', x: 130, y: 210 },
      { especie: 'lotus', x: 175, y: 390 },
      { especie: 'lotus', x: 420, y: 205 },
      { especie: 'lotus', x: 690, y: 390 },
      { especie: 'pescador', x: 270, y: 250, grupo: 'a' },
      { especie: 'zarabatana', x: 330, y: 345, grupo: 'a' },
      { especie: 'pescadorArmado', x: 400, y: 280, arma: 'laminaCurvaEpica' },
      { especie: 'zarabatana', x: 570, y: 230, grupo: 'b' },
      { especie: 'pescador', x: 530, y: 330, grupo: 'b' },
      { especie: 'pescadorArmado', x: 675, y: 222, peca: 'elmoMare' },
    ],
  },
  '6-3': {
    ...CHAO,
    regiao: 6,
    largura: LARGURAS['6-3'],
    passagens: entre('6-3', '6-2', LARGURAS['6-2'], '6-4'),
    inimigos: [
      { especie: 'lotus', x: 150, y: 385 },
      { especie: 'lotus', x: 370, y: 205 },
      { especie: 'lotus', x: 710, y: 395 },
      { especie: 'pescador', x: 250, y: 240, grupo: 'a' },
      { especie: 'pescador', x: 265, y: 360, grupo: 'a' },
      { especie: 'zarabatana', x: 340, y: 300, grupo: 'a' },
      { especie: 'pescadorArmado', x: 430, y: 370, arma: 'laminaCurvaEpica' },
      { especie: 'afogado', x: 550, y: 275, peca: 'elmoMare' },
      { especie: 'pescadorArmado', x: 680, y: 235, peca: 'couracaBrasa' },
    ],
  },
  '6-4': {
    ...CHAO,
    regiao: 6,
    largura: LARGURAS['6-4'],
    passagens: [
      { x: BORDA, y: MEIO, para: { sala: '6-3', x: LARGURAS['6-3'] - CHEGADA, y: MEIO } },
    ],
    inimigos: [
      { especie: 'lotus', x: 100, y: 215 },
      { especie: 'lotus', x: 115, y: 390 },
      { especie: 'barqueiro', x: 390, y: MEIO, arma: 'espadaLargaEpica', peca: 'couracaCasco' },
    ],
  },
  /** Quem aparece aqui é escolhido na hora, em arena.ts. */
  torre: {
    ...CHAO,
    regiao: 7,
    largura: 520,
    passagens: [{ x: BORDA, y: MEIO, para: { sala: '1-3', x: CHEGADA, y: MEIO } }],
    inimigos: [],
  },
  cacada: { ...CHAO, regiao: 8, largura: 600, passagens: [], inimigos: [] },
  // Ficam no fim da lista: a ordem das outras decide o desenho do cenário delas.
  ...salasDosRamais(CHAO),
};
ligar(SALAS);

/** Missão "Luzes do Mangue", de Umi. */
export const LAMPIOES: { sala: IdSala; x: number; y: number }[] = [
  { sala: '6-1', x: 455, y: 240 },
  { sala: '6-2', x: 215, y: 330 },
  { sala: '6-2', x: 610, y: 300 },
  { sala: '6-3', x: 400, y: 260 },
  { sala: '6-3', x: 630, y: 340 },
];

export const ARENAS: IdSala[] = ['torre', 'cacada'];
/** As salas do mapa: o caminho principal, da esquerda para a direita, e depois os ramais. */
export const ORDEM_SALAS = (Object.keys(SALAS) as IdSala[]).filter((s) => !ARENAS.includes(s));

/** Onde o herói renasce: o santuário da região em que caiu. */
export function santuarioDe(sala: IdSala): { sala: IdSala; x: number; y: number } {
  // Quem sai de uma arena volta para perto de quem abriu a porta.
  if (sala === 'torre') return { sala: '1-3', x: CHEGADA, y: MEIO };
  if (sala === 'cacada') return { sala: '1-2', x: CHEGADA, y: MEIO };
  const { regiao } = SALAS[sala];
  const id = ORDEM_SALAS.find((s) => SALAS[s].regiao === regiao && SALAS[s].santuario) ?? SALA_INICIAL;
  return { sala: id, ...SALAS[id].santuario! };
}
