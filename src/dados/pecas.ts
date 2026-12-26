import type { Raridade } from './armas';
import type { TipoDano } from './tipos';

/** Peças de defesa do espaço Cabeça. Cada cópia soma defesa contra um tipo. */
export interface DadosPeca {
  nome: string;
  raridade: Raridade;
  tipo: TipoDano;
  defesaPorCopia: number;
}

export type IdPeca = 'elmoLua' | 'elmoSeda';

export const PECAS: Record<IdPeca, DadosPeca> = {
  elmoLua: { nome: 'Elmo da Lua', raridade: 'incomum', tipo: 'impacto', defesaPorCopia: 160 },
  elmoSeda: { nome: 'Elmo de Seda', raridade: 'raro', tipo: 'corte', defesaPorCopia: 520 },
};
