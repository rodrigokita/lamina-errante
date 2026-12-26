import { MULT_CRITICO, MULT_TIPO } from '../dados/balanceamento';
import type { Relacao } from '../dados/tipos';

export function ataqueDaArma(copias: number, danoPorCopia: number): number {
  return copias * danoPorCopia;
}

/** Cada arma soma só o próprio ataque ao atributo absorvido. */
export function golpe(absorvido: number, ataqueArma: number): number {
  return absorvido + ataqueArma;
}

export function danoCausado(
  valorGolpe: number,
  relacao: Relacao,
  critico: boolean,
  multCritico = MULT_CRITICO,
): number {
  return valorGolpe * MULT_TIPO[relacao] * (critico ? multCritico : 1);
}

export function dps(armas: { golpe: number; recarga: number }[]): number {
  return armas.reduce((total, arma) => total + arma.golpe / arma.recarga, 0);
}

export function danoRecebido(ataqueInimigo: number, defesa: number): number {
  return Math.max(0, ataqueInimigo - defesa);
}

export function defesaTotal(absorvida: number, defesasDasPecas: number[]): number {
  return defesasDasPecas.reduce((total, defesa) => total + defesa, absorvida);
}
