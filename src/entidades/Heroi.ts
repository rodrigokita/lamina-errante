import type Phaser from 'phaser';
import { CHAO_POR_QUADRO, DURACAO_GOLPE, GOLPE, maoDaArma, poseDoGolpe, QUADROS } from '../arte/personagens';
import type { Heroi as DadosHeroi } from '../sistemas/estado';
import { Boneco } from './Boneco';

/** Lâmina baixa, para trás do corpo. */
const GIRO_PARADO = 152;
const GIRO_CORRENDO = 172;

export class Heroi extends Boneco {
  private readonly arma: Phaser.GameObjects.Image;
  private ataque = 0;
  private relogio = 0;

  constructor(cena: Phaser.Scene) {
    super(cena, 'heroi_parado_0');
    this.arma = cena.add.image(0, 0, 'arma_laminaCurvaComum').setOrigin(0.1, 0.5);
  }

  atacar(): void {
    this.ataque = DURACAO_GOLPE;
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
    const giro = this.ataque > 0 ? GOLPE[this.poseGolpe()].giro : dados.andando ? GIRO_CORRENDO : GIRO_PARADO;
    this.segurar(this.arma, maoDaArma(quadro), giro, dados.lado);
  }

  private poseGolpe(): number {
    return poseDoGolpe(DURACAO_GOLPE - this.ataque);
  }

  private quadro(andando: boolean): string {
    const passo = Math.floor(this.andado / CHAO_POR_QUADRO.heroi) % QUADROS.andar;
    if (this.ataque > 0) {
      const golpe = this.poseGolpe();
      return andando ? `heroi_correrAtacar_${golpe}_${passo}` : `heroi_atacar_${golpe}`;
    }
    if (this.ferido) return `heroi_dano_${Math.floor(this.relogio * 12) % QUADROS.dano}`;
    return andando ? `heroi_andar_${passo}` : `heroi_parado_${Math.floor(this.relogio * 3.5) % QUADROS.parado}`;
  }
}
