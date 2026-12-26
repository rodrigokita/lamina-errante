import type Phaser from 'phaser';
import { encaixar } from '../tela';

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

  /**
   * Põe a lâmina na mão. Ângulo 0 aponta para a frente e 90 para o chão;
   * passando disso ela aponta para trás e vai por trás do corpo.
   */
  protected segurar(arma: Phaser.GameObjects.Image, mao: { x: number; y: number }, giro: number, lado: 1 | -1): void {
    const paraTras = Math.abs(giro) > 90;
    arma
      .setPosition(this.corpo.x + mao.x * lado, this.corpo.y + mao.y)
      .setOrigin(lado > 0 ? 0.13 : 0.87, 0.5)
      .setFlipX(lado < 0)
      // Mantém o fio da lâmina virado para baixo.
      .setFlipY(paraTras && giro > 0)
      .setAngle(giro * lado)
      .setDepth(this.corpo.depth + (paraTras ? -0.1 : 0.1));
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

  /** Pés em (x, y), sempre encaixados no pixel real da tela. */
  protected posicionar(x: number, y: number, lado: 1 | -1, dt: number): void {
    const { zoom } = this.corpo.scene.cameras.main;
    const px = encaixar(x, zoom);
    const py = encaixar(y, zoom);
    this.corpo.setPosition(px, py + 1).setFlipX(lado < 0).setDepth(py);
    this.sombra.setPosition(px, py);
    this.piscando = Math.max(0, this.piscando - dt);
    if (this.piscando > 0) this.corpo.setTintFill(0xffffff);
    else this.corpo.clearTint();
  }
}
