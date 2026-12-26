/** Elmos: na cabeça dos guerreiros e guardados na bolsa. */
import type { Folha, Tons } from './pincel';

export interface Elmo {
  elmo: Tons;
  rosto: Tons;
  /** Máscara de ferro que cobre a boca. */
  mascara: Tons;
  olho: string;
  crista: Tons;
  chifre: number;
  /** Meia-lua no lugar do chifre da frente. */
  lua?: boolean;
}

/** `vazio` desenha só a peça, sem rosto dentro. */
export function cabecaDeElmo(k: number, e: Elmo, vazio = false): (f: Folha, x: number, y: number) => void {
  return (f, x, y) => {
    const m = (x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, tons: Tons) =>
      f.membro(x + x0 * k, y + y0 * k, x + x1 * k, y + y1 * k, r0 * k, r1 * k, tons);
    // Chifre de trás, casco, protetor de nuca, rosto e máscara, nesta ordem.
    if (!e.lua) m(-1, -11, -4, -11 - e.chifre, 1.5, 0.5, e.crista.slice(1));
    m(-0.5, -9, 0.8, -9, 5.8, 5.4, e.elmo);
    m(-4, -6, -6.5, -1, 2.6, 2, e.elmo.slice(1));
    m(-4, -4, -6.8, -1, 1.2, 0.8, e.elmo);
    m(1.2, -5, 1.4, -4, 4, 3.8, vazio ? ['#2a2036', '#1c1526'] : e.rosto);
    m(2, -2.4, 3.4, -2.4, 3.2, 2.5, e.mascara);
    for (let i = 0; i < 3; i++) f.caixa(x + (1.5 + i * 1.5) * k, y - 2.6 * k, 1, Math.round(1.8 * k), e.mascara[3]);
    f.caixa(x + 1.2 * k, y - 6 * k, Math.round(4.6 * k), Math.round(1.6 * k), '#1a1220');
    if (!vazio) f.caixa(x + 2.6 * k, y - 5.6 * k, Math.round(2 * k), Math.max(1, Math.round(0.7 * k)), e.olho);
    m(-5.5, -7.6, 6.6, -7, 1.3, 0.9, e.elmo);
    m(-4, -8.6, 5, -8.4, 0.5, 0.5, [e.crista[1]]);
    if (e.lua) {
      // Meia-lua deitada na testa, com as duas pontas para cima.
      for (let a = 0.1; a < Math.PI - 0.1; a += 0.12) {
        const grossa = Math.sin(a) * 1.3 * k;
        m(2 + Math.cos(a) * 6, -15 + Math.sin(a) * 5, 2 + Math.cos(a) * 6, -15 + Math.sin(a) * 5, grossa / k, grossa / k, e.crista);
      }
      return;
    }
    m(2.4, -10, 6, -11 - e.chifre, 1.7, 0.5, e.crista);
    m(3, -9.6, 3, -9.6, 1.6, 1.6, e.crista);
  };
}

export const ELMO_LUA: Elmo = {
  elmo: ['#a9c4ee', '#6f8fc8', '#4a679c', '#314872'],
  rosto: ['#d8b49c', '#ac8878', '#7c6060'],
  mascara: ['#5f7096', '#46557a', '#323e5e', '#212a44'],
  olho: '#b8fff0',
  crista: ['#ffffff', '#fff0b0', '#d8b860'],
  chifre: 2,
  lua: true,
};

export const ELMO_SEDA: Elmo = {
  elmo: ['#c9a8f0', '#9470cc', '#694a9c', '#46306e'],
  rosto: ['#d8b49c', '#ac8878', '#7c6060'],
  mascara: ['#f4eef8', '#c8bcd8', '#9488a8', '#645a7a'],
  olho: '#ffd0f0',
  crista: ['#ffffff', '#f0c8ff', '#b888d8'],
  chifre: 6,
};

export const ELMO_MARE: Elmo = {
  elmo: ['#8ce0cc', '#48a498', '#2c746f', '#1b4c4e'],
  rosto: ['#d8b49c', '#ac8878', '#7c6060'],
  mascara: ['#4f7c80', '#335a60', '#203e46', '#13272e'],
  olho: '#ffd070',
  crista: ['#fff0b8', '#ffc850', '#c07c30'],
  chifre: 8,
};
