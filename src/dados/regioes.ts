import type { IdArma } from './armas';
import type { IdInimigo } from './inimigos';
import type { TipoDano } from './tipos';

export type IdRegiao = 1 | 2;
export type IdSala = '1-1' | '1-2' | '1-3' | '1-4' | '2-1' | '2-2' | '2-3' | '2-4';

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
}

export interface Passagem {
  x: number;
  y: number;
  /** Nulo: o caminho ainda não existe no jogo. */
  para: { sala: IdSala; x: number; y: number } | null;
  /** Chefe que precisa ser vencido para abrir. */
  exigeChefe?: IdInimigo;
  motivo?: string;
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

export const REGIOES: Record<IdRegiao, DadosRegiao> = { 1: REGIAO_1, 2: REGIAO_2 };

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
      { especie: 'planta', x: 130, y: 210 },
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
      { especie: 'elite', x: 495, y: 275 },
      { especie: 'armado', x: 600, y: 225, arma: 'laminaCurvaComum' },
    ],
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
      { especie: 'couracado', x: 505, y: 280 },
      { especie: 'batedor', x: 610, y: 235, arma: 'espadaRetaIncomum' },
    ],
  },
  '2-4': {
    ...CHAO,
    regiao: 2,
    largura: L8,
    passagens: [
      { x: BORDA, y: MEIO, para: { sala: '2-3', x: L7 - CHEGADA, y: MEIO } },
      { x: L8 - BORDA, y: MEIO, para: null, exigeChefe: 'brejeiro', motivo: 'Vença o chefe da Região 2' },
    ],
    inimigos: [
      { especie: 'junco', x: 100, y: 215 },
      { especie: 'junco', x: 115, y: 390 },
      { especie: 'brejeiro', x: 370, y: MEIO, arma: 'espadaLargaIncomum' },
    ],
  },
};

export const ORDEM_SALAS = Object.keys(SALAS) as IdSala[];

/** Onde o herói renasce: o santuário da região em que caiu. */
export function santuarioDe(sala: IdSala): { sala: IdSala; x: number; y: number } {
  const { regiao } = SALAS[sala];
  const id = ORDEM_SALAS.find((s) => SALAS[s].regiao === regiao && SALAS[s].santuario) ?? SALA_INICIAL;
  return { sala: id, ...SALAS[id].santuario! };
}
