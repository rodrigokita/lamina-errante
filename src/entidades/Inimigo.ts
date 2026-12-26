import type Phaser from 'phaser';
import { CHAO_POR_QUADRO, GOLPE, maoDaArma, QUADROS } from '../arte/personagens';
import { INIMIGOS, type IdInimigo } from '../dados/inimigos';
import type { Inimigo as DadosInimigo } from '../sistemas/estado';
import { Boneco } from './Boneco';

const DURACAO_SUMIR = 0.25;

/** Elite e chefe ainda usam as formas simples, com menos quadros. */
const detalhado = (especie: IdInimigo) => especie === 'espadachim' || especie === 'armado';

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

    let giro = detalhado(dados.especie) ? 148 : 40;
    if (dados.estado === 'preparar') {
      // Espada erguida e corpo avermelhado: é o aviso para sair de perto.
      const total = dados.golpeChefe?.preparo ?? INIMIGOS[dados.especie].preparo;
      giro = -115 - 30 * (1 - dados.tempo / total);
      this.corpo.setTint(Math.floor(this.relogio * 16) % 2 ? 0xff8a7a : 0xffffff);
    } else if (quadro.endsWith('_atacar_3')) {
      giro = GOLPE[3].giro;
    } else if (dados.estado === 'golpear') {
      giro = detalhado(dados.especie) ? GOLPE[poseAoGolpear(dados)].giro : 55;
    }
    const mao = detalhado(dados.especie)
      ? maoDaArma(quadro)
      : { x: Math.round(this.corpo.width * 0.24), y: -Math.round(INIMIGOS[dados.especie].altura * 0.35) };
    this.arma.setVisible(visivel).setAlpha(opacidade);
    this.segurar(this.arma, mao, giro, dados.lado);
  }

  private quadro(dados: DadosInimigo): string {
    const { especie, estado, golpeChefe } = dados;
    const andando = estado === 'perseguir' || estado === 'voltar';
    if (!detalhado(especie)) {
      return andando
        ? `${especie}_andar_${Math.floor(this.relogio * 7) % 4}`
        : `${especie}_parado_${Math.floor(this.relogio * 2) % 2}`;
    }
    if (estado === 'preparar' && !golpeChefe) return `${especie}_atacar_0`;
    if (estado === 'golpear') return `${especie}_atacar_${poseAoGolpear(dados)}`;
    if (estado === 'descansar' && dados.tempo > INIMIGOS[especie].descanso - 0.14) return `${especie}_atacar_3`;
    if (this.ferido) return `${especie}_dano_0`;
    return andando
      ? `${especie}_andar_${Math.floor(this.andado / CHAO_POR_QUADRO.inimigo) % QUADROS.andar}`
      : `${especie}_parado_${Math.floor(this.relogio * 3) % QUADROS.parado}`;
  }
}
