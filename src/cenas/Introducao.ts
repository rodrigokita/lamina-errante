import Phaser from 'phaser';
import { ALTURA_BOSQUE } from '../arte/cenario';
import { SALAS } from '../dados/regioes';
import { FALAS } from '../dados/textos';
import { preferencias } from '../preferencias';
import { tocar } from '../som/som';
import { medirTela } from '../tela';
import { mostrarFalas } from '../ui/Dialogo';
import { botao, telas } from '../ui/dom';
import type { Partida } from './Carregar';

/** O duelo perdido do começo. É roteirizado: não tem como vencer. */
export class Introducao extends Phaser.Scene {
  constructor() {
    super('Introducao');
  }

  create(partida: Partida): void {
    const tela = medirTela();
    const camera = this.cameras.main;
    camera.setOrigin(0, 0).setZoom(tela.escala).setBackgroundColor('#1d1830');
    const largura = tela.largura / tela.escala;
    const altura = tela.altura / tela.escala;
    const chao = Math.round(altura * 0.5);
    const meio = Math.round(largura / 2);

    // O vale de noite: o mesmo cenário, escurecido.
    const noite = 0x5a5490;
    const horizonte = SALAS['1-1'].chaoTopo - 12;
    this.add.circle(meio + 20, 40, 16, 0xf3ead7);
    this.add.image(0, chao - 30 - horizonte, 'fundo_montanhas_1-1').setOrigin(0).setTint(noite);
    this.add.image(0, chao - 30 - horizonte, 'fundo_arvores_1-1').setOrigin(0).setTint(noite);
    this.add.image(0, chao - 30, 'chao_1-1').setOrigin(0).setTint(noite);
    this.add.image(0, chao - 30 - ALTURA_BOSQUE, 'bosque_1-1').setOrigin(0).setTint(noite);

    const ren = this.add.image(meio - 55, chao + 30, 'heroi_parado_0').setOrigin(0.5, 1);
    const rubro = this.add.image(meio + 55, chao + 30, 'rubro_parado_0').setOrigin(0.5, 1).setFlipX(true);
    const lamina = this.add.image(rubro.x - 12, rubro.y - 22, 'arma_rubro').setOrigin(0.9, 0.5).setFlipX(true).setAngle(-35);

    const pular = botao('Pular', () => this.terminar(partida), 'pular');
    telas().append(pular);
    this.events.once('shutdown', () => pular.remove());
    void this.duelar(partida, ren, rubro, lamina);
  }

  private async duelar(
    partida: Partida,
    ren: Phaser.GameObjects.Image,
    rubro: Phaser.GameObjects.Image,
    lamina: Phaser.GameObjects.Image,
  ): Promise<void> {
    await this.esperar(600);
    await mostrarFalas(FALAS.dueloAntes, false);
    if (!this.aqui()) return;

    tocar('investida');
    await this.mover(ren, { x: ren.x + 45 }, 260);
    await this.mover(lamina, { angle: 70 }, 90);
    this.cameras.main.flash(260, 255, 60, 60);
    if (preferencias.tremor) this.cameras.main.shake(180, 0.006);
    tocar('critico');
    await this.mover(rubro, { x: rubro.x - 6 }, 80);
    lamina.setX(lamina.x - 6);
    this.tweens.add({ targets: ren, x: ren.x - 45, angle: -90, duration: 420, ease: 'Quad.out' });
    await this.esperar(900);
    await mostrarFalas(FALAS.dueloDepois);
    this.terminar(partida);
  }

  private terminar(partida: Partida): void {
    if (!this.aqui()) return;
    mostrarFalas.cancelar();
    this.scene.start('Jogo', { ...partida, acabouDeAcordar: true } satisfies Partida);
  }

  /** Falso se o jogador pulou enquanto a cena esperava. */
  private aqui(): boolean {
    return this.scene.isActive();
  }

  private esperar(ms: number): Promise<void> {
    return new Promise((pronto) => this.time.delayedCall(ms, pronto));
  }

  private mover(alvo: Phaser.GameObjects.Image, para: object, duracao: number): Promise<void> {
    return new Promise((pronto) =>
      this.tweens.add({ targets: alvo, ...para, duration: duracao, onComplete: () => pronto() }),
    );
  }
}
