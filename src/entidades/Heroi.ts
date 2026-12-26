import type Phaser from 'phaser';
import { medidasDaArma } from '../arte/espadas';
import { duracaoDoGolpe, PEGADA, poseDoGolpe, type Jeito } from '../arte/pegadas';
import { chaoPorQuadro, maoDaArma, QUADROS, QUADROS_RESPIRANDO } from '../arte/personagens';
import { ARMAS } from '../dados/armas';
import { HEROI } from '../dados/balanceamento';
import type { Heroi as DadosHeroi } from '../sistemas/estado';
import { Boneco } from './Boneco';
import { Espada } from './Espada';

/** Quadros por segundo da respiração: um fôlego inteiro leva perto de dois segundos. */
const RITMO_DO_FOLEGO = 4.5;

export class Heroi extends Boneco {
  private readonly espada: Espada;
  private jeito: Jeito = 'arco';
  private ataque = 0;
  private relogio = 0;

  constructor(cena: Phaser.Scene) {
    super(cena, 'heroi_parado_0');
    this.espada = new Espada(cena, 'laminaCurvaComum', 0.3);
  }

  override silhueta(): void {
    this.espada.apagar();
    super.silhueta(this.espada.imagem);
  }

  atacar(): void {
    this.ataque = duracaoDoGolpe(this.jeito);
  }

  atualizar(dados: DadosHeroi, dt: number): void {
    // Só a arma do primeiro espaço vai na mão, e é ela que manda na postura.
    const naMao = dados.espacos[0].arma;
    const jeito = naMao ? ARMAS[naMao].forma.jeito : 'arco';
    if (jeito !== this.jeito) this.ataque = 0;
    this.jeito = jeito;
    this.relogio += dt;
    this.ataque = Math.max(0, this.ataque - dt);
    this.posicionar(dados.x, dados.y, dados.lado, dt);

    const caido = dados.caido > 0;
    const quadro = caido ? this.quadroDaQueda(HEROI.tempoCaido - dados.caido) : this.quadro(dados.andando);
    this.corpo.setTexture(quadro);

    this.espada.imagem.clearTint().setVisible(!caido && naMao !== null);
    if (naMao) {
      this.espada.trocar(naMao);
      this.segurar(this.espada.imagem, maoDaArma(quadro), this.giro(dados.andando), dados.lado, medidasDaArma(naMao).pega);
    }
    this.espada.acompanhar(dt);
  }

  private giro(andando: boolean): number {
    const { parado, correndo, golpe } = PEGADA[this.jeito];
    if (this.ataque > 0) return golpe[this.poseGolpe()].giro;
    if (andando) return correndo.giro + Math.sin(this.relogio * 11) * 3;
    // A lâmina balança junto com o fôlego, um pouco atrasada.
    return parado.giro + Math.sin((this.relogio * RITMO_DO_FOLEGO * Math.PI * 2) / QUADROS_RESPIRANDO - 0.9) * 5;
  }

  private quadroDaQueda(passou: number): string {
    return `heroi_cair_${passou < 0.12 ? 0 : passou < 0.3 ? 1 : passou < 0.6 ? 2 : passou < 0.68 ? 3 : 4}`;
  }

  private poseGolpe(): number {
    return poseDoGolpe(this.jeito, duracaoDoGolpe(this.jeito) - this.ataque);
  }

  private quadro(andando: boolean): string {
    const passo = Math.floor(this.andado / chaoPorQuadro('heroi')) % QUADROS.andar;
    const corpo = `heroi_${this.jeito}`;
    if (this.ataque > 0) {
      const golpe = this.poseGolpe();
      return andando ? `${corpo}_correrAtacar_${golpe}_${passo}` : `${corpo}_atacar_${golpe}`;
    }
    if (this.ferido) return `heroi_dano_${Math.floor(this.relogio * 12) % QUADROS.dano}`;
    return andando ? `${corpo}_andar_${passo}` : `${corpo}_parado_${Math.floor(this.relogio * RITMO_DO_FOLEGO) % QUADROS_RESPIRANDO}`;
  }
}
