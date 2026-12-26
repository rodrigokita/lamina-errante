import type { Raridade } from './armas';
import type { TipoDano } from './tipos';

/** Peças de defesa. Cada cópia soma defesa contra um tipo. */
export type LugarPeca = 'cabeca' | 'corpo';

export interface DadosPeca {
  lugar: LugarPeca;
  nome: string;
  raridade: Raridade;
  tipo: TipoDano;
  defesaPorCopia: number;
}

export type IdPeca = 'elmoLua' | 'elmoSeda' | 'elmoMare' | 'couracaBrasa' | 'couracaCasco';

export const PECAS: Record<IdPeca, DadosPeca> = {
  elmoLua: { lugar: 'cabeca', nome: 'Elmo da Lua', raridade: 'incomum', tipo: 'impacto', defesaPorCopia: 160 },
  elmoSeda: { lugar: 'cabeca', nome: 'Elmo de Seda', raridade: 'raro', tipo: 'corte', defesaPorCopia: 520 },
  elmoMare: { lugar: 'cabeca', nome: 'Elmo da Maré', raridade: 'epico', tipo: 'perfuracao', defesaPorCopia: 12_000 },
  couracaBrasa: { lugar: 'corpo', nome: 'Couraça de Brasa', raridade: 'epico', tipo: 'perfuracao', defesaPorCopia: 12_000 },
  couracaCasco: { lugar: 'corpo', nome: 'Couraça de Casco', raridade: 'epico', tipo: 'corte', defesaPorCopia: 12_000 },
};
