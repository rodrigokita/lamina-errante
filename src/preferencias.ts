/** Escolhas de som, tremor e controle. Ficam fora do progresso: são do aparelho, não da partida. */
import { LUGAR_PADRAO, type LugarDoControle } from './ui/controle';

export interface Preferencias {
  musica: boolean;
  efeitos: boolean;
  tremor: boolean;
}

const CHAVE = 'lamina-errante:preferencias';
const PADRAO: Preferencias & { controle: LugarDoControle } = { musica: true, efeitos: true, tremor: true, controle: LUGAR_PADRAO };

const ehLugar = (valor: unknown): boolean =>
  typeof valor === 'object' && valor !== null && Number.isFinite((valor as LugarDoControle).x) && Number.isFinite((valor as LugarDoControle).base);

function ler(): typeof PADRAO {
  try {
    const salvas: unknown = JSON.parse(localStorage.getItem(CHAVE) ?? '{}');
    const certas = Object.entries(salvas ?? {}).filter(([nome, valor]) =>
      nome === 'controle' ? ehLugar(valor) : nome in PADRAO && typeof valor === 'boolean',
    );
    return { ...PADRAO, ...Object.fromEntries(certas) };
  } catch {
    return { ...PADRAO };
  }
}

export const preferencias: Readonly<typeof PADRAO> = ler();

export function mudarPreferencia<T extends keyof typeof PADRAO>(nome: T, valor: (typeof PADRAO)[T]): void {
  (preferencias as typeof PADRAO)[nome] = valor;
  try {
    localStorage.setItem(CHAVE, JSON.stringify(preferencias));
  } catch {
    // Sem espaço ou navegação privada: vale só até fechar.
  }
}
