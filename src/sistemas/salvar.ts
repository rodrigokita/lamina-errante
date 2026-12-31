/** Transforma o jogo em texto e de volta. Quem grava no aparelho é `armazem.ts`. */
import { ARMAS, ESPACOS_DE_ARMA, EVOLUCAO, type IdArma } from '../dados/armas';
import { ATRIBUTOS_INICIAIS } from '../dados/balanceamento';
import { ehLobo, INIMIGOS, type IdInimigo } from '../dados/inimigos';
import { METAS, NOITES, TORRE } from '../dados/arenas';
import { ARENAS, LAMPIOES, ORDEM_SALAS, SALAS, santuarioDe, type IdSala } from '../dados/regioes';
import { MATERIAIS, RASTROS, type IdRastro } from '../dados/missoes';
import { CAMINHOS, type IdCaminho } from '../dados/livro';
import { PECAS, type IdPeca, type LugarPeca } from '../dados/pecas';
import type { Atributos, PorTipo } from '../dados/tipos';
import { absorver } from './absorcao';
import { converterForca } from './escala';
import { vidaMaxima } from './livro';
import { porLobo } from './missoes';
import { criarMundo, espacoCom, prenderNoChao, salaAtual, type Mundo, type Rastro, type Sorte } from './estado';

/** A versão 1 não tinha estrelas nem espaços presos; a 2, missões, livro e elmos; a 3, Torre, Caçada e couraças;
 * a 4, a segunda caçada de Kiba e a forja; a 5, os baús; a 6, metas da Caçada, que contava pontos e passou a contar etapas; até a 7 os números cresciam muito mais depressa. */
export const VERSAO = 8;
const PREFIXO = 'LAMINA';

export interface Salvamento {
  versao: number;
  salvoEm: number;
  jogado: number;
  introVista: boolean;
  sala: IdSala;
  x: number;
  y: number;
  vida: number;
  atributos: Atributos;
  armas: Partial<Record<IdArma, number>>;
  /** Um item por espaço aberto. */
  espacos: (IdArma | null)[];
  estrelas: Partial<Record<IdArma, number>>;
  /** Espaços que a melhor combinação não troca. */
  fixos: boolean[];
  chefesVencidos: IdInimigo[];
  salasVisitadas: IdSala[];
  baus: IdSala[];
  /** Quem está morto e quando volta. */
  mortos: Record<string, number>;
  lobos: Mundo['lobos'];
  sombras: Mundo['sombras'];
  forja: Mundo['forja'];
  tinta: number;
  tintaRara: boolean;
  livro: Mundo['livro'];
  tecnicas: Record<IdCaminho, number>;
  pecas: Partial<Record<IdPeca, number>>;
  cabeca: IdPeca | null;
  cabecaAberta: boolean;
  corpo: IdPeca | null;
  corpoAberto: boolean;
  luzes: Mundo['luzes'];
  tomo: Mundo['tomo'];
  torre: Mundo['torre'];
  recordes: number[];
  metas: number[];
}

export function guardar(mundo: Mundo, introVista: boolean): Salvamento {
  const { heroi } = mundo;
  // Fechar o jogo dentro da Torre ou da Caçada abre de novo na porta.
  const caido = heroi.caido > 0 || ARENAS.includes(mundo.sala);
  const santuario = santuarioDe(mundo.sala);
  const mortos: Record<string, number> = {};
  for (const inimigo of ORDEM_SALAS.flatMap((s) => mundo.inimigos[s])) {
    if (inimigo.estado === 'morto' && !ehLobo(inimigo.especie)) mortos[inimigo.id] = inimigo.voltaEm;
  }
  return {
    versao: VERSAO,
    salvoEm: mundo.agora,
    jogado: mundo.jogado,
    introVista,
    // Fechou o jogo caído: abre de novo já no santuário.
    sala: caido ? santuario.sala : mundo.sala,
    x: caido ? santuario.x : heroi.x,
    y: caido ? santuario.y : heroi.y,
    vida: caido ? vidaMaxima(heroi) : heroi.vida,
    atributos: structuredClone(heroi.atributos),
    armas: { ...heroi.armas },
    espacos: heroi.espacos.map((e) => e.arma),
    estrelas: { ...heroi.estrelas },
    fixos: heroi.espacos.map((e) => e.fixo),
    chefesVencidos: [...mundo.chefesVencidos],
    salasVisitadas: [...mundo.salasVisitadas],
    baus: [...mundo.baus],
    mortos,
    lobos: { ...mundo.lobos },
    sombras: { ...mundo.sombras },
    forja: structuredClone(mundo.forja),
    tinta: mundo.tinta,
    tintaRara: mundo.tintaRara,
    livro: mundo.livro,
    tecnicas: { ...heroi.tecnicas },
    pecas: { ...heroi.pecas },
    cabeca: heroi.cabeca,
    cabecaAberta: heroi.cabecaAberta,
    corpo: heroi.corpo,
    corpoAberto: heroi.corpoAberto,
    luzes: structuredClone(mundo.luzes),
    tomo: mundo.tomo,
    torre: { ...mundo.torre },
    recordes: [...mundo.recordes],
    metas: [...mundo.metas],
  };
}

export function restaurar(salvo: Salvamento, agora: number, sorte: Sorte): Mundo {
  const mundo = criarMundo(agora, sorte);
  const { heroi } = mundo;
  mundo.sala = salvo.sala;
  mundo.jogado = salvo.jogado;
  mundo.chefesVencidos = [...salvo.chefesVencidos];
  mundo.salasVisitadas = [...salvo.salasVisitadas];
  mundo.baus = [...salvo.baus];
  heroi.x = salvo.x;
  heroi.y = salvo.y;
  prenderNoChao(heroi, salaAtual(mundo));
  heroi.atributos = structuredClone(salvo.atributos);
  heroi.tecnicas = { ...salvo.tecnicas };
  heroi.vida = Math.min(salvo.vida, vidaMaxima(heroi));
  heroi.pecas = { ...salvo.pecas };
  heroi.cabeca = salvo.cabeca;
  heroi.cabecaAberta = salvo.cabecaAberta;
  heroi.corpo = salvo.corpo;
  heroi.corpoAberto = salvo.corpoAberto;
  mundo.luzes = structuredClone(salvo.luzes);
  mundo.tomo = salvo.tomo;
  mundo.torre = { ...salvo.torre };
  mundo.recordes = [...salvo.recordes];
  mundo.metas = [...salvo.metas];
  mundo.lobos = { ...salvo.lobos };
  mundo.sombras = { ...salvo.sombras };
  mundo.forja = structuredClone(salvo.forja);
  mundo.tinta = salvo.tinta;
  mundo.tintaRara = salvo.tintaRara;
  mundo.livro = salvo.livro;
  porLobo(mundo, 'lobos', sorte);
  porLobo(mundo, 'sombras', sorte);
  heroi.armas = { ...salvo.armas };
  heroi.estrelas = { ...salvo.estrelas };
  heroi.espacos = salvo.espacos.map((arma, i) => espacoCom(arma, salvo.fixos[i]));
  for (const inimigo of Object.values(mundo.inimigos).flat()) {
    const voltaEm = salvo.mortos[inimigo.id];
    if (voltaEm === undefined || voltaEm <= agora) continue;
    inimigo.estado = 'morto';
    // Se o relógio do celular andou para trás, ninguém demora mais que o normal.
    inimigo.voltaEm = Math.min(voltaEm, agora + INIMIGOS[inimigo.especie].retorno);
  }
  return mundo;
}

/** Confere tudo antes de aceitar. Devolve nulo se o progresso não servir. */
export function conferir(bruto: unknown): Salvamento | null {
  if (!objeto(bruto)) return null;
  if (!Number.isInteger(bruto.versao) || (bruto.versao as number) < 1 || (bruto.versao as number) > VERSAO) return null;

  let atributos = lerAtributos(bruto.atributos);
  const { armas, espacos, sala, mortos } = bruto;
  if (!atributos || !objeto(armas) || !Array.isArray(espacos) || !objeto(mortos)) return null;
  if (!ehSala(sala) || !positivo(bruto.x) || !positivo(bruto.y)) return null;
  if (!positivo(bruto.vida) || bruto.vida === 0 || !positivo(bruto.salvoEm) || !positivo(bruto.jogado)) return null;

  const armasCertas: Salvamento['armas'] = {};
  for (const [id, copias] of Object.entries(armas)) {
    if (ehArma(id) && Number.isInteger(copias) && (copias as number) > 0) armasCertas[id] = copias as number;
  }
  if (espacos.length < 1 || espacos.length > ESPACOS_DE_ARMA.length) return null;
  const espacosCertos = espacos.map((id, i) =>
    ehArma(id) && armasCertas[id] && espacos.indexOf(id) === i ? id : null,
  );
  if (espacosCertos.every((e) => e === null)) return null;

  const estrelas: Salvamento['estrelas'] = {};
  if (objeto(bruto.estrelas)) {
    for (const [id, n] of Object.entries(bruto.estrelas)) {
      if (ehArma(id) && armasCertas[id] && positivo(n) && n > 0) estrelas[id] = Math.min(Math.floor(n), EVOLUCAO.maximo);
    }
  }
  const fixos = lista(bruto.fixos);
  const chefesVencidos = lista(bruto.chefesVencidos).filter(ehInimigo);

  const pecas: Salvamento['pecas'] = {};
  if (objeto(bruto.pecas)) {
    for (const [id, n] of Object.entries(bruto.pecas)) if (ehPeca(id) && positivo(n) && n >= 1) pecas[id] = Math.floor(n);
  }
  const cabecaAberta = chefesVencidos.includes('tecela');
  const corpoAberto = chefesVencidos.includes('ogro');
  const vestida = (v: unknown, lugar: LugarPeca) => (ehPeca(v) && pecas[v] && PECAS[v].lugar === lugar ? v : null);
  const torre = objeto(bruto.torre) ? bruto.torre : {};
  // Até a versão 6 o recorde era em pontos: não dá para comparar com etapas.
  const daCacada = (v: unknown, maximo: number) => {
    const lidos = (bruto.versao as number) < 7 ? [] : lista(v);
    return NOITES.map((_, dia) => (positivo(lidos[dia]) ? Math.min(maximo, Math.floor(lidos[dia])) : 0));
  };
  const tecnicas = { lamina: 0, sangue: 0, vento: 0 };
  if (objeto(bruto.tecnicas)) {
    for (const id of Object.keys(tecnicas) as IdCaminho[]) {
      const n = bruto.tecnicas[id];
      if (positivo(n)) tecnicas[id] = Math.min(Math.floor(n), CAMINHOS[id].tecnicas.length);
    }
  }

  if ((bruto.versao as number) < 8) atributos = converterForca(atributos);
  const lobos = lerRastro(bruto.lobos, 'lobos');
  // Antes da versão 5 os lobos não davam prêmio por etapa: quem já caçou recebe agora.
  if ((bruto.versao as number) < 5) {
    for (const { premio } of RASTROS.lobos.etapas.slice(0, lobos.vencidos)) atributos = absorver(atributos, premio);
  }

  return {
    versao: VERSAO,
    salvoEm: bruto.salvoEm,
    jogado: bruto.jogado,
    introVista: bruto.introVista === true,
    sala,
    x: bruto.x,
    y: bruto.y,
    vida: bruto.vida,
    atributos,
    armas: armasCertas,
    espacos: espacosCertos,
    estrelas,
    fixos: espacosCertos.map((arma, i) => arma !== null && fixos[i] === true),
    chefesVencidos,
    salasVisitadas: lista(bruto.salasVisitadas).filter(ehSala),
    baus: [...new Set(lista(bruto.baus).filter(ehSala))].filter((s) => SALAS[s].bau),
    mortos: Object.fromEntries(
      Object.entries(mortos).filter((par): par is [string, number] => positivo(par[1])),
    ),
    lobos,
    sombras: lerRastro(bruto.sombras, 'sombras'),
    forja: lerForja(bruto.forja),
    tinta: positivo(bruto.tinta) ? bruto.tinta : 0,
    tintaRara: bruto.tintaRara === true,
    livro: bruto.livro === 'restaurado' || bruto.livro === 'apagado' ? bruto.livro : 'desconhecido',
    tecnicas,
    pecas,
    cabeca: cabecaAberta ? vestida(bruto.cabeca, 'cabeca') : null,
    cabecaAberta,
    corpo: corpoAberto ? vestida(bruto.corpo, 'corpo') : null,
    corpoAberto,
    luzes: lerLuzes(bruto.luzes),
    tomo: bruto.tomo === 'ensinou' || bruto.tomo === 'cacada' ? bruto.tomo : 'nova',
    torre: { andar: positivo(torre.andar) ? Math.min(TORRE.andares, Math.floor(torre.andar)) : 0, vista: torre.vista === true },
    recordes: daCacada(bruto.recordes, Infinity),
    metas: daCacada(bruto.metas, METAS.length),
  };
}

/** Uma caçada ativa sem lobo à solta não teria como acabar: nesse caso volta ao começo. */
function lerRastro(bruto: unknown, rastro: IdRastro): Rastro {
  const { salas, etapas } = RASTROS[rastro];
  const nova: Rastro = { estado: 'nova', vencidos: 0, sala: null };
  if (!objeto(bruto) || !positivo(bruto.vencidos)) return nova;
  const { estado, vencidos, sala } = bruto;
  if (estado === 'pronta' || estado === 'feita') return { estado, vencidos: etapas.length, sala: null };
  if (estado !== 'ativa' || !ehSala(sala) || !salas.includes(sala) || vencidos >= etapas.length) return nova;
  return { estado, vencidos: Math.floor(vencidos), sala };
}

function lerForja(bruto: unknown): Mundo['forja'] {
  if (!objeto(bruto)) return { estado: 'nova', entregues: [] };
  const todos = MATERIAIS.map((m) => m.id);
  if (bruto.estado === 'feita') return { estado: 'feita', entregues: todos };
  if (bruto.estado !== 'ativa') return { estado: 'nova', entregues: [] };
  return { estado: 'ativa', entregues: todos.filter((id) => lista(bruto.entregues).includes(id)) };
}

function lerLuzes(bruto: unknown): Mundo['luzes'] {
  if (!objeto(bruto)) return { estado: 'nova', acesos: [] };
  const acesos = LAMPIOES.map((_, i) => i).filter((i) => lista(bruto.acesos).includes(i));
  const { estado } = bruto;
  if (estado === 'pronta' || estado === 'feita') return { estado, acesos: LAMPIOES.map((_, i) => i) };
  if (estado !== 'ativa') return { estado: 'nova', acesos: [] };
  return { estado: acesos.length === LAMPIOES.length ? 'pronta' : 'ativa', acesos };
}

/** Texto para copiar e colar em outro aparelho. */
export function paraCodigo(salvo: Salvamento): string {
  const texto = btoa(JSON.stringify(salvo));
  return `${PREFIXO}.${soma(texto)}.${texto}`;
}

export function deCodigo(codigo: string): Salvamento | null {
  // Aplicativos de mensagem costumam quebrar linhas.
  const [prefixo, conta, texto] = codigo.replace(/\s+/g, '').split('.');
  if (prefixo !== PREFIXO || !texto || conta !== soma(texto)) return null;
  try {
    return conferir(JSON.parse(atob(texto)));
  } catch {
    return null;
  }
}

/** Pega código copiado pela metade. Não serve contra trapaça. */
function soma(texto: string): string {
  let total = 7;
  for (let i = 0; i < texto.length; i++) total = (total * 31 + texto.charCodeAt(i)) >>> 0;
  return total.toString(36);
}

function lerAtributos(bruto: unknown): Atributos | null {
  if (!objeto(bruto)) return null;
  const dano = lerPorTipo(bruto.dano);
  const defesa = lerPorTipo(bruto.defesa);
  if (!dano || !defesa || !positivo(bruto.vida) || !positivo(bruto.regeneracao)) return null;
  if (bruto.vida < ATRIBUTOS_INICIAIS.vida) return null;
  return { vida: bruto.vida, regeneracao: bruto.regeneracao, dano, defesa };
}

function lerPorTipo(bruto: unknown): PorTipo | null {
  if (!objeto(bruto)) return null;
  const { corte, perfuracao, impacto } = bruto;
  return positivo(corte) && positivo(perfuracao) && positivo(impacto) ? { corte, perfuracao, impacto } : null;
}

const objeto = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const positivo = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const lista = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const ehSala = (v: unknown): v is IdSala => ORDEM_SALAS.includes(v as IdSala);
const ehArma = (v: unknown): v is IdArma => typeof v === 'string' && Object.hasOwn(ARMAS, v);
const ehPeca = (v: unknown): v is IdPeca => typeof v === 'string' && Object.hasOwn(PECAS, v);
const ehInimigo = (v: unknown): v is IdInimigo => typeof v === 'string' && Object.hasOwn(INIMIGOS, v);
