import { describe, expect, it } from 'vitest';
import { jogarRegiao1, type Jogador, type Resultado } from '../ferramentas/robo';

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
