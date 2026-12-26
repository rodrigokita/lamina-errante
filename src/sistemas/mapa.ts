import { INIMIGOS } from '../dados/inimigos';
import type { IdSala, Passagem } from '../dados/regioes';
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
  mundo.sala = sala;
  mundo.naPortaTrancada = false;
  mundo.inimigos[sala].forEach((inimigo, i) => {
    if (inimigo.estado === 'morto' && mundo.agora >= inimigo.voltaEm) reviver(mundo, sala, i, sorte);
  });
  const primeiraVez = !mundo.salasVisitadas.includes(sala);
  if (primeiraVez) mundo.salasVisitadas.push(sala);
  eventos.push({ tipo: 'mudouSala', sala, primeiraVez });
}

export interface Bandeira extends Ponto {
  /** Segundos até o primeiro do grupo voltar. */
  falta: number;
}

/** Uma bandeira por grupo em que todos caíram. Plantas não contam. */
export function bandeiras(mundo: Mundo, sala: IdSala): Bandeira[] {
  const grupos = new Map<string, Inimigo[]>();
  for (const inimigo of mundo.inimigos[sala]) {
    if (INIMIGOS[inimigo.especie].comportamento === 'planta') continue;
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
