export type TipoDano = 'corte' | 'perfuracao' | 'impacto';
export type Relacao = 'fraco' | 'normal' | 'resisteLeve' | 'resiste';
export type PorTipo = Record<TipoDano, number>;

/** O que o herói já absorveu. Fica para sempre. */
export interface Atributos {
  vida: number;
  regeneracao: number;
  dano: PorTipo;
  defesa: PorTipo;
}

export type Premio =
  | { atributo: 'vida' | 'regeneracao'; valor: number }
  | { atributo: 'dano' | 'defesa'; tipo: TipoDano; valor: number };
