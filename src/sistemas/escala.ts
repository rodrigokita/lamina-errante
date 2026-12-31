/** Passa a força de um progresso antigo para os números de hoje, sem tirar ninguém do lugar em que estava. */
import { ATRIBUTOS_INICIAIS } from '../dados/balanceamento';
import { MARCOS, MARCOS_ANTIGOS } from '../dados/marcos';
import type { Atributos, PorTipo } from '../dados/tipos';

/** Acha entre quais marcos antigos o valor está e devolve o mesmo ponto do caminho entre os novos. */
function converter(valor: number, qual: (a: Atributos) => number): number {
  const antes = [ATRIBUTOS_INICIAIS, ...MARCOS_ANTIGOS].map(qual);
  const agora = [ATRIBUTOS_INICIAIS, ...MARCOS].map(qual);
  // Quem passou do último marco continua no mesmo passo do último trecho.
  const trechos = antes.map((_, k) => k).filter((k) => k > 0 && antes[k] > antes[k - 1]);
  const i = trechos.find((k) => valor <= antes[k]) ?? trechos[trechos.length - 1];
  const parte = (valor - antes[i - 1]) / (antes[i] - antes[i - 1]);
  return Math.max(agora[0], Math.round((agora[i - 1] + parte * (agora[i] - agora[i - 1])) * 10) / 10);
}

const TIPOS = ['corte', 'perfuracao', 'impacto'] as const;

export function converterForca(antiga: Atributos): Atributos {
  const porTipo = (qual: 'dano' | 'defesa') =>
    Object.fromEntries(TIPOS.map((t) => [t, converter(antiga[qual][t], (a) => a[qual][t])])) as unknown as PorTipo;
  return {
    vida: Math.round(converter(antiga.vida, (a) => a.vida)),
    regeneracao: converter(antiga.regeneracao, (a) => a.regeneracao),
    dano: porTipo('dano'),
    defesa: porTipo('defesa'),
  };
}
