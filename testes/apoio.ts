import { SALAS, type DadosSala, type IdSala, type LugarInimigo } from '../src/dados/regioes';
import { criarMundo, type Evento, type Mundo } from '../src/sistemas/estado';
import { atualizar } from '../src/sistemas/mundo';

export const PARADO = { x: 0, y: 0 };
export const PASSO = 1 / 60;
/** Sempre dá prêmio de dano aos inimigos e nunca dá crítico. */
export const semCritico = () => 0.4;

/** Tempo para um golpe da mão, de qualquer formato, chegar no inimigo. */
export const UM_GOLPE = 0.25;

/** Mundo com a sala 1-1 só com estes inimigos. */
export function mundoCom(inimigos: LugarInimigo[]): Mundo {
  const salas: Record<IdSala, DadosSala> = { ...SALAS, '1-1': { ...SALAS['1-1'], inimigos } };
  return criarMundo(1000, semCritico, salas);
}

export function rodar(mundo: Mundo, segundos: number, direcao = PARADO, sorte = semCritico): Evento[] {
  const eventos: Evento[] = [];
  for (let t = 0; t < segundos; t += PASSO) eventos.push(...atualizar(mundo, direcao, PASSO, sorte));
  return eventos;
}
