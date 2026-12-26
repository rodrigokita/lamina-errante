/** Medidas da tela em pixels reais do aparelho. */
export interface Tela {
  largura: number;
  altura: number;
  /** Pixels reais por pixel do mundo. Sempre inteiro. */
  escala: number;
  /** Pixels reais por ponto de tela, para textos e botões. */
  densidade: number;
  margemTopo: number;
  margemBase: number;
}

const LARGURA_DO_MUNDO = 220;
const PROPORCAO_CELULAR = 0.5;

export function medirTela(): Tela {
  const densidade = window.devicePixelRatio || 1;
  const alturaCss = window.innerHeight;
  let larguraCss = window.innerWidth;
  // Computador e tablet: uma coluna com formato de celular no centro.
  if (larguraCss > 500) larguraCss = Math.min(larguraCss, alturaCss * PROPORCAO_CELULAR);

  const largura = Math.max(1, Math.round(larguraCss * densidade));
  const altura = Math.max(1, Math.round(alturaCss * densidade));
  const margens = getComputedStyle(document.getElementById('areaSegura')!);
  return {
    largura,
    altura,
    escala: Math.max(1, Math.round(largura / LARGURA_DO_MUNDO)),
    densidade,
    margemTopo: (parseFloat(margens.paddingTop) || 0) * densidade,
    margemBase: (parseFloat(margens.paddingBottom) || 0) * densidade,
  };
}

/**
 * Encaixa uma posição do mundo no pixel real mais próximo da tela.
 * Arredondar para o pixel do mundo daria saltos de `escala` pixels, e o movimento pareceria travar.
 */
export function encaixar(valor: number, escala: number): number {
  return Math.round(valor * escala) / escala;
}
