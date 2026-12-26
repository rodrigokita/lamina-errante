import type Phaser from 'phaser';

const DURACAO_PISCAR = 0.09;

/** Partes comuns do desenho do herói e dos inimigos. */
export class Boneco {
  protected readonly corpo: Phaser.GameObjects.Image;
  protected readonly sombra: Phaser.GameObjects.Image;
  private piscando = 0;

  constructor(cena: Phaser.Scene, textura: string) {
    this.sombra = cena.add.image(0, 0, 'sombra').setAlpha(0.3).setDepth(1);
    this.corpo = cena.add.image(0, 0, textura).setOrigin(0.5, 1);
  }

  /** Verdadeiro enquanto pisca por ter levado um golpe. */
  protected get ferido(): boolean {
    return this.piscando > 0;
  }

  destruir(): void {
    this.corpo.destroy();
    this.sombra.destroy();
  }

  piscar(): void {
    this.piscando = DURACAO_PISCAR;
  }

  /** Pés em (x, y), sempre em pixel inteiro. */
  protected posicionar(x: number, y: number, lado: 1 | -1, dt: number): void {
    const px = Math.round(x);
    const py = Math.round(y);
    this.corpo.setPosition(px, py + 1).setFlipX(lado < 0).setDepth(py);
    this.sombra.setPosition(px, py);
    this.piscando = Math.max(0, this.piscando - dt);
    if (this.piscando > 0) this.corpo.setTintFill(0xffffff);
    else this.corpo.clearTint();
  }
}
