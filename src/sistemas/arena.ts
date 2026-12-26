/** Torre e Caçada Sombria. A saída das duas passa por `entrarNaSala`, em mapa.ts. */
import { andarDaTorre, ARMA_DA_CACADA, CACADA, REGRAS, TORRE, type Regra } from '../dados/arenas';
import type { IdArma } from '../dados/armas';
import { ARMA_DA_FORJA } from '../dados/missoes';
import type { IdInimigo } from '../dados/inimigos';
import { REGIOES, santuarioDe, type DadosRegiao, type IdRegiao, type LugarInimigo } from '../dados/regioes';
import { abrirEspaco } from './armas';
import { distancia } from './espaco';
import { criarInimigo, inimigosAqui, salaAtual, type Evento, type Mundo, type Sorte } from './estado';
import { vidaMaxima } from './livro';
import { entrarNaSala } from './mapa';

export interface Arena {
  tipo: 'torre' | 'cacada';
  /** Força, fraqueza e prêmios deste andar ou desta noite. */
  regiao: DadosRegiao;
  andar: number;
  /** Torre: até subir. Caçada: até acabar. */
  resta: number;
  pontos: number;
  regra: Regra | null;
}

export function torreAberta(mundo: Mundo): boolean {
  return TORRE.chefes.every((c) => mundo.chefesVencidos.includes(c));
}

export function torreVencida(mundo: Mundo): boolean {
  return mundo.torre.andar >= TORRE.andares;
}

/** Rubro só cai com a lâmina da forja: sem ela, a escada do último andar não abre. */
export function topoTrancado(mundo: Mundo): boolean {
  return mundo.torre.andar === TORRE.andares - 1 && mundo.forja.estado !== 'feita';
}

/** Continua do andar seguinte ao mais alto já vencido. */
export function entrarNaTorre(mundo: Mundo, sorte: Sorte, eventos: Evento[]): boolean {
  if (!torreAberta(mundo) || torreVencida(mundo) || topoTrancado(mundo) || mundo.heroi.caido > 0) return false;
  subir(mundo, sorte, eventos);
  return true;
}

function subir(mundo: Mundo, sorte: Sorte, eventos: Evento[]): void {
  const andar = mundo.torre.andar + 1;
  const { regiao, lugares } = andarDaTorre(andar);
  mundo.arena = { tipo: 'torre', regiao, andar, resta: TORRE.subida, pontos: 0, regra: null };
  mundo.inimigos.torre = lugares.map((lugar, i) => semRetorno(criarInimigo(`torre#${i}`, lugar, regiao, sorte)));
  chegar(mundo);
  entrarNaSala(mundo, 'torre', sorte, eventos);
}

/** Entra pela esquerda, com a vida cheia. */
function chegar({ heroi }: Mundo): void {
  Object.assign(heroi, { x: 62, y: 300, lado: 1, vida: vidaMaxima(heroi) });
}

function semRetorno<T extends { voltaEm: number }>(inimigo: T): T {
  inimigo.voltaEm = Infinity;
  return inimigo;
}

/** A última região vencida: quem trava em um chefe encontra aqui demônios ao seu alcance. */
export function regiaoDaCacada({ chefesVencidos }: Mundo): IdRegiao {
  return Math.max(1, TORRE.chefes.filter((c) => chefesVencidos.includes(c)).length) as IdRegiao;
}

export function cacadaAberta(mundo: Mundo): boolean {
  return mundo.chefesVencidos.includes('capitao');
}

/** Dia da semana no relógio do aparelho. */
export function diaDaCacada(mundo: Mundo): number {
  return new Date(mundo.agora * 1000).getDay();
}

export function premioDaCacada(mundo: Mundo, pontos: number): { arma: IdArma; copias: number } {
  const copias = Math.min(CACADA.maximoDeCopias, Math.floor(pontos / CACADA.pontosPorCopia));
  // Com a Torre vencida, só falta melhorar a arma da forja.
  const arma = torreVencida(mundo) && mundo.forja.estado === 'feita' ? ARMA_DA_FORJA : ARMA_DA_CACADA[regiaoDaCacada(mundo)]!;
  return { arma, copias };
}

export function entrarNaCacada(mundo: Mundo, dia: number, sorte: Sorte, eventos: Evento[]): boolean {
  if (!cacadaAberta(mundo) || mundo.heroi.caido > 0) return false;
  const onde = regiaoDaCacada(mundo);
  const base = REGIOES[onde];
  const regra = REGRAS[dia];
  // Depois da Região 6, a caçada cresce junto com a Torre.
  const forca = TORRE.cresce ** mundo.torre.andar;
  const regiao: DadosRegiao = {
    ...base,
    nome: 'Caçada Sombria',
    fraqueza: regra.fraqueza ?? base.fraqueza,
    vida: base.vida * CACADA.vida * (regra.vida ?? 1) * forca,
    ataque: base.ataque * CACADA.ataque * forca,
    danoAbsorvido: base.danoAbsorvido * CACADA.absorcao * forca,
    vidaAbsorvida: base.vidaAbsorvida * CACADA.absorcao * forca,
    // A força que a caçada dá é a que falta para o próximo chefe.
    tipoDanoAbsorvido: onde < 6 ? REGIOES[(onde + 1) as IdRegiao].tipoDanoAbsorvido : base.tipoDanoAbsorvido,
  };
  mundo.arena = { tipo: 'cacada', regiao, andar: dia, resta: CACADA.duracao, pontos: 0, regra };
  chegar(mundo);
  mundo.heroi.x = salaAtual({ ...mundo, sala: 'cacada' }).largura / 2;
  mundo.inimigos.cacada = CACADA.demonios.map((especie, i) => semRetorno(criarInimigo(`cacada#${i}`, lugarLonge(mundo, especie, sorte), regiao, sorte)));
  entrarNaSala(mundo, 'cacada', sorte, eventos);
  return true;
}

function lugarLonge(mundo: Mundo, especie: IdInimigo, sorte: Sorte): LugarInimigo {
  const { largura, chaoTopo, chaoBase } = mundo.salas.cacada;
  let lugar = { especie, x: 0, y: 0 };
  for (let i = 0; i < 12; i++) {
    lugar = { especie, x: Math.round(30 + sorte() * (largura - 60)), y: Math.round(chaoTopo + 10 + sorte() * (chaoBase - chaoTopo - 20)) };
    if (distancia(lugar, mundo.heroi) >= CACADA.longe) return lugar;
  }
  // Sem sorte nas tentativas: a ponta mais distante sempre serve.
  return { ...lugar, x: mundo.heroi.x > largura / 2 ? 30 : largura - 30 };
}

export function atualizarArena(mundo: Mundo, dt: number, sorte: Sorte, eventos: Evento[]): void {
  const { arena } = mundo;
  if (!arena || mundo.heroi.caido > 0) return;
  if (arena.tipo === 'torre') {
    if (inimigosAqui(mundo).some((i) => i.estado !== 'morto')) return;
    if (mundo.torre.andar < arena.andar) {
      // Vale na hora: fechar o jogo agora não perde o andar.
      mundo.torre.andar = arena.andar;
      if (torreVencida(mundo)) abrirEspaco(mundo);
      eventos.push({ tipo: 'andarVencido', andar: arena.andar });
      if (topoTrancado(mundo)) eventos.push({ tipo: 'topoTrancado' });
    }
    if (torreVencida(mundo) || topoTrancado(mundo)) return;
    arena.resta -= dt;
    if (arena.resta <= 0) subir(mundo, sorte, eventos);
    return;
  }
  arena.resta -= dt;
  if (arena.resta <= 0) {
    const volta = santuarioDe('cacada');
    Object.assign(mundo.heroi, { x: volta.x, y: volta.y, vida: vidaMaxima(mundo.heroi) });
    entrarNaSala(mundo, volta.sala, sorte, eventos);
    return;
  }
  const aperto = 2 ** ((CACADA.duracao - arena.resta) / CACADA.dobra);
  const { regiao } = arena;
  inimigosAqui(mundo).forEach((inimigo) => {
    if (inimigo.estado !== 'morto') return;
    // `voltaEm` nunca chega; o tempo parado conta por aqui.
    inimigo.tempo += dt;
    if (inimigo.tempo < CACADA.retorno) return;
    const maisForte = { ...regiao, vida: regiao.vida * aperto, ataque: regiao.ataque * Math.sqrt(aperto) };
    Object.assign(inimigo, semRetorno(criarInimigo(inimigo.id, lugarLonge(mundo, inimigo.especie, sorte), maisForte, sorte)));
  });
}
