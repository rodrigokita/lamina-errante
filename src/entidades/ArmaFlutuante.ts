import type Phaser from 'phaser';
import { chegando, entre, pertoDe } from '../arte/curva';
import { medidasDaArma } from '../arte/espadas';
import { ARMAS, type DadosArma, type IdArma } from '../dados/armas';
import type { Ponto } from '../sistemas/espaco';
import { encaixar } from '../tela';
import type { Heroi } from '../sistemas/estado';
import { Espada } from './Espada';

/** A espada larga sobe, cai e fica um instante cravada. */
const DURACAO: Record<DadosArma['forma']['jeito'], number> = { arco: 0.36, linha: 0.36, queda: 0.56 };
/** Segundos para sair do leque e para voltar a ele. */
const SAIDA = 0.09;
const VOLTA = 0.16;
/** Inclinação de cada espaço, em graus, do alto da cabeça para as costas. */
const LEQUE = [0, 22, 54, -12, 84];
export const HORA_DA_QUEDA = 0.21;

interface Lugar extends Ponto {
  /** Em graus. */
  giro: number;
}

const suave = (t: number): number => (t >= 1 ? 1 : t * t * (3 - 2 * t));

/** Arma dos espaços 2 em diante: flutua atrás do herói e avança para golpear. */
export class ArmaFlutuante {
  private readonly espada: Espada;
  private readonly imagem: Phaser.GameObjects.Image;
  private readonly metade: number;
  private golpe = 0;
  private direcao = 0;
  private alvo: Ponto = { x: 0, y: 0 };
  private readonly dados: DadosArma;
  private relogio = 0;
  private lado = 1;
  private passo = 0;
  /** Voltas inteiras somadas ao descanso para ir ao golpe pelo caminho curto. Não muda no meio, senão a arma pula. */
  private voltas: number | null = null;

  constructor(
    cena: Phaser.Scene,
    arma: IdArma,
    private readonly espaco: number,
  ) {
    this.dados = ARMAS[arma];
    this.espada = new Espada(cena, arma, 0.8);
    this.imagem = this.espada.imagem;
    this.metade = medidasDaArma(arma).largura / 2 - 8;
  }

  atacar(direcao: number, alvo: Ponto): void {
    this.golpe = DURACAO[this.dados.forma.jeito];
    this.direcao = direcao;
    this.alvo = alvo;
    this.voltas = null;
  }

  atualizar(heroi: Heroi, dt: number): void {
    this.passo = dt;
    this.mover(heroi, dt);
    this.espada.acompanhar(dt);
  }

  private mover(heroi: Heroi, dt: number): void {
    const { zoom } = this.imagem.scene.cameras.main;
    this.relogio += dt;
    this.golpe = Math.max(0, this.golpe - dt);
    const { jeito } = this.dados.forma;
    let { x, y, giro } = this.descanso(heroi);
    let camada = heroi.y - 0.5;
    if (this.golpe > 0) {
      const passou = DURACAO[jeito] - this.golpe;
      const alvo = this.golpeando(heroi, passou);
      // Sai do leque e volta para ele sem saltos.
      const t = Math.min(suave(passou / SAIDA), suave(this.golpe / VOLTA));
      x = entre(x, alvo.x, t);
      y = entre(y, alvo.y, t);
      this.voltas ??= pertoDe(giro, alvo.giro) - giro;
      giro = entre(giro + this.voltas, alvo.giro, t);
      if (jeito === 'queda') camada = this.alvo.y + 1;
    }
    this.imagem
      .setVisible(heroi.caido <= 0)
      .setPosition(encaixar(x, zoom), encaixar(y, zoom))
      .setAngle(giro)
      .setDepth(camada);
  }

  /** Em leque atrás dele. Cada uma sobe, desce e se inclina no próprio tempo; as pesadas, mais devagar. */
  private descanso(heroi: Heroi): Lugar {
    const { jeito } = this.dados.forma;
    const onda = this.relogio * (jeito === 'queda' ? 1.5 : jeito === 'linha' ? 2 : 2.5) + this.espaco * 1.7;
    // Quando ele vira, o leque passa por cima da cabeça.
    this.lado += (heroi.lado - this.lado) * chegando(this.passo, 0.07);
    const graus = ((LEQUE[this.espaco] ?? 0) + Math.sin(onda * 0.7) * 5) * this.lado;
    const longe = 17 + this.metade;
    const rad = (graus * Math.PI) / 180;
    return { x: heroi.x - Math.sin(rad) * longe, y: heroi.y - 22 - Math.cos(rad) * longe + Math.sin(onda) * 3, giro: -90 - graus };
  }

  private golpeando(heroi: Heroi, passou: number): Lugar {
    const { jeito } = this.dados.forma;
    if (jeito === 'queda') {
      // De ponta para baixo, do alto até o chão.
      const t = Math.min(1, Math.max(0, (passou - SAIDA) / (HORA_DA_QUEDA - SAIDA)));
      return { x: this.alvo.x, y: this.alvo.y - this.metade - 46 * (1 - t * t), giro: 90 };
    }
    const t = passou / DURACAO[jeito];
    const longe = this.dados.alcance * Math.sin(t * Math.PI);
    return {
      x: heroi.x + Math.cos(this.direcao) * longe,
      y: heroi.y - 16 + Math.sin(this.direcao) * longe * 0.67,
      // A curva varre de um lado ao outro; a reta vai de ponta.
      giro: ((this.direcao + (jeito === 'arco' ? (t - 0.5) * 2.4 : 0)) * 180) / Math.PI,
    };
  }

  destruir(): void {
    this.espada.destruir();
  }
}
