import type Phaser from 'phaser';
import { maoDaArma, QUADROS } from '../arte/personagens';
import type { Heroi as DadosHeroi } from '../sistemas/estado';
import { Boneco } from './Boneco';

const DURACAO_ATAQUE = 0.22;

export class Heroi extends Boneco {
  private readonly arma: Phaser.GameObjects.Image;
  private ataque = 0;
  private relogio = 0;

  constructor(cena: Phaser.Scene) {
    super(cena, 'heroi_parado_0');
    this.arma = cena.add.image(0, 0, 'arma_laminaCurvaComum').setOrigin(0.1, 0.5);
  }

  atacar(): void {
    this.ataque = DURACAO_ATAQUE;
  }

  atualizar(dados: DadosHeroi, dt: number): void {
    this.relogio += dt;
    this.ataque = Math.max(0, this.ataque - dt);
    this.posicionar(dados.x, dados.y, dados.lado, dt);

    const quadro = this.quadro(dados.andando);
    this.corpo.setTexture(quadro);

    const caido = dados.caido > 0;
    this.corpo.setAngle(caido ? -90 * dados.lado : 0);
    // Só a arma do primeiro espaço vai na mão.
    const naMao = dados.espacos[0].arma;
    this.arma.setVisible(!caido && naMao !== null);
    if (naMao) this.arma.setTexture(`arma_${naMao}`);
    // Em repouso a lâmina aponta para trás e para baixo; no golpe, varre de cima para baixo.
    const avanco = 1 - this.ataque / DURACAO_ATAQUE;
    const giro = this.ataque > 0 ? -110 + 170 * avanco : 35;
    const mao = maoDaArma(quadro);
    this.arma
      .setPosition(this.corpo.x + mao.x * dados.lado, this.corpo.y + mao.y)
      .setOrigin(dados.lado > 0 ? 0.1 : 0.9, 0.5)
      .setFlipX(dados.lado < 0)
      .setAngle(giro * dados.lado)
      .setDepth(this.corpo.depth + 0.1);
  }

  private quadro(andando: boolean): string {
    if (this.ferido) return `heroi_dano_${Math.floor(this.relogio * 12) % QUADROS.dano}`;
    if (this.ataque > 0) {
      const i = Math.floor((1 - this.ataque / DURACAO_ATAQUE) * QUADROS.atacar);
      return `heroi_atacar_${Math.min(i, QUADROS.atacar - 1)}`;
    }
    return andando
      ? `heroi_andar_${Math.floor(this.relogio * 14) % QUADROS.andar}`
      : `heroi_parado_${Math.floor(this.relogio * 6) % QUADROS.parado}`;
  }
}
