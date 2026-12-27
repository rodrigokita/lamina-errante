/** O estado do jogo inteiro, sem nada de desenho. */
import type { IdArma } from '../dados/armas';
import type { IdCaminho } from '../dados/livro';
import type { IdPeca } from '../dados/pecas';
import { ATRIBUTOS_INICIAIS, FOLEGO } from '../dados/balanceamento';
import { INIMIGOS, porteDe, type IdInimigo, type Jeito } from '../dados/inimigos';
import {
  ARENAS,
  ORDEM_SALAS,
  REGIOES,
  SALA_INICIAL,
  SALAS,
  SANTUARIO,
  type DadosRegiao,
  type DadosSala,
  type IdPessoa,
  type IdSala,
  type LugarInimigo,
} from '../dados/regioes';
import type { IdMaterial, IdRastro } from '../dados/missoes';
import type { Atributos, Premio, Relacao, TipoDano } from '../dados/tipos';
import { sortearPremio } from './absorcao';
import type { Arena } from './arena';
import { limitar, type Ponto } from './espaco';
import type { Assunto } from './missoes';

export type EstadoInimigo =
  | 'parado'
  | 'perseguir'
  | 'preparar'
  | 'golpear'
  | 'descansar'
  | 'voltar'
  | 'morto';

/** Golpe com aviso no chão. */
export interface GolpeAvisado {
  jeito: Jeito;
  de: Ponto;
  /** Fim da faixa ou centro da área. */
  ate: Ponto;
  /** Outras áreas iguais, no golpe que cai em vários lugares. */
  outros: Ponto[];
  /** Raio da área ou meia largura da faixa. */
  raio: number;
  /** Duração do aviso, para a tela encher a área vermelha. */
  preparo: number;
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
  peca: IdPeca | null;
  estado: EstadoInimigo;
  /** Segundos que faltam para o estado atual acabar. */
  tempo: number;
  /** Momento do relógio em que volta, quando morto. */
  voltaEm: number;
  golpeAvisado: GolpeAvisado | null;
  /** Segundos de tontura que faltam. */
  tonto: number;
}

export interface EspacoArma {
  arma: IdArma | null;
  recarga: number;
  /** Segundos que já esperou, pronta e com alvo, a vez de bater. */
  fila: number;
  /** Preso pelo jogador: a melhor combinação não troca. */
  fixo: boolean;
  /** Habilidade Ritmo: ataques acumulados e segundos que faltam. */
  ritmo: { vezes: number; resta: number };
}

export type Dica = 'parado' | 'fraco' | 'tipo' | 'defesa' | 'chefe';

export interface Heroi {
  x: number;
  y: number;
  lado: 1 | -1;
  andando: boolean;
  vida: number;
  atributos: Atributos;
  /** Quantas cópias tem de cada arma. */
  armas: Partial<Record<IdArma, number>>;
  /** Estrelas de cada arma evoluída. */
  estrelas: Partial<Record<IdArma, number>>;
  /** Só os espaços já abertos. */
  espacos: EspacoArma[];
  /** Cópias de cada peça de defesa. */
  pecas: Partial<Record<IdPeca, number>>;
  cabeca: IdPeca | null;
  /** Abre ao vencer o chefe da Região 4. */
  cabecaAberta: boolean;
  corpo: IdPeca | null;
  /** Abre ao vencer o chefe da Região 5. */
  corpoAberto: boolean;
  /** Quantas técnicas aprendeu em cada caminho do livro. */
  tecnicas: Record<IdCaminho, number>;
  tempoRegeneracao: number;
  /** Segundos que faltam para renascer; 0 quando está de pé. */
  caido: number;
  /** Golpes levados nesta vida, para escolher a dica. */
  golpesParado: number;
  golpesAndando: number;
  /** Golpes dados nesta vida, e quantos o inimigo resistiu. */
  golpesDados: number;
  golpesResistidos: number;
}

export interface Rastro {
  estado: 'nova' | 'ativa' | 'pronta' | 'feita';
  vencidos: number;
  /** Onde está o lobo da vez. */
  sala: IdSala | null;
}

/** Revezamento das espadas: a da mão abre a luta e as outras vêm atrás, uma de cada vez. */
export interface Luta {
  aberta: boolean;
  /** Segundos sem ninguém ao alcance. */
  vazia: number;
  /** Segundos com alguém ao alcance sem a da mão ter aberto. */
  espera: number;
  /** Espaço que bateu por último, e há quantos segundos. */
  ultimo: number | null;
  desde: number;
  /** Lâminas a caminho do inimigo. */
  golpes: { arma: IdArma; alvo: Inimigo; falta: number }[];
}

export const semLuta = (): Luta => ({ aberta: false, vazia: 0, espera: 0, ultimo: null, desde: 0, golpes: [] });

export interface Mundo {
  salas: Record<IdSala, DadosSala>;
  sala: IdSala;
  heroi: Heroi;
  luta: Luta;
  inimigos: Record<IdSala, Inimigo[]>;
  /** Relógio de verdade, em segundos: o retorno conta com o jogo fechado. */
  agora: number;
  /** Segundos de jogo de verdade, para medir o ritmo. */
  jogado: number;
  chefesVencidos: IdInimigo[];
  salasVisitadas: IdSala[];
  /** Salas em que o baú já foi aberto. */
  baus: IdSala[];
  /** Evita repetir o aviso enquanto o herói fica na porta trancada. */
  naPortaTrancada: boolean;
  /** Com quem está conversando; evita repetir a conversa. */
  pertoDe: IdPessoa | null;
  /** Caçadas de Kiba, na Região 3 e na 4. */
  lobos: Rastro;
  sombras: Rastro;
  /** Forja de Dona Tomo: o que já foi entregue. */
  forja: { estado: 'nova' | 'ativa' | 'feita'; entregues: IdMaterial[] };
  /** Missão de Umi: quais lampiões já acendeu. */
  luzes: { estado: 'nova' | 'ativa' | 'pronta' | 'feita'; acesos: number[] };
  /** Dona Tomo já se apresentou e já contou da Caçada. */
  tomo: 'nova' | 'ensinou' | 'cacada';
  /** Andar mais alto já vencido, e se o Corujão já contou dela. */
  torre: { andar: number; vista: boolean };
  /** Melhor marca da Caçada em cada dia da semana. */
  recordes: number[];
  /** Só enquanto está dentro da Torre ou da Caçada. */
  arena: Arena | null;
  tinta: number;
  /** Já achou a Tinta Rara, que conserta o livro. */
  tintaRara: boolean;
  livro: 'desconhecido' | 'apagado' | 'restaurado';
}

export type Evento =
  | { tipo: 'ataque'; espaco: number; arma: IdArma; x: number; y: number; angulo: number; alvo: Inimigo; batida: number }
  | { tipo: 'golpe'; arma: IdArma; inimigo: number; x: number; y: number; dano: number; critico: boolean; relacao: Relacao; tipoDano: TipoDano }
  | { tipo: 'morte'; inimigo: number; x: number; y: number; premio: Premio | null; arma: IdArma | null; peca: IdPeca | null }
  | { tipo: 'chefeVencido'; especie: IdInimigo; primeiraVez: boolean }
  | { tipo: 'chefeGolpeou'; jeito: Jeito; especie: IdInimigo; lugares: Ponto[] }
  | { tipo: 'desviou'; quem: 'heroi' | 'inimigo'; x: number; y: number }
  | { tipo: 'conversou'; assunto: Assunto }
  | { tipo: 'loboVencido'; rastro: IdRastro; vencidos: number; premio: Premio }
  | { tipo: 'tintaRara' }
  | { tipo: 'bauAberto'; arma: IdArma; copias: number; tinta: number }
  | { tipo: 'lampiaoAceso'; qual: number; acesos: number }
  | { tipo: 'andarVencido'; andar: number }
  | { tipo: 'topoTrancado' }
  | { tipo: 'cacadaFim'; pontos: number; recorde: boolean; arma: IdArma; copias: number }
  | { tipo: 'inimigoGolpeou'; jeito: Jeito; especie: IdInimigo; de: Ponto; lugares: Ponto[] }
  | { tipo: 'curou'; valor: number }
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
): Mundo {
  const inimigos = {} as Record<IdSala, Inimigo[]>;
  for (const sala of ORDEM_SALAS) {
    inimigos[sala] = salas[sala].inimigos.map((lugar, i) =>
      criarInimigo(`${sala}#${i}`, lugar, REGIOES[salas[sala].regiao], sorte),
    );
  }
  for (const sala of ARENAS) inimigos[sala] = [];
  return {
    salas,
    sala: SALA_INICIAL,
    heroi: {
      ...SANTUARIO,
      lado: 1,
      andando: false,
      vida: ATRIBUTOS_INICIAIS.vida,
      atributos: structuredClone(ATRIBUTOS_INICIAIS),
      armas: { laminaCurvaComum: 1 },
      estrelas: {},
      espacos: [espacoCom('laminaCurvaComum')],
      pecas: {},
      cabeca: null,
      cabecaAberta: false,
      corpo: null,
      corpoAberto: false,
      tecnicas: { lamina: 0, sangue: 0, vento: 0 },
      tempoRegeneracao: 0,
      caido: 0,
      golpesParado: 0,
      golpesAndando: 0,
      golpesDados: 0,
      golpesResistidos: 0,
    },
    luta: semLuta(),
    inimigos,
    agora,
    jogado: 0,
    chefesVencidos: [],
    salasVisitadas: [SALA_INICIAL],
    baus: [],
    naPortaTrancada: false,
    pertoDe: null,
    lobos: { estado: 'nova', vencidos: 0, sala: null },
    sombras: { estado: 'nova', vencidos: 0, sala: null },
    forja: { estado: 'nova', entregues: [] },
    luzes: { estado: 'nova', acesos: [] },
    tomo: 'nova',
    torre: { andar: 0, vista: false },
    recordes: [0, 0, 0, 0, 0, 0, 0],
    arena: null,
    tinta: 0,
    tintaRara: false,
    livro: 'desconhecido',
  };
}

export function espacoCom(arma: IdArma | null, fixo = false): EspacoArma {
  return { arma, recarga: 0, fila: 0, fixo, ritmo: { vezes: 0, resta: 0 } };
}

export function criarInimigo(id: string, lugar: LugarInimigo, regiao: DadosRegiao, sorte: Sorte): Inimigo {
  const dados = INIMIGOS[lugar.especie];
  const vida = regiao.vida * dados.fatorVida * FOLEGO[porteDe(lugar.especie)];
  let premio: Premio | null = sortearPremio(regiao, dados.fatorAbsorcao, sorte(), dados.da);
  // O chefe sempre dá dano: a recompensa grande não depende de sorte.
  if (dados.comportamento === 'chefe') premio = sortearPremio(regiao, dados.fatorAbsorcao, 0, dados.da);
  else if (lugar.arma || lugar.peca) premio = null;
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
    peca: lugar.peca ?? null,
    estado: 'parado',
    tempo: 0,
    voltaEm: 0,
    golpeAvisado: null,
    tonto: 0,
  };
}

export function salaAtual(mundo: Mundo): DadosSala {
  return mundo.salas[mundo.sala];
}

export function regiaoDaSala(mundo: Mundo, sala: IdSala): DadosRegiao {
  if (mundo.arena && sala === mundo.sala) return mundo.arena.regiao;
  return REGIOES[mundo.salas[sala].regiao];
}

export function regiaoAtual(mundo: Mundo): DadosRegiao {
  return regiaoDaSala(mundo, mundo.sala);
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
  inimigo.golpeAvisado = null;
  inimigo.tonto = 0;
}

export function reviver(mundo: Mundo, sala: IdSala, indice: number, sorte: Sorte): void {
  const antigo = mundo.inimigos[sala][indice];
  const lugar = mundo.salas[sala].inimigos[indice];
  Object.assign(antigo, criarInimigo(antigo.id, lugar, REGIOES[mundo.salas[sala].regiao], sorte));
}

export function prenderNoChao(quem: Ponto, sala: DadosSala): void {
  quem.x = limitar(quem.x, 14, sala.largura - 14);
  quem.y = limitar(quem.y, sala.chaoTopo, sala.chaoBase);
}
