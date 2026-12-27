/** Ferramentas de desenho em pixels: formas sombreadas com luz de cima à esquerda. */
import type Phaser from 'phaser';

/** Do mais claro para o mais escuro. */
export type Tons = readonly string[];

const LUZ = { x: -0.55, y: -0.83 };
const cores = new Map<string, [number, number, number]>();

function rgb(cor: string): [number, number, number] {
  let c = cores.get(cor);
  if (!c) {
    const n = parseInt(cor.slice(1), 16);
    c = [n >> 16, (n >> 8) & 255, n & 255];
    cores.set(cor, c);
  }
  return c;
}

/** Sempre o mesmo "acaso" para a mesma semente: o cenário não muda a cada abertura. */
export function acaso(semente: number): () => number {
  let s = semente * 7919;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function sorteado(x: number, y: number, semente: number): number {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(semente, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/** Ruído suave de 0 a 1: faz manchas naturais de grama, folhas e terra. */
export function ruido(x: number, y: number, semente: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const u = (x - xi) ** 2 * (3 - 2 * (x - xi));
  const v = (y - yi) ** 2 * (3 - 2 * (y - yi));
  const a = sorteado(xi, yi, semente);
  const b = sorteado(xi + 1, yi, semente);
  const c = sorteado(xi, yi + 1, semente);
  const d = sorteado(xi + 1, yi + 1, semente);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export class Folha {
  private readonly dados: Uint8ClampedArray<ArrayBuffer>;

  constructor(
    readonly largura: number,
    readonly altura: number,
  ) {
    this.dados = new Uint8ClampedArray(largura * altura * 4);
  }

  ponto(x: number, y: number, cor: string): void {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.largura || y >= this.altura) return;
    const [r, g, b] = rgb(cor);
    const i = (y * this.largura + x) * 4;
    this.dados[i] = r;
    this.dados[i + 1] = g;
    this.dados[i + 2] = b;
    this.dados[i + 3] = 255;
  }

  caixa(x: number, y: number, w: number, h: number, cor: string): void {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.ponto(x + i, y + j, cor);
  }

  cheio(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.largura && y < this.altura && this.dados[(y * this.largura + x) * 4 + 3] > 0;
  }

  /** Desenho feito com letras; ponto e espaço são vazios. */
  mapa(x: number, y: number, linhas: readonly string[], paleta: Record<string, string>): void {
    linhas.forEach((linha, j) => {
      for (let i = 0; i < linha.length; i++) {
        const cor = paleta[linha[i]];
        if (cor) this.ponto(x + i, y + j, cor);
      }
    });
  }

  /** Braço, perna, galho: cilindro sombreado que pode afinar. */
  membro(x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, tons: Tons): void {
    const r = Math.max(r0, r1) + 1;
    const dx = x1 - x0;
    const dy = y1 - y0;
    const tamanho = dx * dx + dy * dy || 1;
    for (let y = Math.floor(Math.min(y0, y1) - r); y <= Math.max(y0, y1) + r; y++) {
      for (let x = Math.floor(Math.min(x0, x1) - r); x <= Math.max(x0, x1) + r; x++) {
        const t = Math.min(1, Math.max(0, ((x - x0) * dx + (y - y0) * dy) / tamanho));
        const fx = x - x0 - dx * t;
        const fy = y - y0 - dy * t;
        const raio = r0 + (r1 - r0) * t;
        if (fx * fx + fy * fy > raio * raio) continue;
        this.ponto(x, y, tom(tons, (fx * LUZ.x + fy * LUZ.y) / Math.max(raio, 0.5)));
      }
    }
  }

  /** Tufo de folhas ou nuvem: borda irregular e luz em pequenos grupos. */
  tufo(cx: number, cy: number, rx: number, ry: number, tons: Tons, semente: number, grao = 1): void {
    for (let y = Math.floor(cy - ry * 1.2); y <= cy + ry * 1.2; y++) {
      for (let x = Math.floor(cx - rx * 1.2); x <= cx + rx * 1.2; x++) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        const borda = 1 + (ruido(x / 3.5, y / 3, semente) - 0.55) * 0.75;
        if (dx * dx + dy * dy > borda) continue;
        const grupo = ruido(x / (5 * grao), y / (3.6 * grao), semente + 1) - 0.5;
        const folha = ruido(x / 1.7, y / 1.4, semente + 2) - 0.5;
        this.ponto(x, y, tom(tons, dx * LUZ.x * 0.8 + dy * LUZ.y * 0.8 + grupo * 1.1 + folha * 0.7));
      }
    }
  }

  /** Contorno suave: a própria cor do lado, bem mais escura. */
  contornar(): void {
    const { largura: w, altura: h, dados } = this;
    const novos: [number, number, number, number][] = [];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (this.cheio(x, y)) continue;
        for (const [vx, vy] of [[x, y + 1], [x + 1, y], [x - 1, y], [x, y - 1]]) {
          if (!this.cheio(vx, vy)) continue;
          const i = (vy * w + vx) * 4;
          novos.push([(y * w + x) * 4, dados[i], dados[i + 1], dados[i + 2]]);
          break;
        }
      }
    }
    for (const [i, r, g, b] of novos) {
      dados[i] = r * 0.24 + 16;
      dados[i + 1] = g * 0.2 + 10;
      dados[i + 2] = b * 0.24 + 24;
      dados[i + 3] = 255;
    }
  }

  /** Halo por fora do contorno, só entre os cantos (x0, y0) e (x1, y1). `forca` vai de 0 a 1; `voltas` é a grossura. */
  brilhar(cor: string, forca: number, voltas: number, x0: number, y0: number, x1: number, y1: number): void {
    const { largura: w, altura: h, dados } = this;
    const [r, g, b] = rgb(cor);
    for (let volta = 0; volta < voltas; volta++) {
      const novos: number[] = [];
      for (let y = Math.max(0, Math.round(y0)); y < Math.min(h, y1); y++) {
        for (let x = Math.max(0, Math.round(x0)); x < Math.min(w, x1); x++) {
          if (!this.cheio(x, y) && (this.cheio(x, y + 1) || this.cheio(x + 1, y) || this.cheio(x - 1, y) || this.cheio(x, y - 1))) novos.push((y * w + x) * 4);
        }
      }
      for (const i of novos) dados.set([r, g, b, (255 * forca) / (volta + 1)], i);
    }
  }

  recortar(x: number, y: number, largura: number, altura: number): Folha {
    return this.copiar(largura, altura, (i, j) => [x + i, y + j]);
  }

  /** Só a parte desenhada, sem sobra em volta. */
  aparar(): Folha {
    let [x0, y0, x1, y1] = [this.largura, this.altura, 0, 0];
    for (let y = 0; y < this.altura; y++) {
      for (let x = 0; x < this.largura; x++) {
        if (!this.cheio(x, y)) continue;
        [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
      }
    }
    return this.recortar(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
  }

  /** Vira o desenho de costas no chão, sem perder nenhum pixel. */
  deitar(folga: number): Folha {
    const { largura: w, altura: h } = this;
    // A cabeça vai para a esquerda; `folga` ergue o corpo no quique da queda.
    let baixo = 0;
    for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) if (this.cheio(x, y)) baixo = Math.max(baixo, w - x);
    return this.copiar(h, w, (i, j) => [w - 1 - (j - (w - baixo) + folga), i]);
  }

  private copiar(largura: number, altura: number, de: (x: number, y: number) => [number, number]): Folha {
    const nova = new Folha(largura, altura);
    for (let y = 0; y < altura; y++) {
      for (let x = 0; x < largura; x++) {
        const [ox, oy] = de(x, y);
        if (!this.cheio(ox, oy)) continue;
        const i = (oy * this.largura + ox) * 4;
        nova.dados.set(this.dados.subarray(i, i + 4), (y * largura + x) * 4);
      }
    }
    return nova;
  }

  /** Troca o desenho de uma textura que já existe, do mesmo tamanho. */
  pintarEm(textura: Phaser.Textures.CanvasTexture): void {
    textura.getContext().putImageData(new ImageData(this.dados, this.largura, this.altura), 0, 0);
    textura.refresh();
  }

  registrar(cena: Phaser.Scene, nome: string): void {
    const textura = cena.textures.createCanvas(nome, this.largura, this.altura)!;
    textura.getContext().putImageData(new ImageData(this.dados, this.largura, this.altura), 0, 0);
    textura.refresh();
  }
}

/** Luz de -1 (sombra) a 1 (claro) escolhe a cor. */
function tom(tons: Tons, luz: number): string {
  const i = Math.floor(((0.75 - luz) / 1.5) * tons.length);
  return tons[Math.min(tons.length - 1, Math.max(0, i))];
}
