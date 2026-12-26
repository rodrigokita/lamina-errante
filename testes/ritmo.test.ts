import { describe, expect, it } from 'vitest';
import { jogarAte, jogarRegiao1, type Jogador, type Resultado } from '../ferramentas/robo';

const media = (lista: Resultado[], campo: keyof Resultado) =>
  lista.reduce((soma, r) => soma + Number(r[campo]), 0) / lista.length;

const JOGADORES: [string, Jogador][] = [
  ['distraído', { desvio: 0.3, voltas: 5 }],
  ['comum', { desvio: 0.6, voltas: 5 }],
  ['atento', { desvio: 0.85, voltas: 5 }],
  ['apressado', { desvio: 0.6, voltas: 1 }],
];

describe('ritmo da Região 1', () => {
  it.each(JOGADORES)('jogador %s', (nome, jogador) => {
    const partidas = Array.from({ length: 10 }, (_, i) => jogarRegiao1(jogador, i + 1));
    const n = (campo: keyof Resultado) => media(partidas, campo).toFixed(1);
    console.log(
      `${nome}: ${n('minutos')} min, ${n('quedas')} quedas, ${n('tentativas')} idas ao chefe, ` +
        `${n('copias')} cópias, golpe ${n('golpe')}, vida ${n('vida')}, defesa ${n('defesa')}`,
    );
    expect(partidas.every((p) => p.venceu)).toBe(true);
    // O robô não para para olhar o mapa; uma pessoa leva um pouco mais.
    expect(media(partidas, 'minutos')).toBeGreaterThan(8);
    expect(media(partidas, 'minutos')).toBeLessThan(20);
  });

  it('quem corre direto para o chefe perde a primeira luta', () => {
    const partidas = Array.from({ length: 10 }, (_, i) => jogarRegiao1({ desvio: 0.6, voltas: 1 }, i + 1));
    expect(partidas.every((p) => p.tentativas > 1)).toBe(true);
  });
});

describe('ritmo da Região 2', () => {
  const jogar = (jogador: Jogador, limite?: number) => Array.from({ length: 5 }, (_, i) => jogarAte(2, jogador, i + 1, limite));

  it.each(JOGADORES)('jogador %s', (_, jogador) => {
    const partidas = jogar(jogador);
    expect(partidas.every((p) => p.venceu)).toBe(true);
    expect(media(partidas, 'minutos')).toBeGreaterThan(12);
    expect(media(partidas, 'minutos')).toBeLessThan(30);
  });

  it('insistir só em corte não vence nem no dobro do tempo', () => {
    const certo = media(jogar({ desvio: 0.6, voltas: 5 }), 'minutos');
    expect(jogar({ desvio: 0.6, voltas: 5, teimoso: true }, certo * 2).some((p) => p.venceu)).toBe(false);
  });
});

/** O robô não se perde nem conversa: uma pessoa leva quase o dobro. */
describe.each([[3, 15, 35], [4, 12, 35]] as const)('ritmo da Região %i', (regiao, minimo, maximo) => {
  it.each(JOGADORES.slice(0, 3))('jogador %s', (_, jogador) => {
    const partidas = Array.from({ length: 5 }, (_, i) => jogarAte(regiao, jogador, i + 1));
    expect(partidas.every((p) => p.venceu && p.lobos === 4)).toBe(true);
    expect(media(partidas, 'minutos')).toBeGreaterThan(minimo);
    expect(media(partidas, 'minutos')).toBeLessThan(maximo);
  }, 20_000);
});
