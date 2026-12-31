/** Pano solto, preso só numa ponta: atrasa quando o corpo dispara, chicoteia quando ele para ou se vira. */
import type { Ponto } from '../sistemas/espaco';

const GRAVIDADE = 420;
/** Quanto o ar segura o pano: 1 seguraria tudo. */
const ARRASTO = 0.86;
const PASSO = 1 / 120;

export class Cauda {
  private readonly pontos: (Ponto & { ax: number; ay: number })[] = [];
  private sobra = 0;
  private relogio = 0;

  constructor(
    private readonly gomos: number,
    /** Distância entre dois pontos. */
    private readonly gomo: number,
    private readonly fase: number,
  ) {}

  /** `ancora` é o nó, em coordenadas da sala; `costas` aponta para trás de quem veste. */
  puxar(ancora: Ponto, costas: 1 | -1, dt: number): void {
    const { pontos, gomos, gomo } = this;
    const longe = pontos.length && Math.hypot(pontos[0].x - ancora.x, pontos[0].y - ancora.y) > 40;
    if (!pontos.length || longe) {
      pontos.length = 0;
      for (let i = 0; i < gomos; i++) {
        const p = { x: ancora.x + costas * i * gomo * 0.4, y: ancora.y + i * gomo * 0.9 };
        pontos.push({ ...p, ax: p.x, ay: p.y });
      }
    }
    this.sobra = Math.min(this.sobra + dt, 0.1);
    const de = { x: pontos[0].x, y: pontos[0].y };
    const vezes = Math.floor(this.sobra / PASSO);
    for (let v = 1; v <= vezes; v++) {
      this.sobra -= PASSO;
      this.relogio += PASSO;
      pontos[0].x = de.x + ((ancora.x - de.x) * v) / vezes;
      pontos[0].y = de.y + ((ancora.y - de.y) * v) / vezes;
      const rapidez = Math.min(1, Math.hypot(ancora.x - de.x, ancora.y - de.y) / (vezes * PASSO) / 150);
      for (let i = 1; i < gomos; i++) {
        const p = pontos[i];
        const vx = (p.x - p.ax) * ARRASTO;
        const vy = (p.y - p.ay) * ARRASTO;
        p.ax = p.x;
        p.ay = p.y;
        // Correndo, o vento passa em ondas pelo pano; parado, só uma brisa.
        const onda = Math.sin(this.relogio * (5 + rapidez * 13) - i * 0.95 + this.fase);
        p.x += vx + costas * (60 + rapidez * 260) * PASSO * PASSO * 4;
        p.y += vy + (GRAVIDADE * (1 - rapidez * 0.75) + onda * (90 + rapidez * 2600)) * PASSO * PASSO;
      }
      for (let volta = 0; volta < 4; volta++) {
        for (let i = 1; i < gomos; i++) {
          const a = pontos[i - 1];
          const b = pontos[i];
          const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
          const falta = (d - gomo) / d;
          const peso = i === 1 ? 1 : 0.5;
          if (i > 1) {
            a.x += (b.x - a.x) * falta * 0.5;
            a.y += (b.y - a.y) * falta * 0.5;
          }
          b.x -= (b.x - a.x) * falta * peso;
          b.y -= (b.y - a.y) * falta * peso;
        }
      }
    }
  }

  /** Os pontos vistos de quem veste: x cresce para a frente. */
  vista(pes: Ponto, lado: 1 | -1): Ponto[] {
    return this.pontos.map(({ x, y }) => ({ x: (x - pes.x) * lado, y: y - pes.y }));
  }
}
