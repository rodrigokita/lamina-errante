/** Elmos e couraças do Ren. O mesmo desenho serve para o corpo e, maior, para o ícone da bolsa. */
import type { IdPeca } from '../dados/pecas';
import type { Ponto } from '../sistemas/espaco';
import type { Folha, Tons } from './pincel';

export type IdElmo = 'elmoLua' | 'elmoSeda' | 'elmoMare';
export type IdCouraca = Exclude<IdPeca, IdElmo>;

interface Elmo {
  tons: Tons;
  /** Nervuras do casco e cordão das placas da nuca. */
  friso: string;
  enfeite: Tons;
}

const ELMOS: Record<IdElmo, Elmo> = {
  elmoLua: { tons: ['#b4cdf2', '#7898d0', '#4e6ba2', '#314872'], friso: '#dfe9fb', enfeite: ['#ffffff', '#fff0b0', '#d8b860'] },
  elmoSeda: { tons: ['#d2b4f4', '#9c78d4', '#6c4ca0', '#46306e'], friso: '#f4e4ff', enfeite: ['#ffffff', '#f4d0ff', '#c090dc'] },
  elmoMare: { tons: ['#94e6d2', '#4cac9f', '#2c746f', '#1b4c4e'], friso: '#ffd870', enfeite: ['#fff0b8', '#ffc850', '#c07c30'] },
};

/** (x, y) é o pescoço. O rosto fica à mostra: `vazio` pinta o oco, para a peça guardada. */
export function elmo(id: IdElmo, f: Folha, x: number, y: number, k = 1, onda = 0, vazio = false): void {
  const { tons, friso, enfeite } = ELMOS[id];
  const m = (x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, cores: Tons) =>
    f.membro(x + x0 * k, y + y0 * k, x + x1 * k, y + y1 * k, r0 * k, r1 * k, cores);

  if (id === 'elmoSeda') {
    // Duas fitas de seda presas atrás, no ritmo do cachecol.
    for (const fita of [0, 1]) {
      for (let i = 0; i < 13 * k; i++) {
        const t = i / (13 * k);
        const px = x + (-6 - t * (5 + fita * 3)) * k;
        const py = y + (-7 + fita * 2 + t * (11 - fita * 4)) * k + Math.sin(onda - t * 5 + fita) * t * 2;
        f.caixa(px, py, Math.round(2 * k), 1, enfeite[(i + fita) % 5 === 0 ? 2 : 1]);
      }
    }
  }
  if (id === 'elmoMare') {
    // Barbatana que desce da testa até a nuca.
    for (let a = 0; a <= 1; a += 0.04) {
      const ang = Math.PI * (0.42 + a * 0.62);
      const alto = 3.2 + Math.sin(a * Math.PI) * 2.6 + (Math.round(a * 10) % 2);
      const [cx, cy] = [-0.5 + Math.cos(ang) * 6, -6.5 - Math.sin(ang) * 6.5];
      m(cx, cy, cx + Math.cos(ang) * alto * 0.8, cy - Math.sin(ang) * alto * 0.8, 0.8, 0.4, a > 0.5 ? enfeite.slice(1) : enfeite);
    }
  }
  if (vazio) m(1.4, -4.4, 1.6, -3.4, 4.6, 3.8, ['#2a2036', '#1c1526']);

  // Placas da nuca, uma sobre a outra.
  for (let i = 2; i >= 0; i--) {
    m(-4.6 - i * 0.9, -5 + i * 2.3, -6.4 - i * 0.9, -4.4 + i * 2.3, 1.9, 1.5, tons.slice(1));
    m(-4 - i * 0.9, -3.6 + i * 2.3, -7.4 - i * 0.9, -2.8 + i * 2.3, 0.4, 0.4, [friso]);
  }
  // Casco redondo com nervuras.
  const alto = Math.round(7.6 * k);
  for (let j = 0; j <= alto; j++) {
    const meia = 6.9 * k * Math.sqrt(Math.max(0, 1 - (j / (alto + 0.6)) ** 2));
    for (let i = -Math.round(meia); i <= meia; i++) {
      const lado = i / Math.max(1, meia);
      const luz = lado * 0.9 - (j / alto) * 0.7;
      const nervura = [-0.45, 0.1, 0.62].some((n) => Math.abs(lado - n) * meia < 0.5);
      f.ponto(x - 0.4 * k + i, y - 6 * k - j, nervura ? tons[2] : tons[luz < -0.75 ? 0 : luz < 0.05 ? 1 : luz < 0.55 ? 2 : 3]);
    }
  }
  // Aba por cima dos olhos, com o friso.
  m(-6.4, -6.2, 7.2, -5.9, 1.2, 0.8, tons);
  m(-5.8, -7.4, 5.8, -7.2, 0.45, 0.45, [friso]);

  if (id === 'elmoLua') {
    for (let a = 0.05; a < Math.PI - 0.05; a += 0.1 / k) {
      const [px, py] = [2.4 + Math.cos(a) * 6.4, -16.4 + Math.sin(a) * 6];
      const grossa = 0.45 + Math.sin(a) ** 2 * 1.2;
      m(px, py, px, py, grossa, grossa, enfeite);
    }
  } else if (id === 'elmoSeda') {
    // Antenas de mariposa, com penugem de um lado.
    for (const [dx, sobe, cores] of [[-5, 8, enfeite.slice(1)], [7, 8.5, enfeite]] as const) {
      for (let t = 0; t <= 1; t += 0.08 / k) {
        const [px, py] = [1.6 + dx * t ** 1.5, -10.4 - sobe * t];
        m(px, py, px, py, 0.6, 0.6, cores);
        if (Math.round(t * sobe) % 2 && t > 0.2) m(px, py, px + Math.sign(dx) * 2 * (1.1 - t * 0.6), py + 0.6, 0.4, 0.3, cores);
      }
    }
    m(2.4, -9.8, 2.4, -9.8, 1.6, 1.6, ['#fff4ff', '#ff9ad8', '#b04c90']);
  } else {
    // Onda dourada enrolada na testa.
    m(0.4, -9, 5.4, -10.6, 1, 1.3, enfeite);
    m(5.4, -10.6, 7.6, -13.6, 1.3, 1, enfeite);
    m(7.6, -13.6, 5.6, -15.2, 1, 0.7, enfeite);
    m(5.6, -15.2, 4.4, -13.6, 0.7, 0.5, enfeite.slice(1));
  }
}

interface Couraca {
  tons: Tons;
  friso: string;
  joia: Tons;
}

export const COURACAS: Record<IdCouraca, Couraca> = {
  couracaBrasa: { tons: ['#ffb878', '#e4703e', '#a43c38', '#682834'], friso: '#ffe08a', joia: ['#fffbe0', '#ffe870', '#ff9a30'] },
  couracaCasco: { tons: ['#b0e2c6', '#6cb094', '#407468', '#284c4a'], friso: '#f0e0b0', joia: ['#fff4d0', '#d8b878', '#8a6a48'] },
};

/** Cor da placa em (i, j), contados do alto do peito: fileiras costuradas na de brasa, escamas na de casco. */
export function placa(id: IdCouraca, i: number, j: number, lado: number): string {
  const { tons, friso } = COURACAS[id];
  const luz = lado < -0.45 ? 0 : lado < 0.2 ? 1 : lado < 0.7 ? 2 : 3;
  if (id === 'couracaBrasa') {
    if (j % 3 === 0) return (i + j) % 4 === 0 ? tons[3] : friso;
    return tons[luz];
  }
  // Casco de tartaruga: placas grandes desencontradas, separadas por um risco escuro.
  const fila = Math.floor(j / 5);
  const coluna = (((i + 3 + fila * 3) % 6) + 6) % 6;
  if (j % 5 === 4 || coluna === 0) return tons[3];
  return tons[Math.min(2, Math.max(0, luz - (j % 5 === 0 ? 1 : 0)))];
}

/** Peito e saia, do pescoço ao quadril. A pedra do peito da brasa pulsa. */
export function peitoral(id: IdCouraca, f: Folha, pescoco: Ponto, quadril: Ponto, onda: number): void {
  const { friso, joia } = COURACAS[id];
  const alto = quadril.y - pescoco.y;
  for (let j = 2; j < alto + 7; j++) {
    const t = Math.min(1, j / alto);
    const centro = pescoco.x + (quadril.x - pescoco.x) * t;
    const saia = Math.max(0, j - alto);
    const meia = j < 6 ? 5.4 : 5 + saia * 0.42;
    for (let i = -Math.round(meia); i <= meia; i++) {
      // Saia aberta em abas.
      if (saia > 2 && Math.abs(i) < 1) continue;
      f.ponto(centro + i, pescoco.y + j, saia === 6 ? friso : placa(id, i, j, i / meia));
    }
  }
  const x = pescoco.x + (quadril.x - pescoco.x) * 0.45 + 2;
  const y = pescoco.y + 5.4;
  if (id === 'couracaBrasa') {
    const r = 1.7 + Math.sin(onda * 0.8) * 0.4;
    f.membro(x, y, x, y, r, r, joia);
  }
}

/** Placa das costas da couraça de casco: aparece por trás do corpo. */
export function costasDeCasco(f: Folha, x: number, y: number): void {
  const { tons, friso } = COURACAS.couracaCasco;
  f.membro(x - 4.4, y + 5, x - 4.6, y + 9, 5, 4.4, [tons[1], tons[2], tons[3]]);
  for (let a = 1.7; a < 4.6; a += 0.12) f.ponto(x - 4.6 + Math.cos(a) * 5, y + 7 - Math.sin(a) * 6.6, friso);
}

/** Ombreira: labaredas na de brasa, meia concha na de casco. */
export function ombreiraDe(id: IdCouraca, f: Folha, { x, y }: Ponto, onda: number, k = 1): void {
  const { tons, friso, joia } = COURACAS[id];
  // Sombra por baixo, para a ombreira se soltar da manga e do peito.
  const sombra = ['#2a1c30'];
  if (id === 'couracaCasco') {
    f.membro(x - 0.4 * k, y + 0.8 * k, x - 0.4 * k, y + 1.4 * k, 4.9 * k, 4.6 * k, sombra);
    f.membro(x - 0.8 * k, y, x - 0.8 * k, y + 1.2 * k, 4.3 * k, 4 * k, tons);
    for (const [dx, dy] of [[-2, 0], [1, -1], [0, 2.4]]) f.ponto(x + (dx - 0.8) * k, y + dy * k, tons[3]);
    f.membro(x - 4.6 * k, y + 4 * k, x + 3 * k, y + 4 * k, 0.5 * k, 0.5 * k, [friso]);
    return;
  }
  for (let j = 1; j < 7 * k + 1; j++) {
    const meia = Math.round((3 + (j / (7 * k)) * 1.8) * k) + 1;
    f.caixa(x - k - meia, y - 2 * k + j, meia * 2 + 1, 1, sombra[0]);
  }
  for (const [dx, alto] of [[-3.6, 5], [-1.4, 6.6], [1, 4.6]]) {
    const treme = Math.sin(onda + dx) * 0.5;
    f.membro(x + dx * k, y - k, x + (dx - 1.4 + treme) * k, y - alto * k, 1.3 * k, 0.4 * k, alto > 6 ? joia : [joia[1], joia[2], tons[1]]);
  }
  for (let j = 0; j < 7 * k; j++) {
    const meia = (3 + (j / (7 * k)) * 1.8) * k;
    for (let i = -Math.round(meia); i <= meia; i++) {
      f.ponto(x - k + i, y - 2 * k + j, placa(id, i, j, i / meia));
    }
  }
}
