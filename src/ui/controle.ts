import { vetorDoControle, type Ponto } from '../sistemas/espaco';

/** Em pontos de tela, para ter o mesmo tamanho em qualquer celular. */
export const RAIO_CONTROLE = 50;
const ZONA_MORTA = 6;
/** Até esta distância do centro o toque já pega no controle. Depois de pegar, o dedo pode ir longe. */
const ALCANCE_DO_TOQUE = 150;
/** Do centro até a base da tela: logo acima dos espaços de arma. */
export const ALTURA_DO_CONTROLE = 130;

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

/** Controle virtual fixo: a direção é sempre a do dedo em relação ao mesmo centro. Também lê WASD e setas. */
export class Controle {
  /** Centro, em pontos a partir do canto do jogo. */
  centro: Ponto = { x: 0, y: 0 };
  /** Onde está o dedo. Nulo sem toque. */
  dedo: Ponto | null = null;
  private idDedo: number | null = null;
  private readonly teclas = new Set<string>();

  constructor(private readonly area: HTMLElement) {
    area.addEventListener('pointerdown', (e) => {
      // O primeiro dedo na tela sempre assume, mesmo que o celular não tenha avisado que o anterior saiu.
      if (this.idDedo !== null && !e.isPrimary) return;
      const ponto = this.local(e);
      if (Math.hypot(ponto.x - this.centro.x, ponto.y - this.centro.y) > ALCANCE_DO_TOQUE) return;
      this.idDedo = e.pointerId;
      this.dedo = ponto;
    });
    window.addEventListener('pointermove', (e) => {
      if (e.pointerId === this.idDedo) this.dedo = this.local(e);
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

  /** Direção com tamanho de 0 a 1. */
  direcao(): Ponto {
    if (this.dedo) return vetorDoControle(this.dedo.x - this.centro.x, this.dedo.y - this.centro.y, RAIO_CONTROLE, ZONA_MORTA);
    let x = 0;
    let y = 0;
    for (const tecla of this.teclas) {
      x += TECLAS[tecla].x;
      y += TECLAS[tecla].y;
    }
    const tamanho = Math.hypot(x, y);
    return tamanho > 0 ? { x: x / tamanho, y: y / tamanho } : { x: 0, y: 0 };
  }

  /** Uma janela abriu no meio do arrasto. Quem não tirar o dedo volta a andar assim que ela fechar. */
  pausar(): void {
    this.dedo = null;
  }

  private soltarDedo(): void {
    this.idDedo = null;
    this.dedo = null;
  }

  private local(e: PointerEvent): Ponto {
    const caixa = this.area.getBoundingClientRect();
    return { x: e.clientX - caixa.left, y: e.clientY - caixa.top };
  }
}
