import { describe, expect, it } from 'vitest';
import { ARMAS, type IdArma } from '../src/dados/armas';
import { listar, ondeCai } from '../src/dados/ondeCai';
import { PECAS, type IdPeca } from '../src/dados/pecas';
import { criarTeste } from '../src/sistemas/teste';

describe('onde cada coisa aparece', () => {
  it('toda espada e toda peça tem pelo menos um lugar no jogo', () => {
    for (const id of [...Object.keys(ARMAS), ...Object.keys(PECAS)] as (IdArma | IdPeca)[]) expect(ondeCai(id), id).not.toEqual([]);
  });

  it('as armaduras chegam aos poucos: a primeira na Região 4 e a última na Torre', () => {
    const primeiras = (Object.keys(PECAS) as IdPeca[]).map((id) => ondeCai(id)[0]);
    expect(primeiras.map((l) => l[0])).toEqual(['4', '5', '5', '6', '6', '6', 'T']);
    expect(primeiras.at(-1)).toBe('Torre');
  });

  it('junta os lugares numa frase', () => {
    expect([listar([]), listar(['5-2']), listar(['4-4', '5-1', '5-2'])]).toEqual(['', '5-2', '4-4, 5-1 e 5-2']);
  });

  it('"Todas as espadas e armaduras" do modo de teste traz mesmo todas', () => {
    const { armas, pecas } = criarTeste({ onde: 'espadas' }, 0);
    expect(Object.keys(armas).sort()).toEqual(Object.keys(ARMAS).sort());
    expect(Object.keys(pecas).sort()).toEqual(Object.keys(PECAS).sort());
  });
});
