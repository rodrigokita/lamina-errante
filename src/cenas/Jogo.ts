import Phaser from 'phaser';
import { PARADA_CRITICO } from '../dados/balanceamento';
import { REGIAO_1, SALA_1_1 } from '../dados/regioes';
import { Heroi } from '../entidades/Heroi';
import { Inimigo } from '../entidades/Inimigo';
import { limitar } from '../sistemas/espaco';
import { atualizar, criarMundo, type Evento, type Mundo } from '../sistemas/mundo';
import { medirTela, type Tela } from '../tela';
import { Controle } from '../ui/controle';
import type { Interface } from './Interface';

/** Depois de uma travada, o jogo não pula mais que isto de uma vez. */
const PASSO_MAXIMO = 0.05;

export class Jogo extends Phaser.Scene {
  mundo!: Mundo;
  controle!: Controle;
  tela!: Tela;
  private heroi!: Heroi;
  private inimigos!: Inimigo[];
  private brilho!: Phaser.GameObjects.Image;
  private ceu!: Phaser.GameObjects.Image;
  private congelado = 0;

  constructor() {
    super('Jogo');
  }

  create(): void {
    this.mundo = criarMundo(REGIAO_1, SALA_1_1, Math.random);
    this.controle = new Controle(document.getElementById('jogo')!);
    this.criarCenario();
    this.heroi = new Heroi(this, this.mundo.heroi);
    this.inimigos = this.mundo.inimigos.map((dados) => new Inimigo(this, dados));

    this.cameras.main.setOrigin(0, 0).setRoundPixels(true);
    this.medir();
    this.scale.on('resize', () => this.medir());
    this.scene.launch('Interface');
  }

  update(tempo: number, delta: number): void {
    const dt = Math.min(delta / 1000, PASSO_MAXIMO);
    let eventos: Evento[] = [];
    if (this.congelado > 0) {
      this.congelado -= dt;
    } else {
      eventos = atualizar(this.mundo, this.controle.direcao(), dt, Math.random);
    }

    for (const evento of eventos) this.mostrar(evento);
    this.heroi.atualizar(this.mundo.heroi, dt);
    this.mundo.inimigos.forEach((dados, i) => this.inimigos[i].atualizar(dados, dt));
    this.seguirHeroi();
    this.brilho.x = Math.round(Math.sin(tempo / 900) * 4);
    this.brilho.setAlpha(0.35 + Math.sin(tempo / 700) * 0.15);

    const ui = this.scene.get('Interface') as Interface;
    if (ui.pronta) ui.sincronizar(eventos, dt);
  }

  /** Posição do mundo em pixels reais da tela. */
  naTela(x: number, y: number): { x: number; y: number } {
    const { scrollX, scrollY } = this.cameras.main;
    return { x: (x - scrollX) * this.tela.escala, y: (y - scrollY) * this.tela.escala };
  }

  private medir(): void {
    this.tela = medirTela();
    this.cameras.main.setZoom(this.tela.escala);
    this.ceu.setDisplaySize(Math.ceil(this.tela.largura / this.tela.escala) + 2, this.ceu.height);
    this.seguirHeroi();
  }

  private seguirHeroi(): void {
    const { heroi, sala } = this.mundo;
    const largura = this.tela.largura / this.tela.escala;
    const altura = this.tela.altura / this.tela.escala;
    // O herói fica um pouco acima do meio, porque o dedo cobre a parte de baixo.
    const x = limitar(Math.round(heroi.x - largura / 2), 0, Math.max(0, Math.floor(sala.largura - largura)));
    const sobra = Math.floor(sala.altura - altura);
    const y = limitar(Math.round(heroi.y - altura * 0.5), Math.min(0, sobra), Math.max(0, sobra));
    this.cameras.main.setScroll(x, sobra < 0 ? sobra : y);
  }

  private criarCenario(): void {
    const { sala } = this.mundo;
    const horizonte = sala.chaoTopo - 12;
    this.cameras.main.setBackgroundColor('#8f86c9');
    this.ceu = this.add.image(-1, 0, 'fundo_ceu').setOrigin(0).setScrollFactor(0, 1).setDepth(-10);
    this.add.image(0, 0, 'fundo_montanhas').setOrigin(0).setScrollFactor(0.1, 1).setDepth(-9);
    this.add.image(0, 0, 'fundo_arvores').setOrigin(0).setScrollFactor(0.4, 1).setDepth(-8);
    this.add.image(0, horizonte, 'chao').setOrigin(0).setDepth(-7);
    this.brilho = this.add.image(0, sala.chaoBase + 24, 'agua_brilho').setOrigin(0).setDepth(-6);
    const { x, y } = sala.santuario;
    this.add.image(x, y - 14, 'santuario').setOrigin(0.5, 1).setDepth(y - 14);
  }

  private mostrar(evento: Evento): void {
    switch (evento.tipo) {
      case 'ataque':
        this.heroi.atacar();
        this.mostrarArco(evento.x, evento.y, evento.angulo);
        break;
      case 'golpe':
        this.inimigos[evento.inimigo].piscar();
        this.soltarFaiscas(evento.x, evento.y - 18, evento.critico ? 10 : 5);
        if (evento.critico) this.congelado = PARADA_CRITICO;
        break;
      case 'morte':
        this.soltarLuzes(evento.x, evento.y - 18);
        break;
      case 'heroiFerido':
        if (evento.dano > 0) this.heroi.piscar();
        break;
    }
  }

  private mostrarArco(x: number, y: number, direcao: number): void {
    const arco = this.add
      .image(Math.round(x), Math.round(y) - 16, 'arco')
      .setOrigin(0.05, 0.5)
      .setRotation(direcao)
      .setDepth(y + 2)
      .setAlpha(0.95);
    this.tweens.add({ targets: arco, alpha: 0, duration: 180, onComplete: () => arco.destroy() });
  }

  private soltarFaiscas(x: number, y: number, quantas: number): void {
    for (let i = 0; i < quantas; i++) {
      const faisca = this.add.image(x, y, 'faisca').setDepth(900);
      const direcao = Math.random() * Math.PI * 2;
      const longe = 8 + Math.random() * 14;
      this.tweens.add({
        targets: faisca,
        x: x + Math.cos(direcao) * longe,
        y: y + Math.sin(direcao) * longe,
        alpha: 0,
        duration: 220 + Math.random() * 120,
        ease: 'Quad.out',
        onComplete: () => faisca.destroy(),
      });
    }
  }

  /** Rastros de luz que saem do inimigo e perseguem o herói, mesmo andando. */
  private soltarLuzes(x: number, y: number): void {
    for (let i = 0; i < 6; i++) {
      const luz = this.add.image(x, y, 'luz').setDepth(901);
      const curvaX = x + (Math.random() - 0.5) * 60;
      const curvaY = y - 10 - Math.random() * 30;
      const voo = { t: 0 };
      this.tweens.add({
        targets: voo,
        t: 1,
        duration: 380 + i * 45,
        ease: 'Sine.in',
        onUpdate: () => {
          const { t } = voo;
          const fimX = this.mundo.heroi.x;
          const fimY = this.mundo.heroi.y - 18;
          const r = 1 - t;
          luz.setPosition(
            r * r * x + 2 * r * t * curvaX + t * t * fimX,
            r * r * y + 2 * r * t * curvaY + t * t * fimY,
          );
          luz.setScale(1 - t * 0.5);
        },
        onComplete: () => luz.destroy(),
      });
    }
  }
}
