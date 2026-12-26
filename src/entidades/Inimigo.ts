import type Phaser from 'phaser';
import { INIMIGOS } from '../dados/inimigos';
import type { Inimigo as DadosInimigo } from '../sistemas/mundo';
import { Boneco } from './Boneco';

const DURACAO_SUMIR = 0.25;

export class Inimigo extends Boneco {
  private readonly arma: Phaser.GameObjects.Image | null;
  private relogio = Math.random() * 2;
  private sumindo = 0;

  constructor(cena: Phaser.Scene, dados: DadosInimigo) {
    const armado = INIMIGOS[dados.especie].comportamento === 'espadachim';
    super(cena, armado ? 'espadachim_parado_0' : dados.especie);
    this.arma = armado ? cena.add.image(0, 0, 'arma_inimigo') : null;
  }

  atualizar(dados: DadosInimigo, dt: number): void {
    this.relogio += dt;
    this.posicionar(dados.x, dados.y, dados.lado, dt);

    const morto = dados.estado === 'morto';
    this.sumindo = morto ? this.sumindo + dt : 0;
    const visivel = !morto || this.sumindo < DURACAO_SUMIR;
    const opacidade = morto ? Math.max(0, 1 - this.sumindo / DURACAO_SUMIR) : 1;
    this.corpo.setVisible(visivel).setAlpha(opacidade);
    this.sombra.setVisible(visivel);
    if (!this.arma) return;

    const andando = dados.estado === 'perseguir' || dados.estado === 'voltar';
    this.corpo.setTexture(
      andando
        ? `espadachim_andar_${Math.floor(this.relogio * 7) % 4}`
        : `espadachim_parado_${Math.floor(this.relogio * 2) % 2}`,
    );

    const preparo = INIMIGOS[dados.especie].preparo;
    let giro = 40;
    if (dados.estado === 'preparar') {
      // Espada erguida e corpo avermelhado: é o aviso para sair de perto.
      giro = -100 - 25 * (1 - dados.tempo / preparo);
      this.corpo.setTint(Math.floor(this.relogio * 16) % 2 ? 0xff8a7a : 0xffffff);
    } else if (dados.estado === 'golpear') {
      giro = 55;
    }
    this.arma
      .setVisible(visivel)
      .setAlpha(opacidade)
      .setPosition(this.corpo.x + 8 * dados.lado, this.corpo.y - 13)
      .setOrigin(dados.lado > 0 ? 0.1 : 0.9, 0.5)
      .setFlipX(dados.lado < 0)
      .setAngle(giro * dados.lado)
      .setDepth(this.corpo.depth + 0.1);
  }
}
