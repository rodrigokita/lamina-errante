/** O estado do jogo inteiro, sem nada de desenho. */
import type { IdArma } from '../dados/armas';
import { ATRIBUTOS_INICIAIS } from '../dados/balanceamento';
import { INIMIGOS, type IdInimigo } from '../dados/inimigos';
import {
  ORDEM_SALAS,
  REGIAO_1,
  SALA_INICIAL,
  SALAS,
  SANTUARIO,
  type DadosRegiao,
  type DadosSala,
  type IdSala,
  type LugarInimigo,
} from '../dados/regioes';
import type { Atributos, Premio, Relacao, TipoDano } from '../dados/tipos';
import { sortearPremio } from './absorcao';
import { limitar, type Ponto } from './espaco';

export type EstadoInimigo =
  | 'parado'
  | 'perseguir'
  | 'preparar'
  | 'golpear'
  | 'descansar'
  | 'voltar'
  | 'morto';

export interface GolpeDoChefe {
  jeito: 'giro' | 'investida';
  de: Ponto;
  ate: Ponto;
  /** Duração do aviso, para a tela encher a área vermelha. */
  preparo: number;
  jaFeriu: boolean;
}

export interface Inimigo {
  id: string;
  especie: IdInimigo;
  grupo: string | null;
  x: number;
  y: number;
  casa: Ponto;
  /** 1 olha para a direita, -1 para a esquerda. */
  lado: 1 | -1;
  vida: number;
  vidaMaxima: number;
  ataque: number;
  /** Nulo em quem só dá arma. */
  premio: Premio | null;
  arma: IdArma | null;
  estado: EstadoInimigo;
  /** Segundos que faltam para o estado atual acabar. */
  tempo: number;
  /** Momento do relógio em que volta, quando morto. */
  voltaEm: number;
  golpeChefe: GolpeDoChefe | null;
}

export interface EspacoArma {
  arma: IdArma | null;
  recarga: number;
}

export type Dica = 'parado' | 'fraco' | 'chefe';

export interface Heroi {
  x: number;
  y: number;
  lado: 1 | -1;
  andando: boolean;
  vida: number;
  atributos: Atributos;
  /** Quantas cópias tem de cada arma. */
  armas: Partial<Record<IdArma, number>>;
  /** Só os espaços já abertos. */
  espacos: EspacoArma[];
  tempoRegeneracao: number;
  /** Segundos que faltam para renascer; 0 quando está de pé. */
  caido: number;
  /** Golpes levados nesta vida, para escolher a dica. */
  golpesParado: number;
  golpesAndando: number;
}

export interface Mundo {
  regiao: DadosRegiao;
  salas: Record<IdSala, DadosSala>;
  sala: IdSala;
  heroi: Heroi;
  inimigos: Record<IdSala, Inimigo[]>;
  /** Relógio de verdade, em segundos: o retorno conta com o jogo fechado. */
  agora: number;
  /** Segundos de jogo de verdade, para medir o ritmo. */
  jogado: number;
  chefesVencidos: IdInimigo[];
  salasVisitadas: IdSala[];
  /** Evita repetir o aviso enquanto o herói fica na porta trancada. */
  naPortaTrancada: boolean;
}

export type Evento =
  | { tipo: 'ataque'; espaco: number; arma: IdArma; x: number; y: number; angulo: number }
  | { tipo: 'golpe'; inimigo: number; x: number; y: number; dano: number; critico: boolean; relacao: Relacao; tipoDano: TipoDano }
  | { tipo: 'morte'; inimigo: number; x: number; y: number; premio: Premio | null; arma: IdArma | null }
  | { tipo: 'chefeVencido'; especie: IdInimigo; primeiraVez: boolean }
  | { tipo: 'chefeGolpeou'; jeito: GolpeDoChefe['jeito'] }
  | { tipo: 'heroiFerido'; dano: number }
  | { tipo: 'heroiCaiu'; dica: Dica }
  | { tipo: 'heroiRenasceu' }
  | { tipo: 'mudouSala'; sala: IdSala; primeiraVez: boolean }
  | { tipo: 'portaTrancada'; motivo: string | null };

export type Sorte = () => number;

export function criarMundo(
  agora: number,
  sorte: Sorte,
  salas: Record<IdSala, DadosSala> = SALAS,
  regiao: DadosRegiao = REGIAO_1,
): Mundo {
  const inimigos = {} as Record<IdSala, Inimigo[]>;
  for (const sala of ORDEM_SALAS) {
    inimigos[sala] = salas[sala].inimigos.map((lugar, i) =>
      criarInimigo(`${sala}#${i}`, lugar, regiao, sorte),
    );
  }
  return {
    regiao,
    salas,
    sala: SALA_INICIAL,
    heroi: {
      ...SANTUARIO,
      lado: 1,
      andando: false,
      vida: ATRIBUTOS_INICIAIS.vida,
      atributos: structuredClone(ATRIBUTOS_INICIAIS),
      armas: { laminaCurvaComum: 1 },
      espacos: [{ arma: 'laminaCurvaComum', recarga: 0 }],
      tempoRegeneracao: 0,
      caido: 0,
      golpesParado: 0,
      golpesAndando: 0,
    },
    inimigos,
    agora,
    jogado: 0,
    chefesVencidos: [],
    salasVisitadas: [SALA_INICIAL],
    naPortaTrancada: false,
  };
}

export function criarInimigo(id: string, lugar: LugarInimigo, regiao: DadosRegiao, sorte: Sorte): Inimigo {
  const dados = INIMIGOS[lugar.especie];
  const vida = regiao.vida * dados.fatorVida;
  let premio: Premio | null = sortearPremio(regiao, dados.fatorAbsorcao, sorte());
  if (lugar.especie === 'armado') premio = null;
  // O chefe sempre dá dano: a recompensa grande não depende de sorte.
  if (dados.comportamento === 'chefe') premio = sortearPremio(regiao, dados.fatorAbsorcao, 0);
  return {
    id,
    especie: lugar.especie,
    grupo: lugar.grupo ?? null,
    x: lugar.x,
    y: lugar.y,
    casa: { x: lugar.x, y: lugar.y },
    lado: -1,
    vida,
    vidaMaxima: vida,
    ataque: regiao.ataque * dados.fatorAtaque,
    premio,
    arma: lugar.arma ?? null,
    estado: 'parado',
    tempo: 0,
    voltaEm: 0,
    golpeChefe: null,
  };
}

export function salaAtual(mundo: Mundo): DadosSala {
  return mundo.salas[mundo.sala];
}

export function inimigosAqui(mundo: Mundo): Inimigo[] {
  return mundo.inimigos[mundo.sala];
}

/** Volta para casa com a vida cheia. */
export function acalmar(inimigo: Inimigo): void {
  if (inimigo.estado === 'morto') return;
  inimigo.x = inimigo.casa.x;
  inimigo.y = inimigo.casa.y;
  inimigo.vida = inimigo.vidaMaxima;
  inimigo.estado = 'parado';
  inimigo.tempo = 0;
  inimigo.golpeChefe = null;
}

export function reviver(mundo: Mundo, sala: IdSala, indice: number, sorte: Sorte): void {
  const antigo = mundo.inimigos[sala][indice];
  const lugar = mundo.salas[sala].inimigos[indice];
  Object.assign(antigo, criarInimigo(antigo.id, lugar, mundo.regiao, sorte));
}

export function prenderNoChao(quem: Ponto, sala: DadosSala): void {
  quem.x = limitar(quem.x, 14, sala.largura - 14);
  quem.y = limitar(quem.y, sala.chaoTopo, sala.chaoBase);
}
