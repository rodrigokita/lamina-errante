/** Onde se consegue cada espada e cada peça: sai das salas, da Torre e da Caçada, nunca de uma lista à parte. */
import { GUARDAS, NOITES } from './arenas';
import { ARMAS, type IdArma } from './armas';
import { ARMA_DA_FORJA } from './missoes';
import { PECAS, type IdPeca } from './pecas';
import { ORDEM_SALAS, SALAS } from './regioes';

const ehPeca = (id: IdArma | IdPeca): id is IdPeca => id in PECAS;

export function ondeCai(id: IdArma | IdPeca): string[] {
  const lugares: string[] = ORDEM_SALAS.filter((sala) => SALAS[sala].inimigos.some((i) => i.arma === id || i.peca === id));
  if (Object.values(GUARDAS).some((g) => g.arma === id || g.peca === id)) lugares.push('Torre');
  if (id === ARMA_DA_FORJA) lugares.push('Forja');
  if (!ehPeca(id) && ARMAS[id].raridade === 'mitico' && NOITES.some((n) => n.mitica === id || n.depois === id)) lugares.push('Caçada Sombria');
  return lugares;
}

/** "5-2 e 5-3", "4-4, 5-1 e 5-2". */
export function listar(lugares: string[]): string {
  return lugares.length < 2 ? (lugares[0] ?? '') : `${lugares.slice(0, -1).join(', ')} e ${lugares[lugares.length - 1]}`;
}
