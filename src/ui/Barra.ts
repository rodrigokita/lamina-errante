import type Phaser from 'phaser';
import type { Relacao, TipoDano } from '../dados/tipos';
import { formatar } from '../sistemas/numeros';
import { ICONE_TIPO } from './icones';

export const COR_RELACAO: Record<Relacao, string> = { fraco: '#7dff8a', normal: '#ffffff', resisteLeve: '#ff9a6b', resiste: '#ff6b61' };

/** Diâmetro do selo ao lado da vida, em pontos. */
const SELO = 26;

/** Selo do tipo: redondo e verde para fraco, quadrado e vermelho para resistente. */
export function seloDaRelacao(cena: Phaser.Scene, tipo: TipoDano, relacao: Relacao, diametro: number): Phaser.GameObjects.Container {
  const raio = diametro / 2;
  const fraco = relacao === 'fraco';
  const fundo = cena.add.graphics();
  const camada = (cor: number, r: number) => {
    fundo.fillStyle(cor);
    if (fraco) fundo.fillCircle(0, 0, r);
    else fundo.fillRoundedRect(-r * 0.92, -r * 0.92, r * 1.84, r * 1.84, r * 0.3);
  };
  camada(0x261a30, raio);
  camada(0xffffff, raio * 0.88);
  camada(fraco ? 0x1c8f45 : 0xc92a35, raio * 0.76);
  const icone = cena.add.image(0, 0, ICONE_TIPO[tipo]);
  icone.setScale(Math.max(1, Math.round((diametro * 0.56) / icone.width)));
  return cena.add.container(0, 0, [fundo, icone]);
}

const FONTE = 'system-ui, -apple-system, sans-serif';

export function criarTexto(cena: Phaser.Scene, tamanho: number, cor = '#ffffff'): Phaser.GameObjects.Text {
  return cena.add.text(0, 0, '', {
    fontFamily: FONTE,
    fontStyle: 'bold',
    fontSize: `${Math.round(tamanho)}px`,
    color: cor,
    stroke: '#261a30',
    strokeThickness: Math.max(2, Math.round(tamanho * 0.28)),
  });
}

/** Barra de vida com número. No inimigo, mostra em cima o prêmio que ele dá. */
const MOLDURA = 0x261a30;

export class Barra {
  private readonly fundo: Phaser.GameObjects.Rectangle;
  private readonly cheio: Phaser.GameObjects.Rectangle;
  private readonly numero: Phaser.GameObjects.Text;
  private readonly icone: Phaser.GameObjects.Image | null;
  private readonly valor: Phaser.GameObjects.Text | null;
  private readonly relacoes: Phaser.GameObjects.Container[];
  private readonly partes: (Phaser.GameObjects.Components.Visible & Phaser.GameObjects.GameObject)[];

  constructor(
    cena: Phaser.Scene,
    private readonly densidade: number,
    private readonly larguraPontos: number,
    cor: number,
    comPremio: boolean,
    relacoes: [TipoDano, Relacao][] = [],
  ) {
    const d = densidade;
    this.fundo = cena.add.rectangle(0, 0, (larguraPontos + 3) * d, 10 * d, MOLDURA);
    this.cheio = cena.add.rectangle(0, 0, larguraPontos * d, 7 * d, cor).setOrigin(0, 0.5);
    this.numero = criarTexto(cena, 10 * d).setOrigin(0.5);
    this.icone = comPremio ? cena.add.image(0, 0, 'icone_vida').setScale(Math.max(1, Math.round(d * 1.3))) : null;
    this.valor = comPremio ? criarTexto(cena, 13 * d).setOrigin(0, 0.5) : null;
    this.partes = [this.fundo, this.cheio, this.numero];
    if (this.icone && this.valor) this.partes.push(this.icone, this.valor);
    this.relacoes = relacoes.map(([tipo, relacao]) => seloDaRelacao(cena, tipo, relacao, SELO * d));
    this.partes.push(...this.relacoes);
  }

  mostrar(x: number, y: number, vida: number, maxima: number, premio?: { icone: string; valor: string }, moldura = MOLDURA): void {
    const d = this.densidade;
    this.fundo.setFillStyle(moldura);
    for (const parte of this.partes) parte.setVisible(true);
    this.fundo.setPosition(x, y);
    this.cheio.setPosition(x - (this.larguraPontos * d) / 2, y).setScale(Math.max(0, vida / maxima), 1);
    // Arredonda para cima: quem está vivo nunca aparece com 0.
    escrever(this.numero, formatar(Math.ceil(vida))).setPosition(x, y);
    this.relacoes.forEach((icone, i) => icone.setPosition(x + (this.larguraPontos / 2 + 3 + SELO / 2 + i * (SELO + 1)) * d, y));
    if (premio && this.icone && this.valor) {
      escrever(this.valor, premio.valor);
      const larguraIcone = 13 * d;
      const inicio = x - (larguraIcone + this.valor.width) / 2;
      this.icone.setTexture(premio.icone);
      // As espadas grandes encolhem para não cobrir o vizinho.
      this.icone.setScale(Math.max(1, Math.round(Math.min(d * 1.3, (50 * d) / this.icone.width)))).setPosition(inicio + larguraIcone / 2, y - 14 * d);
      this.valor.setPosition(inicio + larguraIcone, y - 14 * d);
    }
  }

  esconder(): void {
    for (const parte of this.partes) parte.setVisible(false);
  }

  destruir(): void {
    for (const parte of this.partes) parte.destroy();
  }
}

/** Redesenhar texto é caro: só faz quando o conteúdo muda. */
export function escrever(texto: Phaser.GameObjects.Text, conteudo: string): Phaser.GameObjects.Text {
  return texto.text === conteudo ? texto : texto.setText(conteudo);
}
