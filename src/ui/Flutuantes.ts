import type Phaser from 'phaser';
import { criarTexto } from './Barra';

interface Numero {
  icone: Phaser.GameObjects.Image;
  texto: Phaser.GameObjects.Text;
  x: number;
  y: number;
  idade: number;
  duracao: number;
  /** Quem levou os golpes: os números dele formam uma coluna só. */
  pilha: string | null;
  /** Linhas acima da base, e quanto disso já subiu. */
  degrau: number;
  subiu: number;
}

const LIMITE = 40;
const LINHAS_DA_PILHA = 4;

/** Números que sobem e somem. As peças são reaproveitadas para não travar. */
export class Flutuantes {
  private readonly ativos: Numero[] = [];
  private readonly livres: Numero[] = [];

  constructor(
    private readonly cena: Phaser.Scene,
    private readonly densidade: number,
  ) {}

  soltar(x: number, y: number, conteudo: string, cor: string, icone: string | null, tamanho = 16, pilha: string | null = null): void {
    if (this.ativos.length >= LIMITE) this.guardar(0);
    if (pilha !== null) this.empurrar(pilha, x, y);
    const n = this.livres.pop() ?? this.novo();
    const d = this.densidade;
    n.x = pilha === null ? x + (Math.random() - 0.5) * 18 * d : x;
    n.y = y;
    n.idade = 0;
    n.duracao = pilha === null ? 0.9 : 0.75;
    n.pilha = pilha;
    n.degrau = n.subiu = 0;
    n.texto.setFontSize(Math.round(tamanho * d)).setColor(cor).setText(conteudo).setVisible(true);
    n.icone.setVisible(icone !== null);
    if (icone) n.icone.setTexture(icone).setScale(Math.max(1, Math.round(d * 1.2)));
    this.ativos.push(n);
  }

  atualizar(dt: number): void {
    for (let i = this.ativos.length - 1; i >= 0; i--) {
      const n = this.ativos[i];
      n.idade += dt;
      const t = n.idade / n.duracao;
      if (t >= 1) {
        this.guardar(i);
        continue;
      }
      n.subiu += (n.degrau - n.subiu) * Math.min(1, dt * 18);
      const y = n.y - (n.pilha === null ? (1 - (1 - t) ** 2) * 38 : n.subiu * 19) * this.densidade;
      const opacidade = t < 0.6 ? 1 : (1 - t) / 0.4;
      n.texto.setPosition(n.x, y).setAlpha(opacidade);
      n.icone.setPosition(n.x - 8 * this.densidade, y).setAlpha(opacidade);
    }
  }

  destruir(): void {
    for (const n of [...this.ativos, ...this.livres]) {
      n.texto.destroy();
      n.icone.destroy();
    }
  }

  /** O número novo entra embaixo e os outros do mesmo inimigo sobem uma linha. */
  private empurrar(pilha: string, x: number, y: number): void {
    for (let i = this.ativos.length - 1; i >= 0; i--) {
      const n = this.ativos[i];
      if (n.pilha !== pilha) continue;
      n.degrau++;
      Object.assign(n, { x, y });
      if (n.degrau >= LINHAS_DA_PILHA) this.guardar(i);
    }
  }

  private guardar(indice: number): void {
    const [n] = this.ativos.splice(indice, 1);
    n.texto.setVisible(false);
    n.icone.setVisible(false);
    this.livres.push(n);
  }

  private novo(): Numero {
    return {
      icone: this.cena.add.image(0, 0, 'icone_corte').setDepth(20),
      texto: criarTexto(this.cena, 16 * this.densidade).setOrigin(0, 0.5).setDepth(20),
      x: 0,
      y: 0,
      idade: 0,
      duracao: 1,
      pilha: null,
      degrau: 0,
      subiu: 0,
    };
  }
}
