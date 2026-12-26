import { EVOLUCAO } from '../dados/armas';
import { MULT_CRITICO, MULT_TIPO } from '../dados/balanceamento';
import { INIMIGOS, type IdInimigo } from '../dados/inimigos';
import type { DadosRegiao } from '../dados/regioes';
import type { Relacao, TipoDano } from '../dados/tipos';

/** Como este tipo de dano funciona neste inimigo. Os dados dele valem mais que os da região. */
export function relacaoCom(especie: IdInimigo, tipo: TipoDano, regiao: DadosRegiao): Relacao {
  return INIMIGOS[especie].relacoes[tipo] ?? (regiao.fraqueza === tipo ? 'fraco' : 'normal');
}

/** Só o que foge do normal, para mostrar os ícones. */
export function relacoesDe(especie: IdInimigo, regiao: DadosRegiao): [TipoDano, Relacao][] {
  return (['corte', 'perfuracao', 'impacto'] as const)
    .map((tipo): [TipoDano, Relacao] => [tipo, relacaoCom(especie, tipo, regiao)])
    .filter(([, relacao]) => relacao !== 'normal');
}

export function danoComEstrelas(danoPorCopia: number, estrelas: number): number {
  return danoPorCopia * EVOLUCAO.multiplicador ** estrelas;
}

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
