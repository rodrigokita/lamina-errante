/** Efeitos sonoros gerados na hora, sem arquivos de áudio. */
import { preferencias } from '../preferencias';
import { Musica, type Clima } from './musica';

export type Efeito =
  | 'corte' | 'perfuracao' | 'impacto' | 'critico' | 'ferido' | 'absorver' | 'copia'
  | 'fogo' | 'agua' | 'acender' | 'chefe' | 'investida' | 'pancada' | 'raio' | 'teia' | 'flecha' | 'desvio' | 'evoluir' | 'vitoria' | 'queda' | 'toque' | 'passagem';

/** O mesmo som repetido em menos tempo que isto vira chiado. */
const INTERVALO_MINIMO = 0.045;

let contexto: AudioContext | null = null;
let saida: GainNode;
let chiado: AudioBuffer;
let musica: Musica;
const ultimo = new Map<Efeito, number>();

/** O iPhone só libera o som depois de um toque: chamar uma vez, no começo. */
export function prepararSom(): void {
  const acordar = () => {
    if (!contexto) ligar();
    // Ligação ou troca de aplicativo deixa o som parado: qualquer toque retoma.
    if (contexto && contexto.state !== 'running') void contexto.resume().catch(() => undefined);
  };
  for (const evento of ['touchend', 'click', 'keydown']) {
    document.addEventListener(evento, acordar, { capture: true, passive: true });
  }
  document.addEventListener('visibilitychange', () => {
    if (!contexto) return;
    if (document.visibilityState === 'hidden') void contexto.suspend().catch(() => undefined);
    else void contexto.resume().catch(() => undefined);
  });
}

export function escolherMusica(clima: Clima): void {
  Musica.clima = clima;
}

export function atualizarSom(): void {
  if (contexto) musica.ligar(preferencias.musica);
}

function ligar(): void {
  try {
    // "ambient": respeita a chave de silencioso e não para a música de outro aplicativo.
    const sessao = (navigator as { audioSession?: { type: string } }).audioSession;
    if (sessao) sessao.type = 'ambient';
    contexto = new AudioContext();
  } catch {
    return;
  }
  const limite = contexto.createDynamicsCompressor();
  limite.connect(contexto.destination);
  saida = contexto.createGain();
  saida.gain.value = 0.5;
  saida.connect(limite);

  chiado = contexto.createBuffer(1, contexto.sampleRate, contexto.sampleRate);
  const dados = chiado.getChannelData(0);
  for (let i = 0; i < dados.length; i++) dados[i] = Math.random() * 2 - 1;

  musica = new Musica(contexto, limite);
  atualizarSom();
}

/** Sopro de ar: ruído que passa por um filtro que desliza. */
function sopro(de: number, ate: number, duracao: number, volume: number, atraso = 0, aperto = 1.2): void {
  const c = contexto!;
  const t = c.currentTime + atraso;
  const fonte = c.createBufferSource();
  fonte.buffer = chiado;
  const filtro = c.createBiquadFilter();
  filtro.type = 'bandpass';
  filtro.Q.value = aperto;
  filtro.frequency.setValueAtTime(de, t);
  filtro.frequency.exponentialRampToValueAtTime(ate, t + duracao);
  const ganho = c.createGain();
  ganho.gain.setValueAtTime(0.0001, t);
  ganho.gain.exponentialRampToValueAtTime(volume, t + duracao * 0.2);
  ganho.gain.exponentialRampToValueAtTime(0.0001, t + duracao);
  fonte.connect(filtro).connect(ganho).connect(saida);
  fonte.start(t, Math.random() * 0.5, duracao + 0.02);
}

function nota(tipo: OscillatorType, de: number, ate: number, duracao: number, volume: number, atraso = 0): void {
  const c = contexto!;
  const t = c.currentTime + atraso;
  const fonte = c.createOscillator();
  fonte.type = tipo;
  fonte.frequency.setValueAtTime(de, t);
  fonte.frequency.exponentialRampToValueAtTime(ate, t + duracao);
  const ganho = c.createGain();
  ganho.gain.setValueAtTime(volume, t);
  ganho.gain.exponentialRampToValueAtTime(0.0001, t + duracao);
  fonte.connect(ganho).connect(saida);
  fonte.start(t);
  fonte.stop(t + duracao + 0.02);
}

const EFEITOS: Record<Efeito, () => void> = {
  corte: () => {
    sopro(5200, 1400, 0.13, 0.5);
    nota('triangle', 2100, 1500, 0.07, 0.07);
  },
  perfuracao: () => {
    sopro(2600, 6500, 0.09, 0.45);
    nota('triangle', 1500, 2300, 0.06, 0.08);
  },
  impacto: () => {
    sopro(900, 200, 0.18, 0.7);
    nota('sine', 150, 50, 0.2, 0.5);
  },
  critico: () => {
    sopro(7000, 1200, 0.2, 0.7);
    nota('sine', 190, 60, 0.18, 0.5);
    nota('triangle', 2637, 2600, 0.35, 0.12, 0.02);
  },
  ferido: () => {
    nota('square', 210, 80, 0.14, 0.13);
    sopro(800, 250, 0.12, 0.5);
  },
  absorver: () => {
    nota('sine', 660, 990, 0.16, 0.1);
    nota('sine', 990, 1480, 0.2, 0.08, 0.07);
  },
  copia: () => [784, 988, 1175, 1568].forEach((f, i) => nota('triangle', f, f, 0.32, 0.15, i * 0.075)),
  chefe: () => {
    nota('sine', 95, 32, 0.45, 0.9);
    sopro(1500, 160, 0.35, 0.8);
  },
  investida: () => sopro(300, 2600, 0.34, 0.8, 0, 0.8),
  pancada: () => {
    nota('sine', 120, 45, 0.25, 0.6);
    sopro(900, 200, 0.2, 0.5);
  },
  raio: () => {
    sopro(7500, 300, 0.4, 0.8);
    nota('sine', 110, 30, 0.5, 0.8, 0.04);
  },
  fogo: () => {
    sopro(300, 3200, 0.45, 0.9);
    nota('sine', 70, 40, 0.4, 0.7);
  },
  agua: () => {
    sopro(2400, 500, 0.4, 0.7);
    nota('sine', 260, 90, 0.3, 0.35);
  },
  acender: () => {
    sopro(900, 3600, 0.25, 0.3);
    nota('triangle', 660, 660, 0.5, 0.14, 0.06);
    nota('triangle', 990, 990, 0.7, 0.12, 0.16);
  },
  teia: () => {
    sopro(1800, 5200, 0.2, 0.5);
    nota('triangle', 520, 180, 0.22, 0.16);
  },
  flecha: () => {
    nota('triangle', 330, 160, 0.09, 0.2);
    sopro(4200, 1800, 0.16, 0.5, 0.02);
  },
  desvio: () => sopro(1400, 4200, 0.12, 0.35),
  evoluir: () => {
    sopro(800, 5200, 0.5, 0.3);
    [523, 659, 784, 1047, 1319].forEach((f, i) => nota('triangle', f, f, 0.6, 0.15, i * 0.09));
  },
  vitoria: () => {
    nota('sine', 80, 30, 0.9, 0.9);
    [392, 587, 784, 1175].forEach((f, i) => nota('triangle', f, f, 1.6, 0.16, 0.25 + i * 0.16));
  },
  queda: () => {
    nota('sine', 110, 36, 0.8, 0.8);
    nota('triangle', 294, 277, 1.6, 0.14, 0.1);
    nota('triangle', 220, 208, 1.8, 0.14, 0.4);
  },
  toque: () => nota('triangle', 620, 480, 0.06, 0.12),
  passagem: () => sopro(500, 1600, 0.3, 0.3),
};

export function tocar(efeito: Efeito): void {
  if (!contexto || contexto.state !== 'running' || !preferencias.efeitos) return;
  const agora = contexto.currentTime;
  if (agora - (ultimo.get(efeito) ?? -1) < INTERVALO_MINIMO) return;
  ultimo.set(efeito, agora);
  EFEITOS[efeito]();
}
