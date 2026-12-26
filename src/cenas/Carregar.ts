import Phaser from 'phaser';
import { SALA_1_1 } from '../dados/regioes';
import { criarCenario, criarIcones, criarPersonagens } from './arteProvisoria';

export class Carregar extends Phaser.Scene {
  constructor() {
    super('Carregar');
  }

  create(): void {
    criarPersonagens(this);
    criarIcones(this);
    criarCenario(this, SALA_1_1);
    this.scene.start('Jogo');
  }
}
