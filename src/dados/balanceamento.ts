import type { Atributos, Relacao } from './tipos';

export const MULT_TIPO: Record<Relacao, number> = { fraco: 1.9, normal: 1, resisteLeve: 0.5, resiste: 0.1 };
export const MULT_CRITICO = 1.88;
export const CHANCE_CRITICO = 0.1;

/**
 * Quanto cada um aguenta a mais. As armas batem 4/3 mais rápido que no plano: `forte` só compensa isso.
 * O comum passa disso para não cair com um golpe só na região atual; nas antigas, continua caindo.
 */
export const FOLEGO = { planta: 0.7, comum: 2.8, forte: 4 / 3 };

/** De quanto em quanto tempo a regeneração inteira é somada à vida. */
export const INTERVALO_REGENERACAO = 0.5;

/** Parte da vida que volta por segundo quando ninguém está lutando com o herói. */
export const DESCANSO = 0.06;

export const ATRIBUTOS_INICIAIS: Atributos = {
  vida: 100,
  regeneracao: 0.5,
  dano: { corte: 0, perfuracao: 0, impacto: 0 },
  defesa: { corte: 0, perfuracao: 0, impacto: 0 },
};

export const HEROI = {
  /** Atravessa a largura da tela em um segundo e meio. */
  velocidade: 150,
  /** Subindo e descendo. O chão inclinado encurta o caminho, mas não a ponto de parecer que ele empaca. */
  velocidadeVertical: 120,
  /** Segundos caído antes de renascer. */
  tempoCaido: 2,
};

/** Metade dos inimigos dá dano, um terço dá vida, o resto divide regeneração e defesa. */
export const CHANCE_PREMIO = { dano: 1 / 2, vida: 1 / 3, regeneracao: 1 / 12, defesa: 1 / 12 };
export const REGENERACAO_POR_VIDA = 0.02;
export const DEFESA_POR_VIDA = 0.05;

/** Segundos até o inimigo voltar. */
export const RETORNO = { comum: 45, elite: 480, chefe: 600 };
/** O inimigo espera para voltar se o herói estiver mais perto que isto. */
export const DISTANCIA_SEGURA_RETORNO = 60;

/** O chão é visto de cima e de lado: a distância na vertical conta mais. */
export const PESO_VERTICAL = 1.5;

/** Vitória contra o chefe: câmera lenta com a cena em silhueta. */
export const LENTO = { duracao: 1.6, ritmo: 0.25 };

/** Balanço da tela no golpe giratório do chefe, em segundos e pixels do mundo. */
export const BALANCO = { duracao: 0.28, forca: 3 };
