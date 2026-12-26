import type { IdArma } from './armas';
import type { IdInimigo } from './inimigos';
import type { TipoDano } from './tipos';

export type IdSala = '1-1' | '1-2' | '1-3' | '1-4';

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

const CHAO = { altura: 478, chaoTopo: 192, chaoBase: 405 };
const MEIO = 300;
/** Distância da borda em que ficam a passagem e o ponto de chegada. */
const BORDA = 20;
const CHEGADA = 62;

const L1 = 680;
const L2 = 760;
const L3 = 760;
const L4 = 560;

export const SALA_INICIAL: IdSala = '1-1';
export const SANTUARIO = { x: 60, y: 235 };

export const SALAS: Record<IdSala, DadosSala> = {
  '1-1': {
    ...CHAO,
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
    largura: L4,
    passagens: [
      { x: BORDA, y: MEIO, para: { sala: '1-3', x: L3 - CHEGADA, y: MEIO } },
      {
        x: L4 - BORDA,
        y: MEIO,
        para: null,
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
};

export const ORDEM_SALAS = Object.keys(SALAS) as IdSala[];
