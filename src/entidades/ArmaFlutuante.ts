import type Phaser from 'phaser';
import { ARMAS, type DadosArma, type IdArma } from '../dados/armas';
import type { Ponto } from '../sistemas/espaco';
import { encaixar } from '../tela';
import type { Heroi } from '../sistemas/estado';

/** A espada larga sobe, cai e fica um instante cravada. */
const DURACAO: Record<DadosArma['forma']['jeito'], number> = { arco: 0.28, linha: 0.28, queda: 0.42 };
export const HORA_DA_QUEDA = 0.16;

/** Arma dos espaços 2 em diante: flutua atrás do herói e avança para golpear. */
export class ArmaFlutuante {
  private readonly imagem: Phaser.GameObjects.Image;
  private golpe = 0;
  private direcao = 0;
  private alvo: Ponto = { x: 0, y: 0 };
  private readonly dados: DadosArma;
  private relogio = 0;

  constructor(
    cena: Phaser.Scene,
    arma: IdArma,
    private readonly espaco: number,
  ) {
    this.dados = ARMAS[arma];
    this.imagem = cena.add.image(0, 0, `arma_${arma}`);
  }

  atacar(direcao: number, alvo: Ponto): void {
    this.golpe = DURACAO[this.dados.forma.jeito];
    this.direcao = direcao;
    this.alvo = alvo;
  }

  atualizar(heroi: Heroi, dt: number): void {
    const { zoom } = this.imagem.scene.cameras.main;
    this.relogio += dt;
    this.golpe = Math.max(0, this.golpe - dt);
    this.imagem.setVisible(heroi.caido <= 0).setDepth(heroi.y - 0.5);
    if (this.golpe > 0) {
      const { jeito } = this.dados.forma;
      const passou = DURACAO[jeito] - this.golpe;
      if (jeito === 'queda') {
        this.cair(passou, zoom);
        return;
      }
      const t = passou / DURACAO[jeito];
      const longe = this.dados.alcance * Math.sin(t * Math.PI);
      this.imagem
        .setPosition(
          encaixar(heroi.x + Math.cos(this.direcao) * longe, zoom),
          encaixar(heroi.y - 16 + Math.sin(this.direcao) * longe * 0.67, zoom),
        )
        // A curva varre de um lado ao outro; a reta vai de ponta.
        .setRotation(this.direcao + (jeito === 'arco' ? (t - 0.5) * 2.4 : 0));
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

  /** De ponta para baixo, do alto até o chão. */
  private cair(passou: number, zoom: number): void {
    const t = Math.min(1, passou / HORA_DA_QUEDA);
    this.imagem
      .setPosition(encaixar(this.alvo.x, zoom), encaixar(this.alvo.y - 20 - 46 * (1 - t * t), zoom))
      .setAngle(90)
      .setDepth(this.alvo.y + 1);
  }

  destruir(): void {
    this.imagem.destroy();
  }
}
