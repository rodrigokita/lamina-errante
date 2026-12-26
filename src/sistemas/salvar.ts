/** Transforma o jogo em texto e de volta. Quem grava no aparelho é `armazem.ts`. */
import { ARMAS, ESPACOS_DE_ARMA, EVOLUCAO, type IdArma } from '../dados/armas';
import { ATRIBUTOS_INICIAIS } from '../dados/balanceamento';
import { INIMIGOS, type IdInimigo } from '../dados/inimigos';
import { ORDEM_SALAS, santuarioDe, type IdSala } from '../dados/regioes';
import type { Atributos, PorTipo } from '../dados/tipos';
import { criarMundo, espacoCom, prenderNoChao, salaAtual, type Mundo, type Sorte } from './estado';

/** A versão 1 não tinha estrelas nem espaços presos. */
export const VERSAO = 2;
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
  /** Quem está morto e quando volta. */
  mortos: Record<string, number>;
}

export function guardar(mundo: Mundo, introVista: boolean): Salvamento {
  const { heroi } = mundo;
  const caido = heroi.caido > 0;
  const santuario = santuarioDe(mundo.sala);
  const mortos: Record<string, number> = {};
  for (const inimigo of Object.values(mundo.inimigos).flat()) {
    if (inimigo.estado === 'morto') mortos[inimigo.id] = inimigo.voltaEm;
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
    vida: caido ? heroi.atributos.vida : heroi.vida,
    atributos: structuredClone(heroi.atributos),
    armas: { ...heroi.armas },
    espacos: heroi.espacos.map((e) => e.arma),
    estrelas: { ...heroi.estrelas },
    fixos: heroi.espacos.map((e) => e.fixo),
    chefesVencidos: [...mundo.chefesVencidos],
    salasVisitadas: [...mundo.salasVisitadas],
    mortos,
  };
}

export function restaurar(salvo: Salvamento, agora: number, sorte: Sorte): Mundo {
  const mundo = criarMundo(agora, sorte);
  const { heroi } = mundo;
  mundo.sala = salvo.sala;
  mundo.jogado = salvo.jogado;
  mundo.chefesVencidos = [...salvo.chefesVencidos];
  mundo.salasVisitadas = [...salvo.salasVisitadas];
  heroi.x = salvo.x;
  heroi.y = salvo.y;
  prenderNoChao(heroi, salaAtual(mundo));
  heroi.atributos = structuredClone(salvo.atributos);
  heroi.vida = Math.min(salvo.vida, salvo.atributos.vida);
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
  if (bruto.versao !== 1 && bruto.versao !== VERSAO) return null;

  const atributos = lerAtributos(bruto.atributos);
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
    chefesVencidos: lista(bruto.chefesVencidos).filter(ehInimigo),
    salasVisitadas: lista(bruto.salasVisitadas).filter(ehSala),
    mortos: Object.fromEntries(
      Object.entries(mortos).filter((par): par is [string, number] => positivo(par[1])),
    ),
  };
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
const ehInimigo = (v: unknown): v is IdInimigo => typeof v === 'string' && Object.hasOwn(INIMIGOS, v);
