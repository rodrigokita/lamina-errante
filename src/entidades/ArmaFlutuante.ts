import type Phaser from 'phaser';
import { chegando, curva, entre, pertoDe } from '../arte/curva';
import { medidasDaArma, VISUAL } from '../arte/espadas';
import { ARMAS, BATIDA, type DadosArma, type IdArma } from '../dados/armas';
import type { Ponto } from '../sistemas/espaco';
import type { Heroi } from '../sistemas/estado';
import { encaixar } from '../tela';
import { Espada } from './Espada';

type Jeito = DadosArma['forma']['jeito'];

/** Do instante em que a espada se ergue até ela voltar para a fileira. A batida, no meio, vem das regras. */
const DURACAO: Record<Jeito, number> = { arco: 0.29, linha: 0.3, queda: 0.45 };
/** Quanto a lâmina fica no inimigo depois de bater. */
const SEGURA: Record<Jeito, number> = { arco: 0.05, linha: 0.05, queda: 0.08 };
/** Segundos para ir das costas para cima da cabeça, girando, e para voltar. */
const TROCA = { abre: 0.14, fecha: 0.09 };
/** Folga entre uma espada e a outra. */
const VAO = 2;
/** Nas costas: cabo para cima e ponta para baixo, quase em pé. Cada uma inclina um pouco mais que a da frente. */
const COSTAS = { x: -13, ponta: -9, giro: 101, inclina: 4 };
/** Segundos de um sobe e desce, e quantos pixels ele anda para cada lado. */
const BALANCO = { ciclo: 1.2, altura: 1.4 };
/** Inclinação na fileira da luta. */
const DEITADA: Record<Jeito, number> = { arco: -28, linha: -22, queda: -17 };

interface Lugar extends Ponto {
  /** Em graus: 0 aponta para a direita, 90 para o chão. */
  giro: number;
}

interface Golpe {
  passou: number;
  de: Lugar;
  alvo: Ponto;
  lado: number;
  /** Ventos que ainda vão aparecer, em ordem. */
  ventos: { quando: number; soprar: () => void }[];
}

/** Meio de cada espada na fileira e tamanho dela inteira: as grossas ocupam mais lugar. */
export function fileira(armas: IdArma[]): { meios: number[]; total: number } {
  let total = -VAO;
  const meios = armas.map((id) => {
    const { espessura } = medidasDaArma(id);
    total += VAO + espessura;
    return total - espessura / 2;
  });
  return { meios, total };
}

/**
 * Arma dos espaços 2 em diante. Fora da luta flutua nas costas, de ponta para baixo; na luta, deita acima da
 * cabeça. Na vez dela se ergue, bate, gira no inimigo e reaparece na fileira, sem passar por cima de Ren.
 */
export class ArmaFlutuante {
  private readonly espada: Espada;
  private readonly imagem: Phaser.GameObjects.Image;
  private readonly metade: number;
  private readonly jeito: Jeito;
  private readonly rastro: number;
  private relogio = 0;
  /** Desliza de um lado para o outro quando Ren se vira. */
  private lado = 1;
  private lutando = false;
  /** Virada entre as costas e a fileira; os giros são de quem olha para a direita. */
  private troca = { passou: 1, dura: 1, de: COSTAS.giro };
  private agora: Lugar | null = null;
  private golpe: Golpe | null = null;

  constructor(
    private readonly cena: Phaser.Scene,
    arma: IdArma,
    private readonly fila: number,
    /** Meio desta espada e tamanho da fileira inteira. */
    private readonly meio: number,
    private readonly total: number,
  ) {
    this.jeito = ARMAS[arma].forma.jeito;
    this.rastro = VISUAL[arma].rastro;
    this.espada = new Espada(cena, arma, 2.4);
    this.imagem = this.espada.imagem;
    this.metade = medidasDaArma(arma).largura / 2;
  }

  /** `alvo` é o próprio inimigo: se ele anda, a lâmina vai atrás. */
  atacar(heroi: Heroi, alvo: Ponto): void {
    const lado = Math.abs(alvo.x - heroi.x) < 2 ? heroi.lado : Math.sign(alvo.x - heroi.x);
    const bate = BATIDA.flutuante[this.jeito];
    const volta = bate + SEGURA[this.jeito];
    const ventos: Golpe['ventos'] = [
      { quando: volta, soprar: () => this.agora && this.soprarDisco(this.agora, 'disco', 0xffffff, 0.1) },
      { quando: (volta + DURACAO[this.jeito]) / 2 + 0.01, soprar: () => this.agora && this.soprarDisco(this.agora, 'disco', 0xffffff, 0.14) },
    ];
    if (this.jeito === 'arco') ventos.unshift({ quando: bate - 0.025, soprar: () => this.soprarMeiaLua(this.alto(heroi, lado), this.centroDe(alvo), lado) });
    if (this.jeito === 'linha') ventos.unshift({ quando: bate - 0.025, soprar: () => this.soprarRisco(this.alto(heroi, lado), this.centroDe(alvo)) });
    if (this.jeito === 'queda') {
      ventos.unshift(
        { quando: 0.12, soprar: () => this.agora && this.soprarDisco(this.agora, 'anel', 0xffd766, 0.75) },
        { quando: bate - 0.02, soprar: () => this.soprarFeixe(alvo) },
      );
    }
    this.golpe = { passou: 0, de: this.agora ?? this.descanso(heroi), alvo, lado, ventos };
  }

  atualizar(heroi: Heroi, lutando: boolean, dt: number): void {
    const { zoom } = this.cena.cameras.main;
    this.relogio += dt;
    this.lado = entre(this.lado, heroi.lado, chegando(dt, 0.035));
    if (lutando !== this.lutando) {
      this.troca = { passou: 0, dura: lutando ? TROCA.abre : TROCA.fecha, de: this.giroCalmo() };
      this.lutando = lutando;
      if (this.agora && !this.golpe) this.soprarDisco(this.agora, 'disco', 0xffffff, 0.12);
    }
    this.troca.passou += dt;
    const calma = this.descanso(heroi);
    let lugar = calma;
    let alfa = 1;
    let branca = false;
    // Nas costas, a primeira fica por baixo das outras; acima da cabeça, todas passam na frente do cenário.
    let camada = heroi.y - 0.5 + this.fila * 0.05;
    if (this.golpe && (this.golpe.passou += dt) >= DURACAO[this.jeito]) this.golpe = null;
    if (this.golpe) {
      const { golpe } = this;
      const bate = BATIDA.flutuante[this.jeito];
      const volta = bate + SEGURA[this.jeito];
      // Na volta ela gira e some no inimigo, e reaparece girando na fileira.
      const voltando = Math.max(0, (golpe.passou - volta) / (DURACAO[this.jeito] - volta));
      if (voltando > 0.5) lugar = { ...calma, giro: calma.giro - golpe.lado * 300 * (2 - voltando * 2) ** 2 };
      else {
        const la = this.golpeando(golpe, heroi);
        lugar = { ...la, giro: la.giro + golpe.lado * 330 * voltando };
        camada = Math.max(heroi.y, golpe.alvo.y) + 1;
      }
      alfa = Math.min(1, Math.abs(voltando - 0.5) * 3 + 0.1);
      branca = Math.abs(golpe.passou - bate) < 0.025;
    }
    this.agora = lugar;
    this.imagem
      .setVisible(heroi.caido <= 0)
      .setPosition(encaixar(lugar.x, zoom), encaixar(lugar.y, zoom))
      .setAngle(lugar.giro)
      .setScale(1, this.golpe?.lado ?? heroi.lado)
      .setAlpha(alfa)
      .setDepth(camada);
    if (branca) this.imagem.setTintFill(0xffffff);
    else this.imagem.clearTint();
    this.espada.acompanhar(dt);
    while (this.golpe?.ventos.length && this.golpe.ventos[0].quando <= this.golpe.passou) this.golpe.ventos.shift()!.soprar();
  }

  /** Quanto da troca entre costas e fileira já passou, de 0 a 1. */
  private get virada(): number {
    const t = Math.min(1, this.troca.passou / this.troca.dura);
    return t * t * (3 - 2 * t);
  }

  /** Giro fora do golpe, para quem olha para a direita. A troca roda sempre no mesmo sentido. */
  private giroCalmo(): number {
    const fim = this.lutando ? DEITADA[this.jeito] : COSTAS.giro + this.fila * COSTAS.inclina;
    const de = pertoDe(this.troca.de, fim - 180);
    return entre(de, fim, this.virada);
  }

  private descanso(heroi: Heroi): Lugar {
    const { fila, metade, meio, total, lado } = this;
    const guarda = this.lutando ? this.virada : 1 - this.virada;
    // Todas sobem e descem juntas, e na luta esperam paradas.
    const onda = Math.sin((this.relogio * Math.PI * 2) / BALANCO.ciclo) * BALANCO.altura * (1 - guarda);
    const costas = { x: COSTAS.x - meio * 0.8, y: COSTAS.ponta - metade };
    // A primeira fica em cima; as de baixo avançam um pouco para a frente.
    const cabeca = { x: 2 + fila * 5, y: -62 - (total - meio) * 0.8 };
    const giro = this.giroCalmo();
    return {
      x: heroi.x + entre(costas.x, cabeca.x, guarda) * lado,
      y: heroi.y + entre(costas.y, cabeca.y, guarda) + onda,
      // O espelho é na hora: girar por cima da cabeça afinava a lâmina no meio da virada.
      giro: heroi.lado > 0 ? giro : 180 - giro,
    };
  }

  private golpeando({ passou, de, alvo, lado }: Golpe, heroi: Heroi): Lugar {
    const bate = BATIDA.flutuante[this.jeito];
    const solta = bate + SEGURA[this.jeito];
    const centro = this.centroDe(alvo);
    const alto = this.alto(heroi, lado);
    const inicio = pertoDe(lado > 0 ? de.giro : 180 - de.giro, DEITADA[this.jeito]);

    // Giros de quem olha para a direita: o espelho vem no fim.
    let poses: { quando: number; x: number; y: number; giro: number }[];
    if (this.jeito === 'arco') {
      // Joga a ponta para trás, acima da cabeça, e desce em um quarto de volta até o inimigo.
      const meio = { x: entre(alto.x, centro.x, 0.75), y: entre(alto.y, centro.y, 0.3) };
      poses = [
        { quando: 0.04, x: de.x, y: entre(de.y, alto.y, 0.6), giro: -75 },
        { quando: 0.085, ...alto, giro: -135 },
        { quando: 0.115, ...alto, giro: -128 },
        { quando: bate - 0.013, ...meio, giro: -30 },
        { quando: bate, ...centro, giro: 55 },
        { quando: solta, ...centro, giro: 82 },
      ];
    } else if (this.jeito === 'linha') {
      // Sobe, mira com a ponta e estoca.
      const giro = (Math.atan2(centro.y - alto.y, Math.abs(centro.x - alto.x)) * 180) / Math.PI;
      const rad = (giro * Math.PI) / 180;
      const recuada = { x: alto.x - Math.cos(rad) * 8 * lado, y: alto.y - Math.sin(rad) * 8 };
      const fincada = { x: centro.x - Math.cos(rad) * this.metade * 0.4 * lado, y: centro.y - Math.sin(rad) * this.metade * 0.4 };
      poses = [
        { quando: 0.07, ...alto, giro },
        { quando: 0.125, ...recuada, giro },
        { quando: bate, ...fincada, giro },
        { quando: solta, ...fincada, giro },
      ];
    } else {
      // Sobe, dá uma volta inteira em cima do inimigo, para de ponta para baixo e cai.
      const chao = { x: alvo.x, y: alvo.y - this.metade + 4 };
      const ceu = { x: alvo.x, y: Math.min(chao.y - 58, alto.y) };
      poses = [
        { quando: 0.04, x: de.x, y: entre(de.y, ceu.y, 0.6), giro: -90 },
        { quando: 0.11, x: entre(de.x, ceu.x, 0.8), y: ceu.y - 6, giro: -310 },
        { quando: 0.185, ...ceu, giro: -630 },
        { quando: bate - 0.035, x: ceu.x, y: ceu.y - 5, giro: -630 },
        { quando: bate, ...chao, giro: -630 },
        { quando: solta, ...chao, giro: -630 },
      ];
    }

    const quando = [0, ...poses.map((p) => p.quando)];
    const por = (qual: 'x' | 'y' | 'giro', de0: number) => curva(quando, [de0, ...poses.map((p) => p[qual])], passou);
    const giro = por('giro', inicio);
    return { x: por('x', de.x), y: por('y', de.y), giro: lado > 0 ? giro : 180 - giro };
  }

  private centroDe({ x, y }: Ponto): Ponto {
    return { x, y: y - 18 };
  }

  /** De onde o golpe desce: acima da fileira, para nunca passar no rosto de Ren. */
  private alto(heroi: Heroi, lado: number): Ponto {
    return { x: heroi.x - lado * 4, y: heroi.y - 66 - this.total * 0.8 - 8 };
  }

  /** Some depressa: o vento acompanha o golpe, mas não pode esconder a luta. */
  private sumir(vento: Phaser.GameObjects.GameObject, duration: number): void {
    this.cena.tweens.add({ targets: vento, alpha: 0, duration, onComplete: () => vento.destroy() });
  }

  private soprarDisco({ x, y }: Ponto, imagem: 'disco' | 'anel', cor: number, alfa: number): void {
    const disco = this.cena.add.image(Math.round(x), Math.round(y), imagem).setScale((this.metade + 3) / 30);
    disco.setTint(cor).setAlpha(alfa).setDepth(this.imagem.depth - 0.03);
    this.sumir(disco, 90);
  }

  /** Meia-lua do alto até os pés do inimigo, fina no começo e larga no fim. Pintada linha a linha para ficar em pixels. */
  private soprarMeiaLua(alto: Ponto, centro: Ponto, lado: number): void {
    const a = Math.abs(centro.x - alto.x) + 12;
    const b = centro.y - alto.y + 10;
    const oco = { a: a - 13, b: b - 3 };
    const lua = this.cena.add.graphics({ x: Math.round(alto.x), y: Math.round(centro.y) });
    lua.fillStyle(this.rastro).setAlpha(0.36).setDepth(this.imagem.depth - 0.03);
    const pintar = (de: number, ate: number, y: number) => {
      const [x0, x1] = [Math.round(de), Math.round(ate)];
      if (x1 > x0) lua.fillRect(lado > 0 ? x0 : -x1, y, x1 - x0, 1);
    };
    for (let y = -Math.floor(b); y <= 14; y++) {
      const fora = a * Math.sqrt(Math.max(0, 1 - (y / b) ** 2));
      const dentro = oco.a * Math.sqrt(Math.max(0, 1 - (y / oco.b) ** 2));
      // Embaixo ela afina até sumir.
      const falta = y > 0 ? (y / 14) * 13 : 0;
      pintar(dentro + falta, fora, y);
      if (y < 0) pintar(-Math.min(14, fora), -dentro, y);
    }
    this.sumir(lua, 95);
  }

  private soprarRisco(de: Ponto, ate: Ponto): void {
    const risco = this.cena.add.rectangle(de.x, de.y, Math.hypot(ate.x - de.x, ate.y - de.y), 3, this.rastro).setOrigin(0, 0.5);
    risco.setRotation(Math.atan2(ate.y - de.y, ate.x - de.x)).setAlpha(0.42).setDepth(this.imagem.depth - 0.03);
    this.sumir(risco, 95);
  }

  /** Risco de luz da espada larga caindo. */
  private soprarFeixe({ x, y }: Ponto): void {
    for (const [desvio, largura, altura] of [[0, 2, 78], [-4, 1, 60], [4, 1, 60]]) {
      const feixe = this.cena.add.rectangle(Math.round(x + desvio), y - this.metade, largura, altura, 0xffd766).setOrigin(0.5, 1);
      feixe.setAlpha(0.5).setDepth(this.imagem.depth - 0.03);
      this.sumir(feixe, 95);
    }
  }

  destruir(): void {
    this.espada.destruir();
  }
}
