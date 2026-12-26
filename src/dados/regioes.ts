import type { IdInimigo } from './inimigos';
import type { TipoDano } from './tipos';

export interface DadosRegiao {
  nome: string;
  inimigosUsam: TipoDano;
  vida: number;
  ataque: number;
  danoAbsorvido: number;
  vidaAbsorvida: number;
  /** Tipo de dano que os inimigos daqui dão ao herói. */
  tipoDanoAbsorvido: TipoDano;
}

export interface DadosSala {
  largura: number;
  altura: number;
  /** Faixa do chão em que dá para andar. */
  chaoTopo: number;
  chaoBase: number;
  santuario: { x: number; y: number };
  inimigos: { especie: IdInimigo; x: number; y: number }[];
}

export const REGIAO_1: DadosRegiao = {
  nome: 'Vale das Glicínias',
  inimigosUsam: 'corte',
  vida: 50,
  ataque: 8,
  danoAbsorvido: 1,
  vidaAbsorvida: 10,
  tipoDanoAbsorvido: 'corte',
};

export const SALA_1_1: DadosSala = {
  largura: 680,
  altura: 478,
  chaoTopo: 192,
  chaoBase: 405,
  santuario: { x: 60, y: 235 },
  inimigos: [
    // As plantas vêm primeiro no caminho: ensinam a absorver sem perigo.
    { especie: 'planta', x: 130, y: 260 },
    { especie: 'planta', x: 158, y: 335 },
    { especie: 'planta', x: 190, y: 225 },
    { especie: 'planta', x: 215, y: 385 },
    { especie: 'planta', x: 330, y: 210 },
    { especie: 'planta', x: 400, y: 390 },
    { especie: 'planta', x: 520, y: 215 },
    { especie: 'planta', x: 640, y: 380 },
    { especie: 'espadachim', x: 285, y: 300 },
    { especie: 'espadachim', x: 390, y: 250 },
    { especie: 'espadachim', x: 445, y: 345 },
    { especie: 'espadachim', x: 535, y: 285 },
    { especie: 'espadachim', x: 605, y: 235 },
    { especie: 'espadachim', x: 620, y: 325 },
  ],
};
