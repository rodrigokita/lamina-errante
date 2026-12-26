/** Música própria, tocada nota por nota em cordas dedilhadas geradas por código. */

/** Números são graus da escala; null é pausa. Oito tempos por linha. */
type Linha = (number | null)[];

interface Tema {
  /** Segundos por tempo. */
  tempo: number;
  /** Semitons acima de ré. */
  escala: number[];
  melodia: Linha[];
  baixo: Linha[];
  tambor: Linha | null;
}

export type Clima = 'vale' | 'campos' | 'passo' | 'bambuzal' | 'termas' | 'mangue' | 'torre' | 'cacada' | 'chefe';

const TEMAS: Record<Clima, Tema> = {
  vale: {
    tempo: 0.36,
    escala: [0, 2, 5, 7, 9],
    melodia: [
      [7, null, null, 6, 5, null, 4, null],
      [5, null, 7, null, null, null, null, null],
      [8, null, 7, 6, null, 5, null, null],
      [4, null, 5, null, null, null, null, null],
      [7, null, 9, 8, 7, null, 6, null],
      [5, null, null, 4, 3, null, null, null],
      [4, 5, null, 7, 6, null, 5, null],
      [5, null, null, null, null, null, null, null],
    ],
    baixo: [
      [0, null, null, null, 2, null, null, null],
      [0, null, null, 3, null, null, null, null],
      [-2, null, null, null, 1, null, null, null],
      [-1, null, null, 2, null, null, null, null],
    ],
    tambor: null,
  },
  campos: {
    tempo: 0.3,
    escala: [0, 2, 3, 7, 9],
    melodia: [
      [5, null, 6, 7, null, 8, null, null],
      [7, null, null, 6, 5, null, null, null],
      [8, null, 9, null, 10, null, 9, 8],
      [7, null, null, null, null, null, null, null],
      [6, null, 7, 6, null, 5, null, 3],
      [5, null, null, 6, 7, null, null, null],
      [8, null, 7, null, 6, null, 5, null],
      [5, null, null, null, null, null, null, null],
    ],
    baixo: [
      [0, null, null, 2, null, null, 3, null],
      [0, null, null, 3, null, null, null, null],
      [-1, null, null, 1, null, null, 3, null],
      [-2, null, null, 0, null, null, null, null],
    ],
    tambor: null,
  },
  passo: {
    tempo: 0.27,
    escala: [0, 3, 5, 7, 10],
    melodia: [
      [5, null, null, 5, 7, null, 8, null],
      [7, null, 6, null, 5, null, null, null],
      [8, null, null, 9, 10, null, 8, null],
      [7, null, null, null, null, null, null, null],
      [10, null, 9, 8, null, 7, null, null],
      [6, null, 7, null, 5, null, 3, null],
      [5, null, null, 6, 5, null, null, null],
      [5, null, null, null, null, null, null, null],
    ],
    baixo: [
      [0, null, null, 0, 3, null, null, null],
      [0, null, null, 2, null, null, 1, null],
      [-1, null, null, -1, 2, null, null, null],
      [-2, null, null, 1, null, null, null, null],
    ],
    tambor: null,
  },
  bambuzal: {
    tempo: 0.42,
    // Meio-tom abaixo no segundo e no sexto graus: som de noite.
    escala: [0, 1, 5, 7, 8],
    melodia: [
      [9, null, null, null, 8, null, 7, null],
      [8, null, null, null, null, null, null, null],
      [7, null, 6, null, 5, null, null, null],
      [6, null, null, null, null, null, null, null],
      [10, null, null, 9, null, null, 8, null],
      [7, null, null, null, 9, null, null, null],
      [8, null, 7, null, 6, null, null, null],
      [5, null, null, null, null, null, null, null],
    ],
    baixo: [
      [0, null, 3, null, null, null, 2, null],
      [0, null, null, null, 3, null, null, null],
      [-1, null, 2, null, null, null, 3, null],
      [-2, null, null, null, 2, null, null, null],
    ],
    tambor: null,
  },
  termas: {
    tempo: 0.33,
    escala: [0, 2, 3, 7, 8],
    melodia: [
      [5, null, 7, null, 8, 7, null, 5],
      [6, null, null, null, 5, null, null, null],
      [8, null, 9, null, 10, null, 9, null],
      [8, null, null, 7, null, null, null, null],
      [7, null, 6, 5, null, 3, null, 5],
      [6, null, null, null, 7, null, null, null],
      [5, null, 4, null, 3, null, 4, null],
      [5, null, null, null, null, null, null, null],
    ],
    baixo: [
      [0, null, null, 0, null, null, 3, null],
      [-1, null, null, 2, null, null, null, null],
      [-2, null, null, 1, null, null, 3, null],
      [0, null, null, null, 2, null, null, null],
    ],
    tambor: null,
  },
  mangue: {
    tempo: 0.45,
    escala: [0, 3, 5, 6, 10],
    melodia: [
      [7, null, null, null, 8, null, null, null],
      [6, null, 5, null, null, null, null, null],
      [9, null, null, 8, null, null, 7, null],
      [5, null, null, null, null, null, null, null],
      [10, null, null, null, 9, null, 8, null],
      [7, null, null, null, null, null, null, null],
      [6, null, 7, null, 5, null, null, null],
      [4, null, null, null, 5, null, null, null],
    ],
    baixo: [
      [0, null, null, 2, null, null, null, null],
      [-1, null, null, null, 1, null, null, null],
      [-2, null, null, 0, null, null, null, null],
      [0, null, null, null, null, null, 2, null],
    ],
    tambor: null,
  },
  torre: {
    tempo: 0.24,
    escala: [0, 2, 5, 7, 10],
    melodia: [
      [5, null, 7, 8, null, 7, null, 5],
      [8, null, null, 9, 10, null, null, null],
      [10, null, 9, 8, null, 7, 8, null],
      [7, null, null, null, 5, null, null, null],
      [6, null, 7, 8, null, 10, null, 9],
      [8, null, null, 7, 5, null, null, null],
    ],
    baixo: [
      [0, null, null, 0, 2, null, null, null],
      [-1, null, null, -1, 1, null, null, null],
      [-2, null, null, -2, 0, null, 1, null],
    ],
    tambor: [0.8, null, null, null, 0.5, null, null, 0.4],
  },
  cacada: {
    tempo: 0.18,
    escala: [0, 1, 3, 7, 8],
    melodia: [
      [5, 5, null, 6, 5, null, 3, null],
      [5, 5, null, 8, 7, null, 6, null],
      [10, null, 9, 8, null, 7, 8, null],
      [6, null, 5, null, 3, null, null, null],
    ],
    baixo: [
      [0, null, 0, 0, null, 0, 1, null],
      [-2, null, -2, -2, null, -1, 0, null],
    ],
    tambor: [1, null, 0.5, 0.6, null, 0.8, 0.5, null],
  },
  chefe: {
    tempo: 0.2,
    // Com o segundo e o sexto graus rebaixados, a escala fica tensa.
    escala: [0, 1, 5, 7, 8],
    melodia: [
      [5, null, 6, 5, null, 3, 5, null],
      [8, null, 7, null, 6, 5, null, null],
      [5, null, 6, 5, null, 8, 10, null],
      [9, 8, null, 6, 5, null, null, null],
      [10, null, 9, 8, null, 7, 8, null],
      [6, null, 5, null, 3, null, 5, null],
    ],
    baixo: [
      [0, null, 0, null, 0, null, 1, null],
      [0, null, 0, null, -1, null, -2, null],
    ],
    tambor: [1, null, null, 0.5, 1, null, 0.5, 0.5],
  },
};

const RE = 146.83;
const ADIANTADO = 0.9;
const VOLUME = 0.3;

export class Musica {
  static clima: Clima = 'vale';
  private readonly saida: GainNode;
  private readonly cordas = new Map<number, AudioBuffer>();
  private relogio: ReturnType<typeof setInterval> | null = null;
  private proximo = 0;
  private passo = 0;
  private tocando = Musica.clima;

  constructor(
    private readonly contexto: AudioContext,
    destino: AudioNode,
  ) {
    this.saida = contexto.createGain();
    this.saida.gain.value = VOLUME;
    this.saida.connect(destino);
  }

  ligar(ligada: boolean): void {
    if (ligada === (this.relogio !== null)) return;
    this.saida.gain.setTargetAtTime(ligada ? VOLUME : 0, this.contexto.currentTime, 0.1);
    if (!ligada) {
      clearInterval(this.relogio!);
      this.relogio = null;
      return;
    }
    this.proximo = 0;
    this.relogio = setInterval(() => this.agendar(), 200);
  }

  /** Marca as notas um pouco antes da hora, para um quadro lento não atrasar a música. */
  private agendar(): void {
    const agora = this.contexto.currentTime;
    if (this.contexto.state !== 'running') return;
    if (this.tocando !== Musica.clima) {
      this.tocando = Musica.clima;
      this.passo = 0;
      this.proximo = Math.max(this.proximo, agora + 0.3);
    }
    if (this.proximo < agora) this.proximo = agora + 0.15;
    const tema = TEMAS[this.tocando];
    while (this.proximo < agora + ADIANTADO) {
      const coluna = this.passo % 8;
      const linha = Math.floor(this.passo / 8);
      // A melodia descansa uma volta a cada três, para não cansar.
      const volta = Math.floor(linha / tema.melodia.length) % 3;
      const canto = tema.melodia[linha % tema.melodia.length][coluna];
      if (canto !== null && (volta < 2 || tema.tambor)) this.dedilhar(tema, canto, 0.5);
      const grave = tema.baixo[linha % tema.baixo.length][coluna];
      if (grave !== null) this.dedilhar(tema, grave, 0.42);
      const batida = tema.tambor?.[coluna];
      if (batida) this.bater(batida);
      this.proximo += tema.tempo;
      this.passo++;
    }
  }

  private dedilhar({ escala }: Tema, grau: number, volume: number): void {
    const oitava = Math.floor(grau / escala.length);
    const semitom = escala[grau - oitava * escala.length] + oitava * 12;
    const fonte = this.contexto.createBufferSource();
    fonte.buffer = this.corda(semitom);
    const ganho = this.contexto.createGain();
    ganho.gain.value = volume;
    fonte.connect(ganho).connect(this.saida);
    fonte.start(this.proximo);
  }

  /** Corda beliscada: um pouco de ruído que dá voltas e vai ficando macio. */
  private corda(semitom: number): AudioBuffer {
    const pronta = this.cordas.get(semitom);
    if (pronta) return pronta;
    const taxa = 22050;
    const volta = Math.round(taxa / (RE * 2 ** (semitom / 12)));
    const som = this.contexto.createBuffer(1, taxa * 2, taxa);
    const d = som.getChannelData(0);
    let macio = 0;
    for (let i = 0; i < volta; i++) d[i] = macio = macio * 0.55 + (Math.random() * 2 - 1) * 0.45;
    for (let i = volta; i < d.length; i++) {
      d[i] = (d[i - volta] * 0.52 + d[Math.max(0, i - volta - 1)] * 0.48) * 0.9965;
    }
    for (let i = 0; i < 2000; i++) d[d.length - 1 - i] *= i / 2000;
    this.cordas.set(semitom, som);
    return som;
  }

  private bater(forca: number): void {
    const t = this.proximo;
    const fonte = this.contexto.createOscillator();
    fonte.frequency.setValueAtTime(120, t);
    fonte.frequency.exponentialRampToValueAtTime(46, t + 0.16);
    const ganho = this.contexto.createGain();
    ganho.gain.setValueAtTime(forca * 0.9, t);
    ganho.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    fonte.connect(ganho).connect(this.saida);
    fonte.start(t);
    fonte.stop(t + 0.26);
  }
}
