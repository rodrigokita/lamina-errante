import type Phaser from 'phaser';
import { distancia, type Ponto } from '../sistemas/espaco';
import { encaixar } from '../tela';

const DURACAO_PISCAR = 0.05;
/** Pixels por segundo que as pernas andam quando o corpo não sai do lugar. */
const PASSO_PRESO = 30;
const COR_TINTA = 0x17121f;
export const CAMADA_SILHUETA = 2000;

/** Partes comuns do desenho do herói e dos inimigos. */
export class Boneco {
  protected readonly corpo: Phaser.GameObjects.Image;
  protected readonly sombra: Phaser.GameObjects.Image;
  private piscando = 0;
  private antes: Ponto | null = null;
  /** Chão percorrido: é ele que move as pernas, para o pé não escorregar. */
  protected andado = 0;

  constructor(cena: Phaser.Scene, textura: string) {
    this.sombra = cena.add.image(0, 0, 'sombra').setAlpha(0.3).setDepth(1);
    this.corpo = cena.add.image(0, 0, textura).setOrigin(0.5, 1);
  }

  /**
   * Põe a lâmina na mão. Ângulo 0 aponta para a frente e 90 para o chão;
   * passando disso ela aponta para trás e vai por trás do corpo.
   */
  protected segurar(
    arma: Phaser.GameObjects.Image,
    mao: { x: number; y: number },
    giro: number,
    lado: 1 | -1,
    /** Parte da arma em que a mão pega: 0 é a ponta do cabo. */
    pega = 0.13,
    /** Lado do fio, para quem vira a lâmina aos poucos. Sem isto ele fica sempre para baixo. */
    fio = Math.abs(giro) > 90 && giro > 0 ? -1 : 1,
    alonga = 1,
  ): void {
    const paraTras = Math.cos((giro * Math.PI) / 180) < 0;
    arma
      .setPosition(this.corpo.x + mao.x * lado, this.corpo.y + mao.y * this.corpo.scaleY)
      .setOrigin(lado > 0 ? pega : 1 - pega, 0.5)
      .setFlipX(lado < 0)
      .setScale(alonga, fio)
      .setAngle(giro * lado)
      .setDepth(this.corpo.depth + (paraTras ? -0.1 : 0.1));
  }

  /** O corpo inteiro cresce e baixa um pouco, com os pés no lugar. `quanto` vai de 0 a 1. */
  protected respirar(fase: number, quanto: number): void {
    const ar = (1 + Math.sin(fase)) / 2;
    this.corpo.setScale(1 - ar * quanto * 0.012, 1 + ar * quanto * 0.036);
  }

  /** Verdadeiro enquanto pisca por ter levado um golpe. */
  protected get ferido(): boolean {
    return this.piscando > 0;
  }

  /** Tinta preta por cima do papel, na cena de vitória. Vale por um quadro. */
  silhueta(...outras: Phaser.GameObjects.Image[]): void {
    for (const peca of [this.corpo, ...outras]) {
      peca.setTintFill(COR_TINTA).setDepth(peca.depth + CAMADA_SILHUETA);
    }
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
    // Preso na borda da sala, ele ainda mexe as pernas devagar.
    if (this.antes) this.andado += Math.max(distancia(this.antes, { x, y }), dt * PASSO_PRESO);
    this.antes = { x, y };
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
