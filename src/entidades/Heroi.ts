import type Phaser from 'phaser';
import { medidasDaArma } from '../arte/espadas';
import { PEGADA, type Jeito } from '../arte/pegadas';
import { ALTURA_DE_REN, chaoPorQuadro, desenharRen, LARGURA_DE_REN, QUADROS, type Pose } from '../arte/personagens';
import { posturaDeRen, renCaindo, type Postura } from '../arte/ren';
import { ARMAS } from '../dados/armas';
import { HEROI } from '../dados/balanceamento';
import type { Ponto } from '../sistemas/espaco';
import type { Heroi as DadosHeroi } from '../sistemas/estado';
import { Boneco } from './Boneco';
import { Espada } from './Espada';

const TEXTURA = 'ren_vivo';
/** Segundos para sair do parado e chegar na corrida. */
const ARRANQUE = 0.11;
const DURACAO_DA_DOR = 0.2;
const AJOELHAR = 0.55;
const DEITAR = 0.66;

/** Ren é desenhado de novo a cada quadro da tela: o movimento é tão liso quanto o aparelho deixar. */
export class Heroi extends Boneco {
  private readonly espada: Espada;
  private readonly bainha: Phaser.GameObjects.Image;
  private readonly tela: Phaser.Textures.CanvasTexture;
  private jeito: Jeito = 'arco';
  private corrida = 0;
  private folego = 0;
  private onda = 0;
  private dor = 0;
  private golpe: { passou: number; de: Postura } | null = null;
  private ultima: Postura;

  constructor(cena: Phaser.Scene) {
    if (!cena.textures.exists(TEXTURA)) cena.textures.createCanvas(TEXTURA, LARGURA_DE_REN, ALTURA_DE_REN);
    super(cena, TEXTURA);
    this.tela = cena.textures.get(TEXTURA) as Phaser.Textures.CanvasTexture;
    this.espada = new Espada(cena, 'laminaCurvaComum', 0.3);
    this.bainha = cena.add.image(0, 0, 'bainha_laminaCurvaComum').setVisible(false);
    this.ultima = this.postura();
  }

  override silhueta(): void {
    this.espada.apagar();
    super.silhueta(this.espada.imagem, this.bainha);
  }

  override piscar(): void {
    super.piscar();
    this.dor = 1;
  }

  atacar(): void {
    this.golpe = { passou: 0, de: this.ultima };
  }

  atualizar(dados: DadosHeroi, dt: number): void {
    // Só a arma do primeiro espaço vai na mão, e é ela que manda na postura.
    const naMao = dados.espacos[0].arma;
    const jeito = naMao ? ARMAS[naMao].forma.jeito : 'arco';
    if (jeito !== this.jeito) this.golpe = null;
    this.jeito = jeito;
    this.posicionar(dados.x, dados.y, dados.lado, dt);

    const rumo = dados.andando ? 1 : -1;
    this.corrida = Math.min(1, Math.max(0, this.corrida + (rumo * dt) / ARRANQUE));
    this.folego += dt * 3.4;
    this.onda += dt * (4 + this.corrida * 8);
    this.dor = Math.max(0, this.dor - dt / DURACAO_DA_DOR);
    if (this.golpe && (this.golpe.passou += dt) >= PEGADA[jeito].duracao) this.golpe = null;

    if (dados.caido > 0) {
      this.cair(HEROI.tempoCaido - dados.caido);
      this.espada.imagem.setVisible(false);
      this.bainha.setVisible(false);
      this.espada.acompanhar(dt);
      return;
    }
    this.ultima = this.postura();
    const { pose, giro, fio, alonga, cintura, giroGuardada } = this.ultima;
    this.pintar(pose);
    this.respirar(this.folego, 1 - this.corrida);
    this.espada.imagem.clearTint().setVisible(naMao !== null);
    if (naMao) {
      this.espada.trocar(naMao);
      const doPe = ({ x, y }: Ponto) => ({ x: x - LARGURA_DE_REN / 2, y: y - (ALTURA_DE_REN - 2) });
      const { pega } = medidasDaArma(naMao);
      this.segurar(this.espada.imagem, doPe(pose.maoFrente), giro, dados.lado, pega, fio, alonga);
      if (jeito === 'arco') {
        this.bainha.setTexture(`bainha_${naMao}`).clearTint();
        this.segurar(this.bainha, doPe(cintura), giroGuardada, dados.lado, pega, -1);
        this.bainha.setDepth(this.bainha.depth + 0.05);
      }
    }
    this.bainha.setVisible(naMao !== null && jeito === 'arco');
    this.espada.acompanhar(dt, jeito === 'arco' && !this.golpe);
  }

  private postura(): Postura {
    const { jeito, corrida, folego, onda, golpe } = this;
    const passo = this.andado / (chaoPorQuadro('heroi') * (QUADROS.andar / 6));
    return posturaDeRen({ jeito, corrida, passo, folego, onda, golpe, dor: this.dor ** 2 });
  }

  private pintar(pose: Pose): void {
    desenharRen(pose).pintarEm(this.tela);
    this.corpo.setTexture(TEXTURA);
  }

  private cair(passou: number): void {
    this.golpe = null;
    this.respirar(0, 0);
    if (passou < AJOELHAR) this.pintar(renCaindo((passou / AJOELHAR) ** 1.5, this.onda));
    else this.corpo.setTexture(passou < DEITAR ? 'heroi_cair_3' : 'heroi_cair_4');
  }
}
