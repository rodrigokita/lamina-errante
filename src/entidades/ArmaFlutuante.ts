import type Phaser from 'phaser';
import { chegando, curva, entre, pertoDe } from '../arte/curva';
import { medidasDaArma } from '../arte/espadas';
import { ARMAS, BATIDA, type DadosArma, type IdArma } from '../dados/armas';
import type { Ponto } from '../sistemas/espaco';
import type { Heroi } from '../sistemas/estado';
import { encaixar } from '../tela';
import { Espada } from './Espada';

type Jeito = DadosArma['forma']['jeito'];

/** Do instante em que a espada se ergue até ela voltar para a fileira. A batida, no meio, vem das regras. */
const DURACAO: Record<Jeito, number> = { arco: 0.5, linha: 0.46, queda: 0.62 };
/** Quanto a lâmina fica cravada depois de bater. */
const SEGURA: Record<Jeito, number> = { arco: 0.07, linha: 0.06, queda: 0.12 };
/** Segundos para a fileira subir das costas para cima da cabeça. */
const SUBIDA = 0.09;
/** Folga entre uma espada e a outra. */
const VAO = 4;
/** Nas costas, as espadas abrem em leque: direção do meio e abertura máxima para cada lado, em graus. */
const LEQUE = { meio: 128, abertura: 46, cabo: 14, raio: 32 };
/** Ângulo da lâmina no corte curvo: atrás e no alto, no inimigo e no fim. */
const CORTE = [-135, 35, 70];

interface Lugar extends Ponto {
  /** Em graus: 0 aponta para a direita, 90 para o chão. */
  giro: number;
  /** Lado do fio: 1 ou -1; no meio, a lâmina está virando. */
  fio: number;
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

/** Desenho do vento deixado pelo golpe. */
export interface Vento extends Ponto {
  jeito: Jeito;
  /** Em radianos. */
  direcao: number;
  alcance: number;
}

/**
 * Arma dos espaços 2 em diante. Andando, abre em leque nas costas; na luta, deita acima da
 * cabeça. Na vez dela se ergue, bate e volta para o mesmo lugar da fileira.
 */
export class ArmaFlutuante {
  private readonly espada: Espada;
  private readonly imagem: Phaser.GameObjects.Image;
  private readonly metade: number;
  private readonly dados: DadosArma;
  private relogio = 0;
  private lado = 1;
  private guarda = 0;
  private agora: Lugar | null = null;
  private golpe: { passou: number; de: Lugar; alvo: Ponto; lado: number } | null = null;

  constructor(
    cena: Phaser.Scene,
    arma: IdArma,
    private readonly fila: number,
    /** Meio desta espada e tamanho da fileira inteira. */
    private readonly meio: number,
    private readonly total: number,
  ) {
    this.dados = ARMAS[arma];
    this.espada = new Espada(cena, arma, 2.4);
    this.imagem = this.espada.imagem;
    this.metade = medidasDaArma(arma).largura / 2 - 8;
  }

  /** `alvo` é o próprio inimigo: se ele anda, a lâmina vai atrás. */
  atacar(heroi: Heroi, alvo: Ponto): Vento {
    const lado = Math.abs(alvo.x - heroi.x) < 2 ? heroi.lado : Math.sign(alvo.x - heroi.x);
    this.golpe = { passou: 0, de: this.agora ?? this.descanso(heroi), alvo, lado };
    const { jeito } = this.dados.forma;
    const centro = this.centroDoAlvo(alvo);
    if (jeito === 'arco') {
      const direcao = lado > 0 ? -0.6 : Math.PI + 0.6;
      return { ...this.pivo(alvo, lado), jeito, direcao, alcance: this.raio + this.metade };
    }
    if (jeito === 'linha') {
      const de = this.recuo(heroi, lado);
      return { ...de, jeito, direcao: Math.atan2(centro.y - de.y, centro.x - de.x), alcance: Math.hypot(centro.x - de.x, centro.y - de.y) + 10 };
    }
    return { x: alvo.x, y: alvo.y, jeito, direcao: Math.PI / 2, alcance: 0 };
  }

  atualizar(heroi: Heroi, lutando: boolean, dt: number): void {
    const { zoom } = this.imagem.scene.cameras.main;
    this.relogio += dt;
    this.lado = entre(this.lado, heroi.lado, chegando(dt, 0.05));
    this.guarda = entre(this.guarda, lutando ? 1 : 0, chegando(dt, SUBIDA));
    const calma = this.descanso(heroi);
    let lugar = calma;
    // Nas costas, a de trás fica por baixo; acima da cabeça, todas passam na frente do cenário.
    let camada = heroi.y - 0.5 - this.fila * 0.05;
    if (this.golpe) {
      this.golpe.passou += dt;
      if (this.golpe.passou >= DURACAO[this.dados.forma.jeito]) this.golpe = null;
      else {
        lugar = this.golpeando(this.golpe, heroi, calma);
        camada = Math.max(heroi.y, this.golpe.alvo.y) + 1;
      }
    }
    this.agora = lugar;
    this.imagem
      .setVisible(heroi.caido <= 0)
      .setPosition(encaixar(lugar.x, zoom), encaixar(lugar.y, zoom))
      .setAngle(lugar.giro)
      .setScale(1, lugar.fio)
      .setDepth(camada);
    this.espada.acompanhar(dt);
  }

  private descanso(heroi: Heroi): Lugar {
    const { fila, metade, meio, total, guarda, lado } = this;
    // A fileira inteira respira junta: cada uma no seu tempo parecia bagunça.
    const onda = Math.sin(this.relogio * 2.6 - fila * 0.35);
    const { abertura, cabo, raio } = LEQUE;
    const aberto = Math.min(abertura * 2, (total / raio) * (180 / Math.PI));
    const leque = LEQUE.meio + (0.5 - meio / total) * aberto + onda;
    const rad = (leque * Math.PI) / 180;
    const longe = cabo + metade;
    const costas = { x: -4 + Math.cos(rad) * longe, y: -20 - Math.sin(rad) * longe, giro: -leque };
    const cabeca = { x: 2 - fila * 3, y: -58 - meio + onda * 1.4, giro: -10 };
    const x = entre(costas.x, cabeca.x, guarda);
    const giro = entre(costas.giro, cabeca.giro, guarda);
    // Virado para a esquerda é o espelho do lado direito; a virada passa pelo meio.
    const espelho = pertoDe(180 - giro, giro);
    return {
      x: heroi.x + x * lado,
      y: heroi.y + entre(costas.y, cabeca.y, guarda),
      giro: entre(espelho, giro, (lado + 1) / 2),
      // No leque o fio fica para fora, e a katana curva para cima; a virada é rápida, para a lâmina não sumir.
      fio: lado * Math.max(-1, Math.min(1, (guarda - 0.5) * 10)),
    };
  }

  private golpeando({ passou, de, alvo, lado }: NonNullable<ArmaFlutuante['golpe']>, heroi: Heroi, calma: Lugar): Lugar {
    const { jeito } = this.dados.forma;
    const bate = BATIDA.flutuante[jeito];
    const fim = DURACAO[jeito];
    const solta = bate + SEGURA[jeito];
    const alto = bate * 0.62;
    const espelhar = (giro: number) => (lado > 0 ? giro : 180 - giro);
    const centro = this.centroDoAlvo(alvo);

    let poses: { quando: number; x: number; y: number; giro: number }[];
    if (jeito === 'arco') {
      // Gira em volta de um ponto entre o herói e o inimigo, de trás e do alto até embaixo.
      const p = this.pivo(alvo, lado);
      const em = (quando: number, graus: number) => {
        const giro = espelhar(graus);
        const rad = (giro * Math.PI) / 180;
        return { quando, x: p.x + Math.cos(rad) * this.raio, y: p.y + Math.sin(rad) * this.raio, giro };
      };
      const [atras, noAlvo, embaixo] = CORTE;
      poses = [em(alto, atras), em((alto + bate) / 2, (atras + noAlvo) / 2 - 12), em(bate, noAlvo), em(solta, embaixo)];
    } else if (jeito === 'linha') {
      // Recua com a ponta já no alvo e estoca.
      const longe = this.recuo(heroi, lado);
      const giro = (Math.atan2(centro.y - longe.y, centro.x - longe.x) * 180) / Math.PI;
      const rad = (giro * Math.PI) / 180;
      const fincada = { x: centro.x - Math.cos(rad) * this.metade * 0.5, y: centro.y - Math.sin(rad) * this.metade * 0.5, giro };
      poses = [{ quando: alto, ...longe, giro }, { quando: bate, ...fincada }, { quando: solta, ...fincada }];
    } else {
      // Vira de ponta para baixo no alto, para um instante e cai.
      const chao = { x: alvo.x, y: alvo.y - this.metade + 3, giro: 90 };
      poses = [
        { quando: alto, x: alvo.x, y: chao.y - 52, giro: 90 },
        { quando: bate - 0.06, x: alvo.x, y: chao.y - 56, giro: 90 },
        { quando: bate, ...chao },
        { quando: solta, ...chao },
      ];
    }

    const quando = [0, ...poses.map((p) => p.quando), fim];
    const giros = [de.giro];
    for (const g of [...poses.map((p) => p.giro), calma.giro]) giros.push(pertoDe(g, giros[giros.length - 1]));
    const por = (qual: 'x' | 'y') => curva(quando, [de[qual], ...poses.map((p) => p[qual]), calma[qual]], passou);
    return {
      x: por('x'),
      y: por('y'),
      giro: curva(quando, giros, passou),
      fio: curva(quando, [de.fio, ...poses.map(() => lado), calma.fio], passou),
    };
  }

  private get raio(): number {
    return this.metade + 5;
  }

  private centroDoAlvo({ x, y }: Ponto): Ponto {
    return { x, y: y - 15 };
  }

  /** Centro do corte curvo: a lâmina passa pelo inimigo no ângulo da batida. */
  private pivo(alvo: Ponto, lado: number): Ponto {
    const rad = (CORTE[1] * Math.PI) / 180;
    const { x, y } = this.centroDoAlvo(alvo);
    return { x: x - Math.cos(rad) * this.raio * lado, y: y - Math.sin(rad) * this.raio };
  }

  private recuo(heroi: Heroi, lado: number): Ponto {
    return { x: heroi.x - lado * 16, y: heroi.y - 58 };
  }

  destruir(): void {
    this.espada.destruir();
  }
}
