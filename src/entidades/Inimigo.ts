import type Phaser from 'phaser';
import { maoDaArma, QUADROS } from '../arte/personagens';
import { INIMIGOS, type IdInimigo } from '../dados/inimigos';
import type { Inimigo as DadosInimigo } from '../sistemas/estado';
import { Boneco } from './Boneco';

const DURACAO_SUMIR = 0.25;

/** Elite e chefe ainda usam as formas simples, com menos quadros. */
const detalhado = (especie: IdInimigo) => especie === 'espadachim' || especie === 'armado';

/** Desenha qualquer inimigo: plantas, espadachins e chefes. */
export class Inimigo extends Boneco {
  private readonly arma: Phaser.GameObjects.Image | null = null;
  private relogio = Math.random() * 2;
  private sumindo = 0;

  constructor(cena: Phaser.Scene, dados: DadosInimigo) {
    const luta = INIMIGOS[dados.especie].comportamento !== 'planta';
    super(cena, luta ? `${dados.especie}_parado_0` : dados.especie);
    if (luta) {
      const chefe = INIMIGOS[dados.especie].comportamento === 'chefe';
      this.arma = cena.add.image(0, 0, chefe ? `arma_${dados.especie}` : 'arma_inimigo');
    }
    // Quem já estava morto ao entrar na sala não reaparece para sumir.
    if (dados.estado === 'morto') this.sumindo = DURACAO_SUMIR;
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
    const visivel = !morto || this.sumindo < DURACAO_SUMIR;
    const opacidade = morto ? Math.max(0, 1 - this.sumindo / DURACAO_SUMIR) : 1;
    this.corpo.setVisible(visivel).setAlpha(opacidade);
    this.sombra.setVisible(visivel).setScale(INIMIGOS[dados.especie].altura > 60 ? 2 : 1);
    if (!this.arma) return;

    const quadro = this.quadro(dados);
    this.corpo.setTexture(quadro);

    let giro = 40;
    if (dados.estado === 'preparar') {
      // Espada erguida e corpo avermelhado: é o aviso para sair de perto.
      const total = dados.golpeChefe?.preparo ?? INIMIGOS[dados.especie].preparo;
      giro = -100 - 25 * (1 - dados.tempo / total);
      this.corpo.setTint(Math.floor(this.relogio * 16) % 2 ? 0xff8a7a : 0xffffff);
    } else if (dados.estado === 'golpear') {
      giro = 55;
    }
    const mao = detalhado(dados.especie)
      ? maoDaArma(quadro)
      : { x: Math.round(this.corpo.width * 0.24), y: -Math.round(INIMIGOS[dados.especie].altura * 0.35) };
    this.arma
      .setVisible(visivel)
      .setAlpha(opacidade)
      .setPosition(this.corpo.x + mao.x * dados.lado, this.corpo.y + mao.y)
      .setOrigin(dados.lado > 0 ? 0.1 : 0.9, 0.5)
      .setFlipX(dados.lado < 0)
      .setAngle(giro * dados.lado)
      .setDepth(this.corpo.depth + 0.1);
  }

  private quadro({ especie, estado, golpeChefe, tempo }: DadosInimigo): string {
    const andando = estado === 'perseguir' || estado === 'voltar';
    if (!detalhado(especie)) {
      return andando
        ? `${especie}_andar_${Math.floor(this.relogio * 7) % 4}`
        : `${especie}_parado_${Math.floor(this.relogio * 2) % 2}`;
    }
    if (estado === 'preparar' && !golpeChefe) return `${especie}_atacar_0`;
    if (estado === 'golpear') {
      const t = 1 - tempo / INIMIGOS[especie].duracaoGolpe;
      return `${especie}_atacar_${Math.min(QUADROS.atacar - 1, 1 + Math.floor(t * 4))}`;
    }
    if (this.ferido) return `${especie}_dano_0`;
    return andando
      ? `${especie}_andar_${Math.floor(this.relogio * 10) % QUADROS.andar}`
      : `${especie}_parado_${Math.floor(this.relogio * 5) % QUADROS.parado}`;
  }
}
