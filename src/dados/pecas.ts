import type { Raridade } from './armas';
import type { TipoDano } from './tipos';

/**
 * Peças de defesa. Cada cópia soma defesa contra um tipo. Chegam aos poucos, uma raridade por vez: o primeiro
 * elmo é o do chefe da Região 4, a primeira couraça, a do chefe da Região 5, e a melhor de todas só sai na Torre.
 */
export type LugarPeca = 'cabeca' | 'corpo';

export interface DadosPeca {
  lugar: LugarPeca;
  nome: string;
  raridade: Raridade;
  tipo: TipoDano;
  defesaPorCopia: number;
}

export type IdPeca = 'chapeuPalha' | 'coleteCouro' | 'elmoLua' | 'elmoSeda' | 'elmoMare' | 'couracaBrasa' | 'couracaCasco';

export const PECAS: Record<IdPeca, DadosPeca> = {
  chapeuPalha: { lugar: 'cabeca', nome: 'Chapéu de Palha', raridade: 'comum', tipo: 'corte', defesaPorCopia: 50 },
  elmoSeda: { lugar: 'cabeca', nome: 'Elmo de Seda', raridade: 'incomum', tipo: 'corte', defesaPorCopia: 90 },
  coleteCouro: { lugar: 'corpo', nome: 'Colete de Couro', raridade: 'comum', tipo: 'perfuracao', defesaPorCopia: 60 },
  elmoMare: { lugar: 'cabeca', nome: 'Elmo da Maré', raridade: 'raro', tipo: 'perfuracao', defesaPorCopia: 120 },
  couracaBrasa: { lugar: 'corpo', nome: 'Couraça de Brasa', raridade: 'raro', tipo: 'perfuracao', defesaPorCopia: 120 },
  couracaCasco: { lugar: 'corpo', nome: 'Couraça de Casco', raridade: 'epico', tipo: 'corte', defesaPorCopia: 350 },
  elmoLua: { lugar: 'cabeca', nome: 'Elmo da Lua', raridade: 'epico', tipo: 'impacto', defesaPorCopia: 350 },
};
