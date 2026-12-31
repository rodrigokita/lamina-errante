/** Escolhas de som, tremor e modo automático. Ficam fora do progresso: são do aparelho, não da partida. */
export interface Preferencias {
  musica: boolean;
  efeitos: boolean;
  tremor: boolean;
  automatico: boolean;
}

const CHAVE = 'lamina-errante:preferencias';
const PADRAO: Preferencias = { musica: true, efeitos: true, tremor: true, automatico: false };

function ler(): Preferencias {
  try {
    const salvas: unknown = JSON.parse(localStorage.getItem(CHAVE) ?? '{}');
    const certas = Object.entries(salvas ?? {}).filter(([nome, valor]) => nome in PADRAO && typeof valor === 'boolean');
    return { ...PADRAO, ...Object.fromEntries(certas) };
  } catch {
    return { ...PADRAO };
  }
}

export const preferencias: Readonly<Preferencias> = ler();

export function mudarPreferencia(nome: keyof Preferencias, valor: boolean): void {
  (preferencias as Preferencias)[nome] = valor;
  try {
    localStorage.setItem(CHAVE, JSON.stringify(preferencias));
  } catch {
    // Sem espaço ou navegação privada: vale só até fechar.
  }
}
