import type Phaser from 'phaser';
import { Cauda } from '../arte/cauda';
import { medidasDaArma } from '../arte/espadas';
import { CHAO_POR_DESENHO, DESENHO_DA_LARGADA } from '../arte/passada';
import { duracaoDoGolpe, type Jeito } from '../arte/pegadas';
import { ALTURA_DE_REN, desenharRen, LARGURA_DE_REN, RITMO_PARADO, type Pose, type Veste } from '../arte/personagens';
import { CHAO as CHAO_DE_REN, posturaDeRen, renCaindo, type Momento, type Postura } from '../arte/ren';
import { ARMAS } from '../dados/armas';
import { HEROI } from '../dados/balanceamento';
import type { Heroi as DadosHeroi } from '../sistemas/estado';
import { Boneco, PASSO_PRESO } from './Boneco';
import { Espada } from './Espada';

const TEXTURA = 'ren_vivo';
/** Segundos do desenho em que ele crava o calcanhar e para. */
const FREADA = 0.06;
/** Sem golpear por este tempo, o próximo é de novo o primeiro. */
const PAUSA_DO_REVEZAMENTO = 1.6;
const DURACAO_DA_DOR = 0.1;
const AJOELHAR = 0.42;
const DEITAR = 0.52;
/** O pano e o brilho da armadura mudam de desenho neste ritmo, mesmo com o corpo parado. */
const RITMO_DO_PANO = 20;
/** O nó de cada ponta do cachecol, a partir do pescoço. */
const NOS = [{ x: -3.5, y: 3 }, { x: -3.5, y: 1 }];
/** Meio da figura dentro do desenho. */
const MEIO = 26;

export class Heroi extends Boneco {
  private readonly espada: Espada;
  private readonly tela: Phaser.Textures.CanvasTexture;
  private readonly caudas = [new Cauda(7, 2.6, 2.6), new Cauda(9, 2.9, 0)];
  private jeito: Jeito = 'arco';
  private corpoAgora: Momento['corpo'] = 'parado';
  private freada = 0;
  private folego = 0;
  private relogio = 0;
  private dor = 0;
  /** Ren apanha o tempo todo no meio de um bando: só avermelha, sem clarão. */
  protected override branco = 0;
  private golpe: number | null = null;
  private qual: 0 | 1 = 1;
  /** Segundos desde o último golpe. */
  private calma = 9;
  /** Desenhos da corrida já passados. Recuando, as pernas andam ao contrário. */
  private passo = 0;
  private veste: Veste = { cabeca: null, corpo: null };
  private pintado = '';

  constructor(cena: Phaser.Scene) {
    if (!cena.textures.exists(TEXTURA)) cena.textures.createCanvas(TEXTURA, LARGURA_DE_REN, ALTURA_DE_REN);
    super(cena, TEXTURA);
    this.tela = cena.textures.get(TEXTURA) as Phaser.Textures.CanvasTexture;
    this.espada = new Espada(cena, 'laminaCurvaComum', 0.3);
  }

  override silhueta(): void {
    this.espada.apagar();
    super.silhueta(this.espada.imagem);
  }

  override piscar(): void {
    super.piscar();
    this.dor = DURACAO_DA_DOR;
  }

  /** Devolve qual dos dois golpes saiu. Depois de uma pausa recomeça do primeiro. */
  atacar(): 0 | 1 {
    this.qual = this.calma < PAUSA_DO_REVEZAMENTO && this.qual === 0 ? 1 : 0;
    this.golpe = this.calma = 0;
    return this.qual;
  }

  atualizar(dados: DadosHeroi, dt: number): void {
    // Só a arma do primeiro espaço vai na mão, e é ela que manda na postura.
    const naMao = dados.espacos[0].arma;
    const jeito = naMao ? ARMAS[naMao].forma.jeito : 'arco';
    if (jeito !== this.jeito) this.golpe = null;
    this.jeito = jeito;
    this.veste = dados;
    const { x: deX, y: deY } = this.corpo;
    this.posicionar(dados.x, dados.y, dados.lado, dt);
    const paraOLado = this.corpo.x - deX;
    const chao = Math.hypot(paraOLado, ((this.corpo.y - deY) * HEROI.velocidade) / HEROI.velocidadeVertical);
    // Só recua quem anda mesmo para trás: subindo ou descendo um pouco torto as pernas seguem para a frente.
    const recua = paraOLado * dados.lado < -0.5 * chao;
    this.passo += (Math.max(chao, dt * PASSO_PRESO) / CHAO_POR_DESENHO) * (recua ? -1 : 1);
    this.relogio += dt;
    this.calma += dt;
    this.dor = Math.max(0, this.dor - dt);
    if (this.golpe !== null && (this.golpe += dt) >= duracaoDoGolpe(jeito)) this.golpe = null;

    if (dados.caido > 0) {
      this.cair(dados, HEROI.tempoCaido - dados.caido, dt);
      this.espada.imagem.setVisible(false);
      this.espada.acompanhar(dt);
      return;
    }
    this.mudarDeCorpo(dados.andando, dt);
    const { pose, giro, fio, alonga, nome } = this.postura();
    this.pintar(pose, nome, dados, dt);
    this.espada.imagem.clearTint().setVisible(naMao !== null);
    if (naMao) {
      this.espada.trocar(naMao);
      const mao = { x: pose.maoFrente.x - MEIO, y: pose.maoFrente.y - CHAO_DE_REN };
      this.segurar(this.espada.imagem, mao, giro, dados.lado, medidasDaArma(naMao).pega, fio, alonga);
    }
    this.espada.acompanhar(dt);
  }

  /** Dispara já agachado, no empurrão; para cravando o calcanhar por um desenho. */
  private mudarDeCorpo(andando: boolean, dt: number): void {
    if (andando) {
      if (this.corpoAgora !== 'correndo') this.passo = DESENHO_DA_LARGADA;
      this.corpoAgora = 'correndo';
      return;
    }
    if (this.corpoAgora === 'correndo') {
      this.corpoAgora = 'freando';
      this.freada = FREADA;
      this.folego = 2;
    } else if (this.corpoAgora === 'freando' && (this.freada -= dt) <= 0) this.corpoAgora = 'parado';
    this.folego += dt * RITMO_PARADO;
  }

  private postura(): Postura {
    const { jeito, corpoAgora: corpo, passo, folego, golpe, qual } = this;
    return posturaDeRen({ jeito, corpo, passo, folego, golpe, qual, dor: this.dor > 0 });
  }

  private pintar(pose: Pose, nome: string, { x, y, lado }: DadosHeroi, dt: number): void {
    this.caudas.forEach((cauda, i) => {
      const no = { x: x + (pose.pescoco.x - MEIO + NOS[i].x) * lado, y: y + pose.pescoco.y - CHAO_DE_REN + NOS[i].y };
      cauda.puxar(no, lado > 0 ? -1 : 1, dt);
    });
    this.corpo.setTexture(TEXTURA);
    const { cabeca, corpo } = this.veste;
    const tempo = Math.floor(this.relogio * RITMO_DO_PANO);
    const chave = `${nome} ${tempo} ${lado} ${cabeca} ${corpo}`;
    if (chave === this.pintado) return;
    this.pintado = chave;
    const caudas = this.caudas.map((cauda) => cauda.vista({ x, y }, lado).map((p) => ({ x: p.x + MEIO, y: p.y + CHAO_DE_REN })));
    desenharRen({ ...pose, caudas, onda: tempo * 0.55 }, this.veste).pintarEm(this.tela);
  }

  private cair(dados: DadosHeroi, passou: number, dt: number): void {
    this.golpe = null;
    this.corpoAgora = 'parado';
    if (passou < AJOELHAR) {
      const t = (passou / AJOELHAR) ** 1.3;
      this.pintar(renCaindo(t), `q${Math.floor(t * 4)}`, dados, dt);
    } else this.corpo.setTexture(passou < DEITAR ? 'heroi_cair_3' : 'heroi_cair_4');
  }
}
