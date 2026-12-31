import { ehLobo, INIMIGOS, porteDe } from '../dados/inimigos';
import { ARENAS, ORDEM_SALAS, type IdSala, type Passagem } from '../dados/regioes';
import { TINTA_DO_BAU } from '../dados/ramais';
import { pagarMetas, premioDaCacada } from './arena';
import { ganharCopia } from './armas';
import { distancia, type Ponto } from './espaco';
import { acalmar, reviver, salaAtual, type Evento, type Inimigo, type Mundo, type Sorte } from './estado';

const MEIA_LARGURA = 14;
const MEIA_ALTURA = 30;
/** As passagens do fundo e da frente são largas e rasas. */
const MEIA_LARGURA_VERTICAL = 20;
const MEIA_ALTURA_VERTICAL = 8;
const ALCANCE_DO_BAU = 26;

export function passagemAberta(mundo: Mundo, passagem: Passagem): boolean {
  return !passagem.exigeChefe || mundo.chefesVencidos.includes(passagem.exigeChefe);
}

export function naPassagem(p: Passagem, { x, y }: Ponto): boolean {
  const [largura, altura] = p.vertical ? [MEIA_LARGURA_VERTICAL, MEIA_ALTURA_VERTICAL] : [MEIA_LARGURA, MEIA_ALTURA];
  return Math.abs(x - p.x) <= largura && Math.abs(y - p.y) <= altura;
}

export type EstadoDoBau = 'guardado' | 'pronto' | 'aberto';

export function estadoDoBau(mundo: Mundo, sala: IdSala = mundo.sala): EstadoDoBau {
  if (mundo.baus.includes(sala)) return 'aberto';
  // Só o mais forte da sala guarda o baú.
  const guarda = mundo.inimigos[sala].some((i) => i.estado !== 'morto' && porteDe(i.especie) === 'forte' && !ehLobo(i.especie));
  return guarda ? 'guardado' : 'pronto';
}

export function verBau(mundo: Mundo, eventos: Evento[]): void {
  const { bau } = salaAtual(mundo);
  if (!bau || distancia(mundo.heroi, bau) > ALCANCE_DO_BAU || estadoDoBau(mundo) !== 'pronto') return;
  mundo.baus.push(mundo.sala);
  mundo.tinta += TINTA_DO_BAU;
  for (let i = 0; i < bau.copias; i++) ganharCopia(mundo.heroi, bau.arma);
  eventos.push({ tipo: 'bauAberto', arma: bau.arma, copias: bau.copias, tinta: TINTA_DO_BAU });
}

/** Quem desvia de um golpe na beira da sala não pode sair dela sem querer: escada só vale andando para ela. */
function querEntrar({ vertical }: Passagem, { x, y }: Ponto): boolean {
  return !vertical || (vertical === 'sobe' ? -y : y) > Math.abs(x);
}

export function verPassagens(mundo: Mundo, direcao: Ponto, sorte: Sorte, eventos: Evento[]): void {
  const { heroi } = mundo;
  const passagem = salaAtual(mundo).passagens.find((p) => naPassagem(p, heroi) && querEntrar(p, direcao));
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
  mundo.luta.golpes = [];
  mundo.luta.mira = null;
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

/** Por tempo, queda ou porta: todo jeito de sair da Caçada conta as etapas aqui. */
function sairDaArena(mundo: Mundo, eventos: Evento[]): void {
  const { arena } = mundo;
  mundo.arena = null;
  if (arena?.tipo !== 'cacada') return;
  const { etapas, andar: dia } = arena;
  const caiu = arena.resta > 0;
  const recorde = etapas > mundo.recordes[dia];
  if (recorde) mundo.recordes[dia] = etapas;
  const premio = premioDaCacada(mundo, dia, etapas);
  const metas = pagarMetas(mundo, dia, etapas);
  for (const p of [premio, ...metas]) {
    if ('tinta' in p) mundo.tinta += p.tinta;
    else for (let i = 0; i < p.copias; i++) ganharCopia(mundo.heroi, p.arma);
  }
  eventos.push({ tipo: 'cacadaFim', dia, etapas, recorde, caiu, ...premio, metas });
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
  /** Segundos desde que o último do grupo caiu. */
  desde: number;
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
      desde: mundo.agora - Math.max(...g.map((i) => i.voltaEm - INIMIGOS[i.especie].retorno)),
    }));
}
