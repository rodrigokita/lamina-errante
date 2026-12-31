/** O estado do jogo inteiro, sem nada de desenho. */
import type { IdArma } from '../dados/armas';
import type { Poder } from '../dados/arenas';
import type { IdCaminho } from '../dados/livro';
import type { IdPeca } from '../dados/pecas';
import { ATRIBUTOS_INICIAIS, FOLEGO } from '../dados/balanceamento';
import { CHEFE, INIMIGOS, porteDe, RARO, type DadosInimigo, type IdInimigo, type Jeito } from '../dados/inimigos';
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
import type { Arena, PremioDaMeta } from './arena';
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

export type Classe = DadosInimigo['classe'] | 'raro';

export interface Inimigo {
  id: string;
  especie: IdInimigo;
  classe: Classe;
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
  /** Onde o herói estava no último golpe comum. */
  mira: Ponto;
  /** Segundos correndo atrás do herói sem alcançar. */
  atras: number;
  /** Segundos até o chefe poder soltar o especial. */
  especial: number;
  /** Segundos de tontura que faltam. */
  tonto: number;
  /** Casca que segura os golpes antes da vida. Só na Caçada. */
  casca: number;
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

export type Dica = 'fraco' | 'tipo' | 'defesa' | 'chefe';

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

/** Revezamento das espadas: a da mão abre a luta e as outras vêm atrás, cada uma no próprio ritmo. */
export interface Luta {
  aberta: boolean;
  /** Segundos sem ninguém ao alcance. */
  vazia: number;
  /** Segundos com alguém ao alcance sem a da mão ter aberto. */
  espera: number;
  /** Lâminas a caminho do inimigo. */
  golpes: { arma: IdArma; alvo: Inimigo; falta: number }[];
  /** Quem a espada da mão golpeou por último, e por quanto tempo ele ainda manda no lado para onde Ren olha. */
  mira: { alvo: Inimigo; resta: number } | null;
}

export const semLuta = (): Luta => ({ aberta: false, vazia: 0, espera: 0, golpes: [], mira: null });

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
  /** Por chefe da Caçada, na ordem dos dias: mais etapas vencidas, e quantas metas já pagaram. */
  recordes: number[];
  metas: number[];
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
  | { tipo: 'cacadaFim'; dia: number; etapas: number; recorde: boolean; caiu: boolean; arma: IdArma; copias: number; metas: PremioDaMeta[] }
  | { tipo: 'chefeDaNoite'; especie: IdInimigo }
  | { tipo: 'etapaVencida'; etapa: number; x: number; y: number }
  | { tipo: 'poder'; poder: Poder; /** Só da casca: fechou agora ou acabou de quebrar. */ quebrou?: boolean; x: number; y: number }
  | { tipo: 'veneno'; dano: number }
  | { tipo: 'inimigoGolpeou'; especie: IdInimigo; de: Ponto; ate: Ponto }
  | { tipo: 'curou'; valor: number }
  | { tipo: 'heroiFerido'; dano: number }
  | { tipo: 'heroiCaiu'; dica: Dica; /** Só contra chefe: parte da vida dele que faltou tirar. */ faltou?: number }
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
      criarInimigo(`${sala}#${i}`, lugar, REGIOES[salas[sala].regiao], sorte, true),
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
    metas: [0, 0, 0, 0, 0, 0, 0],
    arena: null,
    tinta: 0,
    tintaRara: false,
    livro: 'desconhecido',
  };
}

export function espacoCom(arma: IdArma | null, fixo = false): EspacoArma {
  return { arma, recarga: 0, fila: 0, fixo, ritmo: { vezes: 0, resta: 0 } };
}

/** `raros`: nas regiões, alguns inimigos normais nascem raros. Na Torre e na Caçada, não. */
export function criarInimigo(id: string, lugar: LugarInimigo, regiao: DadosRegiao, sorte: Sorte, raros = false): Inimigo {
  const dados = INIMIGOS[lugar.especie];
  const raro = raros && porteDe(lugar.especie) === 'comum' && sorte() < RARO.chance;
  const vida = regiao.vida * dados.fatorVida * FOLEGO[porteDe(lugar.especie)] * (raro ? RARO.vida : 1);
  const absorcao = dados.fatorAbsorcao * (raro ? RARO.absorcao : 1);
  // O chefe sempre dá dano: a recompensa grande não depende de sorte. O elite só dá o que carrega.
  const premio = lugar.arma || lugar.peca ? null : sortearPremio(regiao, absorcao, sorte(), dados.da);
  const doChefe = dados.classe === 'chefe' ? sortearPremio(regiao, absorcao, 0, dados.da) : null;
  return {
    id,
    especie: lugar.especie,
    classe: raro ? 'raro' : dados.classe,
    grupo: lugar.grupo ?? null,
    x: lugar.x,
    y: lugar.y,
    casa: { x: lugar.x, y: lugar.y },
    lado: -1,
    vida,
    vidaMaxima: vida,
    ataque: regiao.ataque * dados.fatorAtaque * (raro ? RARO.ataque : 1),
    premio: doChefe ?? premio,
    arma: lugar.arma ?? null,
    peca: lugar.peca ?? null,
    estado: 'parado',
    tempo: 0,
    voltaEm: 0,
    golpeAvisado: null,
    mira: { x: lugar.x, y: lugar.y },
    atras: 0,
    especial: CHEFE.espera,
    tonto: 0,
    casca: 0,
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

export const emLuta = ({ estado }: Inimigo): boolean => estado !== 'morto' && estado !== 'parado' && estado !== 'voltar';

/** Volta para casa com a vida cheia. */
export function acalmar(inimigo: Inimigo): void {
  if (inimigo.estado === 'morto') return;
  inimigo.x = inimigo.casa.x;
  inimigo.y = inimigo.casa.y;
  inimigo.vida = inimigo.vidaMaxima;
  inimigo.estado = 'parado';
  inimigo.tempo = 0;
  inimigo.golpeAvisado = null;
  inimigo.atras = 0;
  inimigo.especial = CHEFE.espera;
  inimigo.tonto = 0;
  inimigo.casca = 0;
}

export function reviver(mundo: Mundo, sala: IdSala, indice: number, sorte: Sorte): void {
  const antigo = mundo.inimigos[sala][indice];
  const lugar = mundo.salas[sala].inimigos[indice];
  Object.assign(antigo, criarInimigo(antigo.id, lugar, REGIOES[mundo.salas[sala].regiao], sorte, true));
}

export function prenderNoChao(quem: Ponto, sala: DadosSala): void {
  quem.x = limitar(quem.x, 14, sala.largura - 14);
  quem.y = limitar(quem.y, sala.chaoTopo, sala.chaoBase);
}
