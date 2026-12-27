/** Torre e Caçada Sombria. A saída das duas passa por `entrarNaSala`, em mapa.ts. */
import { andarDaTorre, ARMA_DA_CACADA, CACADA, METAS, NOITES, PODER, TORRE, type Noite } from '../dados/arenas';
import type { IdArma } from '../dados/armas';
import type { IdInimigo } from '../dados/inimigos';
import { REGIOES, santuarioDe, type DadosRegiao, type IdRegiao, type LugarInimigo } from '../dados/regioes';
import type { TipoDano } from '../dados/tipos';
import { abrirEspaco, curar } from './armas';
import { distancia } from './espaco';
import { criarInimigo, inimigosAqui, salaAtual, type Evento, type Inimigo, type Mundo, type Sorte } from './estado';
import { vidaMaxima } from './livro';
import { entrarNaSala } from './mapa';

const TIPOS: TipoDano[] = ['corte', 'perfuracao', 'impacto'];

export interface Arena {
  tipo: 'torre' | 'cacada';
  /** Força, fraqueza e prêmios deste andar ou desta noite. */
  regiao: DadosRegiao;
  andar: number;
  /** Torre: até subir. Caçada: até acabar. */
  resta: number;
  /** Só da Caçada, daqui para baixo. */
  noite: Noite | null;
  /** Etapas vencidas. */
  etapas: number;
  /** O chefe da noite já chegou nesta etapa. */
  chefe: boolean;
  /** Falta chamar os demônios da próxima etapa. */
  leva: boolean;
  /** Segundos até a próxima leva ou o chefe. */
  pausa: number;
  /** Relógio do poder do chefe, e quantas vezes ele já chamou gente. */
  poder: number;
  chamou: number;
  veneno: { resta: number; dano: number; conta: number };
}

/** O que uma meta deu. */
export type PremioDaMeta = { arma: IdArma; copias: number } | { tinta: number };

const semNoite = () => ({ noite: null, etapas: 0, chefe: false, leva: false, pausa: CACADA.pausa, poder: 0, chamou: 0, veneno: { resta: 0, dano: 0, conta: 0 } });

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
  mundo.arena = { tipo: 'torre', regiao, andar, resta: TORRE.subida, ...semNoite() };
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

/** A noite de hoje e as de quem já caiu uma vez. */
export function noiteAberta(mundo: Mundo, dia: number): boolean {
  return dia === diaDaCacada(mundo) || mundo.recordes[dia] > 0;
}

/** A última meta só paga com a força do fim do jogo. */
export const miticaLiberada = (mundo: Mundo): boolean => torreAberta(mundo);

export function armaDaCacada(mundo: Mundo, dia: number): IdArma {
  // Com a Torre vencida, só faltam as míticas.
  return torreVencida(mundo) ? NOITES[dia].depois : ARMA_DA_CACADA[regiaoDaCacada(mundo)]!;
}

export function premioDaCacada(mundo: Mundo, dia: number, etapas: number): { arma: IdArma; copias: number } {
  const copias = Math.min(CACADA.maximoDeCopias, Math.floor(etapas / CACADA.etapasPorCopia));
  return { arma: armaDaCacada(mundo, dia), copias };
}

/** Metas que esta caçada alcançou e ainda não tinham pago. Marca como pagas. */
export function pagarMetas(mundo: Mundo, dia: number, etapas: number): PremioDaMeta[] {
  const premios: PremioDaMeta[] = [];
  for (let meta = METAS[mundo.metas[dia]]; meta && etapas >= meta.etapa; meta = METAS[mundo.metas[dia]]) {
    if ('mitica' in meta && !miticaLiberada(mundo)) break;
    premios.push('tinta' in meta ? { tinta: meta.tinta } : 'mitica' in meta ? { arma: NOITES[dia].mitica, copias: 1 } : { arma: ARMA_DA_CACADA[regiaoDaCacada(mundo)]!, copias: meta.copias });
    mundo.metas[dia]++;
  }
  return premios;
}

export function entrarNaCacada(mundo: Mundo, dia: number, sorte: Sorte, eventos: Evento[]): boolean {
  if (!cacadaAberta(mundo) || !noiteAberta(mundo, dia) || mundo.heroi.caido > 0) return false;
  const onde = regiaoDaCacada(mundo);
  const base = REGIOES[onde];
  const noite = NOITES[dia];
  // Depois da Região 6, a caçada cresce junto com a Torre.
  const forca = TORRE.cresce ** mundo.torre.andar;
  const absorcao = CACADA.absorcao * (noite.absorcao ?? 1) * forca;
  const regiao: DadosRegiao = {
    ...base,
    nome: 'Caçada Sombria',
    fraqueza: noite.fraqueza ?? base.fraqueza,
    vida: base.vida * CACADA.vida * (noite.vida ?? 1) * forca,
    ataque: base.ataque * CACADA.ataque * forca,
    danoAbsorvido: base.danoAbsorvido * absorcao,
    vidaAbsorvida: base.vidaAbsorvida * absorcao,
    // A força que a caçada dá é a que falta para o próximo chefe.
    tipoDanoAbsorvido: onde < 6 ? REGIOES[(onde + 1) as IdRegiao].tipoDanoAbsorvido : base.tipoDanoAbsorvido,
  };
  mundo.arena = { tipo: 'cacada', regiao, andar: dia, resta: CACADA.duracao, ...semNoite(), noite };
  chegar(mundo);
  mundo.heroi.x = salaAtual({ ...mundo, sala: 'cacada' }).largura / 2;
  // O chefe é sempre o primeiro da lista e espera caído até a vez dele.
  mundo.inimigos.cacada = [noite.chefe, ...CACADA.demonios].map((especie, i) => semRetorno(criarInimigo(`cacada#${i}`, lugarLonge(mundo, especie, sorte), regiao, sorte)));
  mundo.inimigos.cacada[0].estado = 'morto';
  entrarNaSala(mundo, 'cacada', sorte, eventos);
  return true;
}

/** Força dos inimigos na etapa em que a caçada está. */
export function forcaDaEtapa({ regiao, etapas }: Arena): DadosRegiao {
  const { vida, ataque, absorcao } = CACADA.cresce;
  return {
    ...regiao,
    vida: regiao.vida * vida ** etapas,
    ataque: regiao.ataque * ataque ** etapas,
    danoAbsorvido: regiao.danoAbsorvido * absorcao ** etapas,
    vidaAbsorvida: regiao.vidaAbsorvida * absorcao ** etapas,
  };
}

function chamar(mundo: Mundo, inimigo: Inimigo, sorte: Sorte): void {
  Object.assign(inimigo, semRetorno(criarInimigo(inimigo.id, lugarLonge(mundo, inimigo.especie, sorte), forcaDaEtapa(mundo.arena!), sorte)));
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
  envenenar(mundo, arena, dt, eventos);
  const [chefe, ...demonios] = inimigosAqui(mundo);
  if (chefe.estado !== 'morto') {
    usarPoder(mundo, arena, chefe, demonios, dt, sorte, eventos);
    return;
  }
  if (arena.chefe) {
    arena.chefe = false;
    arena.etapas++;
    arena.pausa = CACADA.pausa;
    arena.veneno.resta = 0;
    // Quem o chefe chamou some com ele.
    for (const d of demonios) if (d.estado !== 'morto') Object.assign(d, { estado: 'morto', golpeAvisado: null, tempo: 0 });
    curar(mundo.heroi, CACADA.folego, eventos);
    eventos.push({ tipo: 'etapaVencida', etapa: arena.etapas, x: chefe.x, y: chefe.y });
    return;
  }
  if (demonios.some((d) => d.estado !== 'morto')) return;
  arena.pausa -= dt;
  if (arena.pausa > 0) return;
  arena.pausa = CACADA.pausa;
  if (arena.leva) {
    arena.leva = false;
    demonios.forEach((d) => chamar(mundo, d, sorte));
    return;
  }
  chamar(mundo, chefe, sorte);
  Object.assign(arena, { chefe: true, poder: 0, chamou: 0, leva: true });
  if (arena.noite!.poder === 'casca') chefe.casca = chefe.vidaMaxima * PODER.casca.vida;
  eventos.push({ tipo: 'chefeDaNoite', especie: chefe.especie });
}

/** O veneno dói, mas não derruba. */
function envenenar({ heroi }: Mundo, { veneno }: Arena, dt: number, eventos: Evento[]): void {
  if (veneno.resta <= 0) return;
  veneno.resta -= dt;
  veneno.conta += dt;
  if (veneno.conta < 1) return;
  veneno.conta -= 1;
  heroi.vida = Math.max(1, heroi.vida - veneno.dano);
  eventos.push({ tipo: 'veneno', dano: veneno.dano });
}

function usarPoder(mundo: Mundo, arena: Arena, chefe: Inimigo, demonios: Inimigo[], dt: number, sorte: Sorte, eventos: Evento[]): void {
  const { poder } = arena.noite!;
  const { x, y } = chefe;
  const avisar = () => eventos.push({ tipo: 'poder', poder, x, y });
  arena.poder += dt;
  switch (poder) {
    case 'casca':
      if (chefe.casca > 0) arena.poder = 0;
      else if (arena.poder >= PODER.casca.volta) {
        chefe.casca = chefe.vidaMaxima * PODER.casca.vida;
        avisar();
      }
      break;
    case 'cura':
      chefe.vida = Math.min(chefe.vidaMaxima, chefe.vida + chefe.vidaMaxima * PODER.cura * dt);
      if (arena.poder >= 1.5 && chefe.vida < chefe.vidaMaxima) {
        arena.poder = 0;
        avisar();
      }
      break;
    case 'caras':
      if (arena.poder < PODER.caras) break;
      arena.poder = 0;
      arena.regiao.fraqueza = TIPOS[(TIPOS.indexOf(arena.regiao.fraqueza!) + 1) % TIPOS.length];
      avisar();
      break;
    case 'bando':
      if (chefe.vida > chefe.vidaMaxima * (PODER.bando.quando[arena.chamou] ?? 0)) break;
      arena.chamou++;
      demonios.filter((d) => d.estado === 'morto').slice(0, PODER.bando.quantos).forEach((d) => chamar(mundo, d, sorte));
      avisar();
      break;
  }
}

/** O golpe do chefe da noite pegou: rouba vida ou envenena. */
export function aoFerirNaCacada(mundo: Mundo, inimigo: Inimigo, dano: number, eventos: Evento[]): void {
  const { arena, heroi } = mundo;
  if (!arena?.chefe || inimigo.classe !== 'chefe' || dano <= 0) return;
  const { poder } = arena.noite!;
  if (poder === 'veneno') {
    const { parte, duracao } = PODER.veneno;
    if (arena.veneno.resta <= 0) arena.veneno.conta = 0;
    Object.assign(arena.veneno, { resta: duracao + 0.05, dano: dano * parte });
  }
  if (poder === 'roubo' && inimigo.vida < inimigo.vidaMaxima) {
    inimigo.vida = Math.min(inimigo.vidaMaxima, inimigo.vida + inimigo.vidaMaxima * PODER.roubo * Math.min(0.25, dano / vidaMaxima(heroi)));
    eventos.push({ tipo: 'poder', poder, x: inimigo.x, y: inimigo.y });
  }
}
