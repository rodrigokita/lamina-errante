import { ehLobo, INIMIGOS } from '../dados/inimigos';
import { ARENAS, ORDEM_SALAS, type IdSala, type Passagem } from '../dados/regioes';
import { premioDaCacada } from './arena';
import { ganharCopia } from './armas';
import type { Ponto } from './espaco';
import { acalmar, reviver, salaAtual, type Evento, type Inimigo, type Mundo, type Sorte } from './estado';

const MEIA_LARGURA = 14;
const MEIA_ALTURA = 30;

export function passagemAberta(mundo: Mundo, passagem: Passagem): boolean {
  return !passagem.exigeChefe || mundo.chefesVencidos.includes(passagem.exigeChefe);
}

export function verPassagens(mundo: Mundo, sorte: Sorte, eventos: Evento[]): void {
  const { heroi } = mundo;
  const passagem = salaAtual(mundo).passagens.find(
    (p) => Math.abs(heroi.x - p.x) <= MEIA_LARGURA && Math.abs(heroi.y - p.y) <= MEIA_ALTURA,
  );
  if (!passagem) {
    mundo.naPortaTrancada = false;
    return;
  }
  const aberta = passagemAberta(mundo, passagem);
  if (aberta && passagem.para) {
    heroi.x = passagem.para.x;
    heroi.y = passagem.para.y;
    entrarNaSala(mundo, passagem.para.sala, sorte, eventos);
    return;
  }
  if (mundo.naPortaTrancada) return;
  mundo.naPortaTrancada = true;
  eventos.push({ tipo: 'portaTrancada', motivo: aberta ? null : (passagem.motivo ?? null) });
}

export function entrarNaSala(mundo: Mundo, sala: IdSala, sorte: Sorte, eventos: Evento[]): void {
  mundo.inimigos[mundo.sala].forEach(acalmar);
  if (!ARENAS.includes(sala)) sairDaArena(mundo, eventos);
  mundo.sala = sala;
  mundo.naPortaTrancada = false;
  mundo.pertoDe = null;
  // Lobo vencido não volta: sai da lista enquanto ninguém está olhando.
  mundo.inimigos[sala] = mundo.inimigos[sala].filter((i) => !ehLobo(i.especie) || i.estado !== 'morto');
  mundo.inimigos[sala].forEach((inimigo, i) => {
    if (inimigo.estado === 'morto' && mundo.agora >= inimigo.voltaEm) reviver(mundo, sala, i, sorte);
  });
  const primeiraVez = !ARENAS.includes(sala) && !mundo.salasVisitadas.includes(sala);
  if (primeiraVez) mundo.salasVisitadas.push(sala);
  eventos.push({ tipo: 'mudouSala', sala, primeiraVez });
}

/** Por tempo, queda ou porta: todo jeito de sair da Caçada conta os pontos aqui. */
function sairDaArena(mundo: Mundo, eventos: Evento[]): void {
  const { arena } = mundo;
  mundo.arena = null;
  if (arena?.tipo !== 'cacada') return;
  const { pontos, andar: dia } = arena;
  const recorde = pontos > mundo.recordes[dia];
  if (recorde) mundo.recordes[dia] = pontos;
  const premio = premioDaCacada(mundo, pontos);
  for (let i = 0; i < premio.copias; i++) ganharCopia(mundo.heroi, premio.arma);
  eventos.push({ tipo: 'cacadaFim', pontos, recorde, ...premio });
}

/** Santuários para onde dá para viajar pelo mapa. Abre ao vencer o chefe da Região 2. */
export function destinos(mundo: Mundo): IdSala[] {
  if (!mundo.chefesVencidos.includes('brejeiro') || mundo.heroi.caido > 0 || mundo.arena) return [];
  return ORDEM_SALAS.filter((id) => mundo.salas[id].santuario && mundo.salasVisitadas.includes(id));
}

export function viajar(mundo: Mundo, sala: IdSala, sorte: Sorte, eventos: Evento[]): boolean {
  if (!destinos(mundo).includes(sala)) return false;
  Object.assign(mundo.heroi, mundo.salas[sala].santuario);
  entrarNaSala(mundo, sala, sorte, eventos);
  return true;
}

export interface Bandeira extends Ponto {
  /** Segundos até o primeiro do grupo voltar. */
  falta: number;
}

/** Uma bandeira por grupo em que todos caíram. Plantas não contam. */
export function bandeiras(mundo: Mundo, sala: IdSala): Bandeira[] {
  if (ARENAS.includes(sala)) return [];
  const grupos = new Map<string, Inimigo[]>();
  for (const inimigo of mundo.inimigos[sala]) {
    if (INIMIGOS[inimigo.especie].comportamento === 'planta' || ehLobo(inimigo.especie)) continue;
    const chave = inimigo.grupo ?? inimigo.id;
    grupos.set(chave, [...(grupos.get(chave) ?? []), inimigo]);
  }
  return [...grupos.values()]
    .filter((g) => g.every((i) => i.estado === 'morto'))
    .map((g) => ({
      x: g.reduce((s, i) => s + i.casa.x, 0) / g.length,
      y: g.reduce((s, i) => s + i.casa.y, 0) / g.length,
      falta: Math.max(0, Math.min(...g.map((i) => i.voltaEm)) - mundo.agora),
    }));
}
