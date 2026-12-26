import type Phaser from 'phaser';
import type { IdArma } from '../dados/armas';
import { encaixar } from '../tela';
import type { Heroi } from '../sistemas/estado';

const DURACAO_GOLPE = 0.28;

/** Arma dos espaços 2 em diante: flutua atrás do herói e avança para golpear. */
export class ArmaFlutuante {
  private readonly imagem: Phaser.GameObjects.Image;
  private golpe = 0;
  private direcao = 0;
  private alcance = 0;
  private relogio = 0;

  constructor(
    cena: Phaser.Scene,
    arma: IdArma,
    private readonly espaco: number,
  ) {
    this.imagem = cena.add.image(0, 0, `arma_${arma}`);
  }

  atacar(direcao: number, alcance: number): void {
    this.golpe = DURACAO_GOLPE;
    this.direcao = direcao;
    this.alcance = alcance;
  }

  atualizar(heroi: Heroi, dt: number): void {
    const { zoom } = this.imagem.scene.cameras.main;
    this.relogio += dt;
    this.golpe = Math.max(0, this.golpe - dt);
    this.imagem.setVisible(heroi.caido <= 0).setDepth(heroi.y - 0.5);
    if (this.golpe > 0) {
      const ida = Math.sin((1 - this.golpe / DURACAO_GOLPE) * Math.PI);
      const longe = this.alcance * ida;
      this.imagem
        .setPosition(
          encaixar(heroi.x + Math.cos(this.direcao) * longe, zoom),
          encaixar(heroi.y - 16 + Math.sin(this.direcao) * longe * 0.67, zoom),
        )
        .setRotation(this.direcao);
      return;
    }
    const balanco = Math.sin(this.relogio * 2.2 + this.espaco) * 3;
    this.imagem
      .setPosition(
        encaixar(heroi.x - heroi.lado * (12 + this.espaco * 6), zoom),
        encaixar(heroi.y - 34 - this.espaco * 4 + balanco, zoom),
      )
      .setAngle(-90);
  }

  destruir(): void {
    this.imagem.destroy();
  }
}
