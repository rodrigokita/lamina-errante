import type Phaser from 'phaser';
import { chaoPorQuadro, GOLPE, maoDaArma, QUADROS } from '../arte/personagens';
import { INIMIGOS } from '../dados/inimigos';
import type { Inimigo as DadosInimigo } from '../sistemas/estado';
import { Boneco } from './Boneco';

/** Cai de joelhos, deita e some. A planta só some. */
const DURACAO_SUMIR = 0.8;
const DURACAO_SUMIR_PLANTA = 0.25;
const DURACAO_SUMIR_CHEFE = 3.2;
const ESPACO_ENTRE_VULTOS = 0.05;

/** O aviso já foi a preparação: aqui a lâmina só desce. */
function poseAoGolpear({ especie, tempo }: DadosInimigo): number {
  const passou = 1 - tempo / INIMIGOS[especie].duracaoGolpe;
  return passou < 0.25 ? 1 : passou < 0.55 ? 2 : 3;
}

/** Desenha qualquer inimigo: plantas, espadachins e chefes. */
export class Inimigo extends Boneco {
  private readonly arma: Phaser.GameObjects.Image | null = null;
  private relogio = Math.random() * 2;
  private sumindo = 0;
  private readonly duracaoSumir: number;
  private proximoVulto = 0;

  constructor(cena: Phaser.Scene, dados: DadosInimigo) {
    const luta = INIMIGOS[dados.especie].comportamento !== 'planta';
    super(cena, luta ? `${dados.especie}_parado_0` : dados.especie);
    if (luta) {
      const chefe = INIMIGOS[dados.especie].comportamento === 'chefe';
      this.arma = cena.add.image(0, 0, chefe || dados.especie === 'elite' ? `arma_${dados.especie}` : 'arma_inimigo');
      this.duracaoSumir = chefe ? DURACAO_SUMIR_CHEFE : DURACAO_SUMIR;
    } else {
      this.duracaoSumir = DURACAO_SUMIR_PLANTA;
    }
    // Quem já estava morto ao entrar na sala não reaparece para sumir.
    if (dados.estado === 'morto') this.sumindo = this.duracaoSumir;
  }

  override silhueta(): void {
    if (this.arma) super.silhueta(this.arma);
  }

  destruir(): void {
    super.destruir();
    this.arma?.destroy();
  }

  atualizar(dados: DadosInimigo, dt: number): void {
    this.relogio += dt;
    this.posicionar(dados.x, dados.y, dados.lado, dt);

    const morto = dados.estado === 'morto';
    this.sumindo = morto ? this.sumindo + dt : 0;
    const visivel = !morto || this.sumindo < this.duracaoSumir;
    const opacidade = morto ? Math.min(1, Math.max(0, (this.duracaoSumir - this.sumindo) / DURACAO_SUMIR_PLANTA)) : 1;
    this.corpo.setVisible(visivel).setAlpha(opacidade);
    this.sombra.setVisible(visivel).setScale(INIMIGOS[dados.especie].altura > 60 ? 2 : dados.especie === 'elite' ? 1.25 : 1);
    if (!this.arma) return;

    const quadro = this.quadro(dados);
    this.corpo.setTexture(quadro);

    let giro = 148;
    let { lado } = dados;
    if (dados.estado === 'preparar') {
      // Espada erguida e corpo avermelhado: é o aviso para sair de perto.
      const total = dados.golpeChefe?.preparo ?? INIMIGOS[dados.especie].preparo;
      giro = -115 - 30 * (1 - dados.tempo / total);
      this.corpo.setTint(Math.floor(this.relogio * 16) % 2 ? 0xff8a7a : 0xffffff);
    } else if (quadro.endsWith('_atacar_3')) {
      giro = GOLPE[3].giro;
    } else if (dados.estado === 'golpear') {
      giro = GOLPE[poseAoGolpear(dados)].giro;
      if (dados.golpeChefe?.jeito === 'giro') {
        // Rodopia: vira de lado a cada instante, com a lâmina na horizontal.
        giro = 4;
        if (Math.floor(dados.tempo / 0.05) % 2) lado = lado > 0 ? -1 : 1;
        this.corpo.setFlipX(lado < 0);
      } else if (dados.golpeChefe) {
        giro = 0;
        this.deixarVulto(dt);
      }
    }
    this.arma.clearTint().setVisible(visivel && !morto).setAlpha(opacidade);
    this.segurar(this.arma, maoDaArma(quadro), giro, lado);
  }

  /** Sombra lilás que fica para trás na investida. */
  private deixarVulto(dt: number): void {
    this.proximoVulto -= dt;
    if (this.proximoVulto > 0) return;
    this.proximoVulto = ESPACO_ENTRE_VULTOS;
    const { scene, x, y, texture, flipX, depth } = this.corpo;
    const vulto = scene.add.image(x, y, texture.key).setOrigin(0.5, 1).setFlipX(flipX).setDepth(depth - 1);
    vulto.setTintFill(0xb88df2).setAlpha(0.55);
    scene.tweens.add({ targets: vulto, alpha: 0, duration: 260, onComplete: () => vulto.destroy() });
  }

  private quadro(dados: DadosInimigo): string {
    const { especie, estado, golpeChefe } = dados;
    const andando = estado === 'perseguir' || estado === 'voltar';
    if (estado === 'morto') {
      const t = this.sumindo;
      return `${especie}_cair_${t < 0.1 ? 0 : t < 0.22 ? 1 : t < 0.4 ? 2 : t < 0.47 ? 3 : 4}`;
    }
    if (estado === 'preparar') return `${especie}_atacar_0`;
    if (estado === 'golpear' && golpeChefe) return `${especie}_atacar_2`;
    if (estado === 'golpear') return `${especie}_atacar_${poseAoGolpear(dados)}`;
    if (estado === 'descansar' && dados.tempo > INIMIGOS[especie].descanso - 0.14) return `${especie}_atacar_3`;
    if (this.ferido) return `${especie}_dano_0`;
    return andando
      ? `${especie}_andar_${Math.floor(this.andado / chaoPorQuadro(especie)) % QUADROS.andar}`
      : `${especie}_parado_${Math.floor(this.relogio * 3) % QUADROS.parado}`;
  }
}
