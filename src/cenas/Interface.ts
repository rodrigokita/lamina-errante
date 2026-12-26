import Phaser from 'phaser';
import { ARMAS } from '../dados/armas';
import { INIMIGOS } from '../dados/inimigos';
import { TEXTOS } from '../dados/textos';
import type { Relacao } from '../dados/tipos';
import type { Evento, Heroi } from '../sistemas/mundo';
import { formatar } from '../sistemas/numeros';
import { Barra, criarTexto, escrever } from '../ui/Barra';
import { RAIO_CONTROLE } from '../ui/controle';
import { Flutuantes } from '../ui/Flutuantes';
import { iconeDoPremio, ICONE_TIPO } from '../ui/icones';
import type { Jogo } from './Jogo';

const COR_RELACAO: Record<Relacao, string> = { fraco: '#7dff8a', normal: '#ffffff', resiste: '#ff6b61' };
const DURACAO_BORDA = 0.35;

/** Tudo que fica por cima do mundo, na resolução cheia da tela para os textos ficarem nítidos. */
export class Interface extends Phaser.Scene {
  pronta = false;
  private jogo!: Jogo;
  private barraHeroi!: Barra;
  private barras!: Barra[];
  private flutuantes!: Flutuantes;
  private controle!: Phaser.GameObjects.Graphics;
  private borda!: Phaser.GameObjects.Graphics;
  private painel!: { ler: (heroi: Heroi) => number; texto: Phaser.GameObjects.Text }[];
  private recarga!: Phaser.GameObjects.Rectangle;
  private ajuda!: Phaser.GameObjects.Text;
  private queda!: Phaser.GameObjects.Container;
  private dica!: Phaser.GameObjects.Text;
  private jaAndou = false;
  private ferido = 0;

  constructor() {
    super('Interface');
  }

  create(): void {
    this.jogo = this.scene.get('Jogo') as Jogo;
    this.montar();
    this.pronta = true;
    this.scale.on('resize', () => {
      this.flutuantes.destruir();
      this.children.removeAll(true);
      this.montar();
    });
  }

  /** Chamada pela cena Jogo depois de mover o mundo, para as barras não atrasarem um quadro. */
  sincronizar(eventos: Evento[], dt: number): void {
    for (const evento of eventos) this.reagir(evento);
    const { mundo, tela } = this.jogo;
    const { heroi } = mundo;
    const d = tela.densidade;

    mundo.inimigos.forEach((inimigo, i) => {
      const p = this.jogo.naTela(inimigo.x, inimigo.y - INIMIGOS[inimigo.especie].altura);
      const longe = 60 * d;
      if (inimigo.estado === 'morto' || p.x < -longe || p.x > tela.largura + longe) {
        this.barras[i].esconder();
        return;
      }
      this.barras[i].mostrar(p.x, p.y - 9 * d, inimigo.vida, inimigo.vidaMaxima, {
        icone: iconeDoPremio(inimigo.premio),
        valor: inimigo.premio.valor,
      });
    });

    const caido = heroi.caido > 0;
    const p = this.jogo.naTela(heroi.x, heroi.y - 40);
    if (caido) this.barraHeroi.esconder();
    else this.barraHeroi.mostrar(p.x, p.y - 9 * d, heroi.vida, heroi.atributos.vida);

    for (const linha of this.painel) escrever(linha.texto, formatar(linha.ler(heroi)));
    this.recarga.setScale(1, heroi.arma.recarga / ARMAS[heroi.arma.id].recarga);
    this.queda.setVisible(caido);

    if (heroi.andando && !this.jaAndou) {
      this.jaAndou = true;
      this.tweens.add({ targets: this.ajuda, alpha: 0, delay: 1500, duration: 500 });
    }
    this.ferido = Math.max(0, this.ferido - dt);
    this.borda.setAlpha(this.ferido / DURACAO_BORDA);
    this.flutuantes.atualizar(dt);
    this.desenharControle();
  }

  private reagir(evento: Evento): void {
    const { heroi } = this.jogo.mundo;
    switch (evento.tipo) {
      case 'golpe': {
        const p = this.jogo.naTela(evento.x, evento.y - 30);
        const texto = formatar(evento.dano) + (evento.critico ? ' ★' : '');
        this.flutuantes.soltar(
          p.x, p.y, texto, COR_RELACAO[evento.relacao], ICONE_TIPO[evento.tipoDano], evento.critico ? 22 : 16,
        );
        break;
      }
      case 'morte': {
        const { premio } = evento;
        // Espera os rastros de luz chegarem ao herói.
        this.time.delayedCall(420, () => {
          const p = this.jogo.naTela(heroi.x, heroi.y - 50);
          this.flutuantes.soltar(p.x, p.y, `+${formatar(premio.valor)}`, '#ffe48a', iconeDoPremio(premio), 18);
        });
        break;
      }
      case 'heroiFerido': {
        const p = this.jogo.naTela(heroi.x, heroi.y - 24);
        this.flutuantes.soltar(p.x, p.y, evento.dano > 0 ? `-${formatar(evento.dano)}` : '0', '#ff9a8f', null, 15);
        if (evento.dano > 0) this.ferido = DURACAO_BORDA;
        break;
      }
      case 'heroiCaiu':
        this.dica.setText(evento.dica === 'parado' ? TEXTOS.dicaParado : TEXTOS.dicaFraco);
        break;
    }
  }

  private montar(): void {
    const { mundo, tela } = this.jogo;
    const d = tela.densidade;
    this.barras = mundo.inimigos.map(() => new Barra(this, d, 44, 0xd9484d, true));
    this.barraHeroi = new Barra(this, d, 54, 0x4fbf67, false);
    this.flutuantes = new Flutuantes(this, d);
    this.borda = this.add.graphics().setDepth(30).setAlpha(0);
    this.desenharBorda();
    this.controle = this.add.graphics().setDepth(31);
    this.montarPainel();
    this.montarArma();

    this.ajuda = criarTexto(this, 17 * d)
      .setText(TEXTOS.ajudaInicial)
      .setAlign('center')
      .setOrigin(0.5)
      .setPosition(tela.largura / 2, tela.altura * 0.26)
      .setDepth(32)
      .setAlpha(this.jaAndou ? 0 : 1);

    const veu = this.add.rectangle(0, 0, tela.largura, tela.altura, 0x55525c, 0.72).setOrigin(0);
    const caiu = criarTexto(this, 64 * d, '#d2232a')
      .setText(TEXTOS.caiu)
      .setOrigin(0.5)
      .setPosition(tela.largura / 2, tela.altura * 0.38);
    this.dica = criarTexto(this, 16 * d)
      .setAlign('center')
      .setOrigin(0.5)
      .setPosition(tela.largura / 2, tela.altura * 0.52);
    this.queda = this.add.container(0, 0, [veu, caiu, this.dica]).setDepth(40).setVisible(false);
  }

  private montarPainel(): void {
    const { tela } = this.jogo;
    const d = tela.densidade;
    const x = 10 * d;
    const y = tela.margemTopo + 10 * d;
    this.add.rectangle(x, y, 92 * d, 106 * d, 0x3b2a2a, 0.88).setOrigin(0).setStrokeStyle(2 * d, 0x261a30).setDepth(10);
    criarTexto(this, 14 * d, '#f3ead7').setText(TEXTOS.heroi).setPosition(x + 9 * d, y + 5 * d).setDepth(11);

    const linhas: [string, (heroi: Heroi) => number][] = [
      ['icone_vida', (h) => h.atributos.vida],
      ['icone_regeneracao', (h) => h.atributos.regeneracao],
      ['icone_corte', (h) => h.atributos.dano.corte],
      ['icone_defesa', (h) => h.atributos.defesa.corte],
    ];
    this.painel = linhas.map(([icone, ler], i) => {
      const meio = y + (34 + i * 19) * d;
      this.add.image(x + 16 * d, meio, icone).setScale(Math.max(1, Math.round(d * 1.3))).setDepth(11);
      const texto = criarTexto(this, 13 * d).setOrigin(0, 0.5).setPosition(x + 30 * d, meio).setDepth(11);
      return { ler, texto };
    });
  }

  private montarArma(): void {
    const { mundo, tela } = this.jogo;
    const d = tela.densidade;
    const lado = 50 * d;
    const x = tela.largura / 2;
    const y = tela.altura - tela.margemBase - 12 * d - lado / 2;
    const { arma } = mundo.heroi;
    this.add.rectangle(x, y, lado, lado, 0x8d8a94).setStrokeStyle(3 * d, 0x261a30).setDepth(10);
    this.add.image(x, y, `arma_${arma.id}`).setScale(Math.max(1, Math.round(d * 1.6))).setAngle(-45).setDepth(11);
    this.recarga = this.add
      .rectangle(x, y + lado / 2, lado, lado, 0x261a30, 0.6)
      .setOrigin(0.5, 1)
      .setDepth(12);
    this.add
      .image(x - lado / 2 + 9 * d, y - lado / 2 + 9 * d, ICONE_TIPO[ARMAS[arma.id].tipo])
      .setScale(Math.max(1, Math.round(d)))
      .setDepth(13);
    criarTexto(this, 12 * d).setText(`x${arma.copias}`).setOrigin(1, 1).setPosition(x + lado / 2 - 3 * d, y + lado / 2 - d).setDepth(13);
  }

  private desenharBorda(): void {
    const { largura, altura, densidade } = this.jogo.tela;
    const faixas = 7;
    const grossura = 5 * densidade;
    for (let i = 0; i < faixas; i++) {
      this.borda.lineStyle(grossura, 0xd2232a, 0.55 * (1 - i / faixas));
      const m = (i + 0.5) * grossura;
      this.borda.strokeRect(m, m, largura - 2 * m, altura - 2 * m);
    }
  }

  private desenharControle(): void {
    const { tela, controle } = this.jogo;
    const d = tela.densidade;
    const { toque } = controle;
    const centro = toque?.centro ?? {
      x: tela.largura / 2 / d,
      y: (tela.altura - tela.margemBase) / d - 130,
    };
    const dedo = toque?.dedo ?? centro;
    const forca = toque ? 1 : 0.45;
    this.controle.clear();
    this.controle.fillStyle(0x261a30, 0.28 * forca).fillCircle(centro.x * d, centro.y * d, RAIO_CONTROLE * d);
    this.controle.lineStyle(2 * d, 0xffffff, 0.55 * forca).strokeCircle(centro.x * d, centro.y * d, RAIO_CONTROLE * d);
    this.controle.fillStyle(0xffffff, 0.6 * forca).fillCircle(dedo.x * d, dedo.y * d, 18 * d);
  }
}
