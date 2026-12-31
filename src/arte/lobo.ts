/** Os lobos das caçadas de Kiba, únicos inimigos de quatro patas. */
import { FOLEGO, type Movimento } from './personagens';
import { volta } from './curva';
import { Folha, type Tons } from './pincel';

interface Pelagem {
  pelo: Tons;
  barriga: Tons;
  /** Pontas da crina e da cauda. */
  ponta: Tons;
  olho: string;
  tamanho: number;
}

const PELAGENS: Record<string, Pelagem> = {
  lobo: {
    pelo: ['#eef2ff', '#b4bedc', '#7a86ac', '#4c5678'],
    barriga: ['#ffffff', '#dde4f4', '#a8b2cc'],
    ponta: ['#fff8b0', '#ffe04a', '#d09a20'],
    olho: '#ffd21c',
    tamanho: 1,
  },
  loboSombra: {
    pelo: ['#8a7cc0', '#5c4c90', '#3e3268', '#282046'],
    barriga: ['#c8c0ec', '#9a8ccc', '#6c5ca0'],
    ponta: ['#d8fff4', '#6ce0d0', '#2c948c'],
    olho: '#8cffe8',
    tamanho: 1,
  },
  loboAlfa: {
    pelo: ['#6c6494', '#443a6c', '#2e264e', '#1e1834'],
    barriga: ['#d8d4e8', '#a49cc0', '#746a98'],
    ponta: ['#ffd8f0', '#f06cb8', '#983478'],
    olho: '#ff8ad0',
    tamanho: 1.4,
  },
};
const L = 70;
const A = 46;
const CHAO = A - 2;

/** Deslocamento de cada pata no galope: traseiras juntas, dianteiras juntas. */
const GALOPE = [
  { tras: [-9, 2], frente: [10, 2], sobe: 2 },
  { tras: [-3, 0], frente: [4, 0], sobe: 0 },
  { tras: [7, 0], frente: [-6, 3], sobe: 1 },
  { tras: [10, 3], frente: [-8, 5], sobe: 4 },
  { tras: [2, 5], frente: [2, 4], sobe: 5 },
  { tras: [-6, 4], frente: [9, 3], sobe: 4 },
];

export const QUADROS_DO_GALOPE = GALOPE.length * 3;

/** Desenha nas medidas do lobo comum e aumenta tudo para o alfa. */
class Lapis {
  private readonly folha: Folha;

  constructor(private readonly k: number) {
    this.folha = new Folha(Math.round(L * k), Math.round(A * k));
  }

  membro(x: number, y: number, x2: number, y2: number, r: number, r2: number, tons: Tons): void {
    const { k } = this;
    this.folha.membro(x * k, y * k, x2 * k, y2 * k, r * k, r2 * k, tons);
  }

  caixa(x: number, y: number, l: number, a: number, cor: string): void {
    const { k } = this;
    this.folha.caixa(Math.round(x * k), Math.round(y * k), Math.round(l * k), Math.round(a * k), cor);
  }

  pronto(): Folha {
    this.folha.contornar();
    return this.folha;
  }
}

export function lobo(movimento: Movimento, i: number, quem: string): Folha {
  const { pelo: PELO, barriga: BARRIGA, ponta: RAIO, olho, tamanho } = PELAGENS[quem];
  const f = new Lapis(tamanho);
  if (movimento === 'cair' && i >= 2) return deitado(f, PELO);
  let tras = [0, 0];
  let frente = [0, 0];
  let sobe = 0;
  /** Quanto a cabeça avança e desce. */
  let cabeca = [0, 0];
  let boca = false;
  if (movimento === 'andar') {
    const passo = i / 3;
    const v = (qual: (g: (typeof GALOPE)[number]) => number) => volta(GALOPE.map(qual), passo);
    tras = [v((g) => g.tras[0]), Math.max(0, v((g) => g.tras[1]))];
    frente = [v((g) => g.frente[0]), Math.max(0, v((g) => g.frente[1]))];
    sobe = v((g) => g.sobe);
  }
  if (movimento === 'atacar') {
    // Encolhe para o bote, salta esticado e pousa.
    const salto = i > 0 && i < 3;
    tras = salto ? [-11, 5] : [3, 0];
    frente = salto ? [12, 8] : [2, 0];
    sobe = salto ? 6 : i === 0 || i === 4 ? -5 : 0;
    cabeca = salto ? [3, 2] : [0, 4];
    boca = i > 0 && i < 4;
  }
  // Respira: o corpo baixa e a cabeça vai um desenho depois.
  if (movimento === 'parado') {
    sobe = -FOLEGO.corpo[i % 8];
    cabeca = [0, FOLEGO.cabeca[i % 8] - FOLEGO.corpo[i % 8]];
  }
  if (movimento === 'dano') cabeca = [-3, -2];
  if (movimento === 'cair') sobe = -4 * (i + 1);

  const quadril = { x: 21, y: CHAO - 17 - sobe };
  const peito = { x: 42, y: CHAO - 18 - sobe };
  const pata = (de: { x: number; y: number }, [dx, dy]: number[], longe: boolean) => {
    const tons = longe ? PELO.slice(2) : PELO.slice(1);
    const pe = { x: de.x + dx + (longe ? 3 : 0), y: CHAO - dy };
    const joelho = { x: (de.x + pe.x) / 2 - 2, y: (de.y + pe.y) / 2 + 1 };
    f.membro(de.x, de.y + 2, joelho.x, joelho.y, 3.6, 2.2, tons);
    f.membro(joelho.x, joelho.y, pe.x, pe.y - 1, 2.1, 1.4, tons);
    f.caixa(pe.x - 1, pe.y - 1, 4, 2, longe ? PELO[3] : PELO[1]);
  };
  pata(quadril, [tras[0] + 2, tras[1]], true);
  pata(peito, [frente[0] - 2, frente[1]], true);
  // Cauda em chama, com a ponta de relâmpago.
  const balanco = Math.sin(movimento === 'andar' ? (i / QUADROS_DO_GALOPE) * Math.PI * 2 : i * 0.785) * 2;
  f.membro(quadril.x - 4, quadril.y - 2, 8, quadril.y - 7 + balanco, 3.2, 3.6, PELO);
  f.membro(8, quadril.y - 7 + balanco, 3, quadril.y - 12 + balanco, 2.8, 0.8, RAIO);
  f.membro(quadril.x, quadril.y, peito.x, peito.y, 6.6, 8, PELO);
  f.membro(quadril.x + 4, quadril.y + 4, peito.x, peito.y + 5, 2.4, 3, BARRIGA);
  pata(quadril, tras, false);
  pata(peito, frente, false);
  // Crina espetada ao longo das costas.
  for (let n = 0; n < 7; n++) {
    const x = quadril.x + 6 + n * 3.6;
    f.membro(x, peito.y - 5, x - 4, peito.y - 11 - (n % 2) * 2, 1.6, 0.5, n % 2 ? RAIO : PELO);
  }
  const cx = 52 + cabeca[0];
  const cy = CHAO - 25 - sobe + cabeca[1];
  f.membro(peito.x + 2, peito.y - 3, cx - 1, cy + 1, 6, 4.8, PELO);
  for (const dx of [-3, 1]) f.membro(cx + dx, cy - 3, cx + dx - 2, cy - 10, 1.8, 0.4, dx < 0 ? PELO.slice(2) : PELO);
  f.membro(cx, cy, cx + 1, cy, 5, 4.6, PELO);
  f.membro(cx + 3, cy + 1, cx + 11, cy + 2, 3, 1.7, PELO);
  if (boca) f.membro(cx + 3, cy + 5, cx + 9, cy + 7, 1.8, 1, BARRIGA);
  if (boca) for (const dx of [6, 9]) f.caixa(cx + dx, cy + 4, 1, 2, '#ffffff');
  f.caixa(cx + 11, cy, 2, 2, '#2a2338');
  f.caixa(cx + 2, cy - 2, 3, 2, movimento === 'dano' ? '#2a2338' : olho);
  return f.pronto();
}

function deitado(f: Lapis, PELO: Tons): Folha {
  f.membro(20, CHAO - 6, 42, CHAO - 6, 6, 6.5, PELO);
  for (const x of [24, 40]) f.membro(x, CHAO - 4, x + 10, CHAO - 1, 2.4, 1.4, PELO.slice(1));
  f.membro(15, CHAO - 5, 5, CHAO - 2, 3, 1, PELO);
  f.membro(50, CHAO - 5, 52, CHAO - 5, 5, 4.6, PELO);
  f.membro(54, CHAO - 4, 62, CHAO - 3, 2.8, 1.6, PELO);
  f.caixa(53, CHAO - 7, 3, 1, '#2a2338');
  return f.pronto();
}
