import { vetorDoControle, type Ponto } from '../sistemas/espaco';

/** Em pontos de tela, para ter o mesmo tamanho em qualquer celular. */
export const RAIO_CONTROLE = 46;
const ZONA_MORTA = 6;

const TECLAS: Record<string, Ponto> = {
  KeyW: { x: 0, y: -1 },
  ArrowUp: { x: 0, y: -1 },
  KeyS: { x: 0, y: 1 },
  ArrowDown: { x: 0, y: 1 },
  KeyA: { x: -1, y: 0 },
  ArrowLeft: { x: -1, y: 0 },
  KeyD: { x: 1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
};

/** Controle virtual que nasce onde o dedo tocar. Também lê WASD e setas. */
export class Controle {
  /** Centro e dedo, em pontos a partir do canto do jogo. Nulo sem toque. */
  toque: { centro: Ponto; dedo: Ponto } | null = null;
  private idDedo: number | null = null;
  private readonly teclas = new Set<string>();

  constructor(private readonly area: HTMLElement) {
    area.addEventListener('pointerdown', (e) => {
      // O primeiro dedo na tela sempre assume, mesmo que o celular não tenha avisado que o anterior saiu.
      if (this.idDedo !== null && !e.isPrimary) return;
      this.idDedo = e.pointerId;
      const ponto = this.local(e);
      this.toque = { centro: ponto, dedo: ponto };
    });
    window.addEventListener('pointermove', (e) => {
      if (e.pointerId === this.idDedo) this.arrastar(this.local(e));
    });
    const soltar = (e: PointerEvent) => {
      if (e.pointerId === this.idDedo) this.soltarDedo();
    };
    window.addEventListener('pointerup', soltar);
    window.addEventListener('pointercancel', soltar);

    window.addEventListener('keydown', (e) => {
      if (!(e.code in TECLAS)) return;
      e.preventDefault();
      this.teclas.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.teclas.delete(e.code));

    // Ligação, notificação ou troca de app: o celular não avisa que o dedo saiu.
    const largarTudo = () => {
      this.soltarDedo();
      this.teclas.clear();
    };
    window.addEventListener('blur', largarTudo);
    document.addEventListener('visibilitychange', largarTudo);
  }

  /** O jogador está no comando, mesmo que o dedo não se mexa. */
  get emUso(): boolean {
    return this.toque !== null || this.teclas.size > 0;
  }

  /** Direção com tamanho de 0 a 1. */
  direcao(): Ponto {
    if (this.toque) {
      const { centro, dedo } = this.toque;
      return vetorDoControle(dedo.x - centro.x, dedo.y - centro.y, RAIO_CONTROLE, ZONA_MORTA);
    }
    let x = 0;
    let y = 0;
    for (const tecla of this.teclas) {
      x += TECLAS[tecla].x;
      y += TECLAS[tecla].y;
    }
    const tamanho = Math.hypot(x, y);
    return tamanho > 0 ? { x: x / tamanho, y: y / tamanho } : { x: 0, y: 0 };
  }

  /** Se o dedo passa do limite, o centro vai atrás: virar fica sempre rápido. */
  private arrastar(dedo: Ponto): void {
    let centro = this.toque?.centro ?? dedo;
    const dx = dedo.x - centro.x;
    const dy = dedo.y - centro.y;
    const d = Math.hypot(dx, dy);
    if (d > RAIO_CONTROLE) {
      const sobra = (d - RAIO_CONTROLE) / d;
      centro = { x: centro.x + dx * sobra, y: centro.y + dy * sobra };
    }
    this.toque = { centro, dedo };
  }

  /** Uma janela abriu no meio do arrasto. Quem não tirar o dedo volta a andar assim que ela fechar. */
  pausar(): void {
    this.toque = null;
  }

  private soltarDedo(): void {
    this.idDedo = null;
    this.toque = null;
  }

  private local(e: PointerEvent): Ponto {
    const caixa = this.area.getBoundingClientRect();
    return { x: e.clientX - caixa.left, y: e.clientY - caixa.top };
  }
}
