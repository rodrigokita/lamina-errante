import type Phaser from 'phaser';
import type { IdPessoa } from '../dados/regioes';
import type { Ponto } from '../sistemas/espaco';
import { Boneco } from './Boneco';

/** Alguém para conversar: respira, olha para o herói e mostra "!" quando tem novidade. */
export class Pessoa extends Boneco {
  private readonly aviso: Phaser.GameObjects.Image;
  private relogio = 0;

  constructor(cena: Phaser.Scene, readonly quem: IdPessoa, private readonly lugar: Ponto) {
    super(cena, `${quem}_parado_0`);
    this.aviso = cena.add.image(lugar.x, lugar.y, 'exclama').setDepth(899);
  }

  override destruir(): void {
    super.destruir();
    this.aviso.destroy();
  }

  atualizar(heroi: Ponto, novidade: boolean, dt: number): void {
    this.relogio += dt;
    this.posicionar(this.lugar.x, this.lugar.y, heroi.x < this.lugar.x ? -1 : 1, dt);
    this.corpo.setTexture(`${this.quem}_parado_${Math.floor(this.relogio * 3) % 4}`);
    this.respirar(this.relogio * 3, 1);
    this.aviso.setVisible(novidade).setY(this.lugar.y - 54 + Math.sin(this.relogio * 4) * 2);
  }
}
