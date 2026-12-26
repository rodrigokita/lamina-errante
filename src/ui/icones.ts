import type { Premio, TipoDano } from '../dados/tipos';

export const ICONE_TIPO: Record<TipoDano, string> = {
  corte: 'icone_corte',
  perfuracao: 'icone_perfuracao',
  impacto: 'icone_impacto',
};

export function iconeDoPremio(premio: Premio): string {
  switch (premio.atributo) {
    case 'vida':
      return 'icone_vida';
    case 'regeneracao':
      return 'icone_regeneracao';
    case 'defesa':
      return 'icone_defesa';
    case 'dano':
      return ICONE_TIPO[premio.tipo];
  }
}
