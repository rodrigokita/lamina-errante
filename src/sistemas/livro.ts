import { CAMINHOS, custoDaTecnica, type Bonus, type IdCaminho } from '../dados/livro';
import { PECAS } from '../dados/pecas';
import type { TipoDano } from '../dados/tipos';
import { defesaTotal } from './combate';
import type { Heroi, Mundo } from './estado';

/** Soma das técnicas já aprendidas. */
export function bonus(heroi: Heroi, qual: keyof Bonus): number {
  let total = 0;
  for (const id of Object.keys(CAMINHOS) as IdCaminho[]) {
    for (const t of CAMINHOS[id].tecnicas.slice(0, heroi.tecnicas[id])) if (t.da === qual) total += t.valor;
  }
  return total;
}

export function vidaMaxima(heroi: Heroi): number {
  return heroi.atributos.vida * (1 + bonus(heroi, 'vida'));
}

/** Absorvida mais a do elmo, se for do mesmo tipo. */
export function defesaDoHeroi(heroi: Heroi, tipo: TipoDano): number {
  const { cabeca } = heroi;
  const doElmo = cabeca && PECAS[cabeca].tipo === tipo ? PECAS[cabeca].defesaPorCopia * (heroi.pecas[cabeca] ?? 0) : 0;
  return defesaTotal(heroi.atributos.defesa[tipo], [doElmo]);
}

/** Nulo quando o caminho já acabou. */
export function custoDoCaminho(heroi: Heroi, caminho: IdCaminho): number | null {
  const nivel = heroi.tecnicas[caminho];
  return nivel < CAMINHOS[caminho].tecnicas.length ? custoDaTecnica(nivel) : null;
}

export function aprender(mundo: Mundo, caminho: IdCaminho): boolean {
  const { heroi } = mundo;
  const custo = custoDoCaminho(heroi, caminho);
  if (mundo.livro !== 'restaurado' || custo === null || mundo.tinta < custo) return false;
  const antes = vidaMaxima(heroi);
  mundo.tinta -= custo;
  heroi.tecnicas[caminho]++;
  // Vida nova já vem cheia, como na absorção.
  if (heroi.caido <= 0) heroi.vida += vidaMaxima(heroi) - antes;
  return true;
}
