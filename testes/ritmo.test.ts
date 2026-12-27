import { describe, expect, it } from 'vitest';
import { cacar, enfrentarSemTreino, jogarAte, jogarRegiao1, jogarTudo, sorteFixa, subirTorre, type Jogador, type Resultado } from '../ferramentas/robo';
import { FOLEGO } from '../src/dados/balanceamento';
import { REGIOES } from '../src/dados/regioes';
import { golpeDaArma } from '../src/sistemas/armas';
import { restaurar } from '../src/sistemas/salvar';
import { criarTeste } from '../src/sistemas/teste';
import { criarMundo, espacoCom } from '../src/sistemas/estado';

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
    expect(media(partidas, 'minutos')).toBeGreaterThan(9);
    expect(media(partidas, 'minutos')).toBeLessThan(25);
  });

  it('insistir só em corte não vence nem no dobro do tempo', () => {
    const certo = media(jogar({ desvio: 0.6, voltas: 5 }), 'minutos');
    expect(jogar({ desvio: 0.6, voltas: 5, teimoso: true }, certo * 2).some((p) => p.venceu)).toBe(false);
  });
});

/** O robô não se perde nem conversa: uma pessoa leva quase o dobro. */
describe.each([[3, 15, 35], [4, 12, 35], [5, 12, 40], [6, 12, 40]] as const)('ritmo da Região %i', (regiao, minimo, maximo) => {
  it.each(JOGADORES.slice(0, 3))('jogador %s', (_, jogador) => {
    const partidas = Array.from({ length: 5 }, (_, i) => jogarAte(regiao, jogador, i + 1));
    expect(partidas.every((p) => p.venceu && p.lobos === 4 && p.sombras === (regiao >= 4 ? 4 : 0) && p.luzes === (regiao === 6 ? 5 : 0))).toBe(true);
    expect(media(partidas, 'minutos')).toBeGreaterThan(minimo);
    expect(media(partidas, 'minutos')).toBeLessThan(maximo);
  }, 40_000);
});

describe('força contra paciência', () => {
  it('quem acabou de chegar a uma região não vence o chefe dela só desviando ou fugindo', () => {
    const linhas: string[] = [];
    let vitorias = 0;
    jogarTudo({ desvio: 0.6, voltas: 5 }, 2, (regiao, mundo) => {
      if (regiao === 6) return;
      for (const correndo of [false, true]) {
        const lutas = [1, 2, 3, 4].map((s) => enfrentarSemTreino(mundo, (regiao + 1) as 2, correndo, s));
        vitorias += lutas.filter((l) => l.venceu).length;
        linhas.push(`chefe ${regiao + 1}${correndo ? ' correndo' : ''}: ${lutas.map((l) => `${l.segundos.toFixed(0)} s, faltou ${(l.faltou * 100).toFixed(0)}%`).join(' | ')}`);
      }
    });
    console.log(linhas.join('\n'));
    expect(vitorias).toBe(0);
  }, 60_000);
});

describe('Torre e Caçada', () => {
  it('quem venceu os seis chefes chega ao topo, mas não de primeira', () => {
    const jogador = { desvio: 0.6, voltas: 3 };
    const mundo = jogarTudo(jogador, 1);
    const { minutos, quedas, andar } = subirTorre(mundo, jogador, 3);
    console.log(`Torre: ${minutos.toFixed(0)} min, ${quedas} quedas`);
    expect(andar).toBe(30);
    expect(quedas).toBeGreaterThan(3);
    expect(minutos).toBeGreaterThan(15);
    expect(minutos).toBeLessThan(120);
    expect(mundo.heroi.espacos).toHaveLength(5);
  }, 60_000);

  it('caçar ajuda quem trava no chefe da Região 2, sem substituir a região', () => {
    const jogador = { desvio: 0.6, voltas: 3 };
    const mundo = criarMundo(0, sorteFixa(1));
    Object.assign(mundo, { chefesVencidos: ['capitao'], salasVisitadas: ['1-1', '2-1'] });
    mundo.heroi.armas = { laminaCurvaComum: 20, espadaRetaComum: 8 };
    mundo.heroi.espacos = [espacoCom('laminaCurvaComum'), espacoCom('espadaRetaComum')];
    Object.assign(mundo.heroi.atributos, { vida: 500, dano: { corte: 60, perfuracao: 49, impacto: 0 } });
    const { etapas } = cacar(mundo, 1, jogador, 2);
    const ganho = mundo.heroi.atributos.dano.perfuracao - 49;
    console.log(`Caçada na Região 2: ${etapas} etapas, +${ganho.toFixed(0)} de perfuração`);
    expect(etapas).toBeGreaterThanOrEqual(2);
    expect(ganho).toBeGreaterThan(5);
    expect(ganho).toBeLessThan(150);
  });
});

describe('golpes para derrubar', () => {
  it('o comum da região atual não cai com um golpe de quem acabou de chegar, e o de duas regiões atrás cai', () => {
    // Força de quem venceu cada região, sem contar fraqueza nem crítico.
    for (const regiao of [2, 3, 4, 5, 6] as const) {
      const mundo = restaurar(criarTeste({ onde: 'regiao', regiao }, 0), 0, () => 0.4);
      const golpe = Math.max(...mundo.heroi.espacos.map((e) => golpeDaArma(mundo.heroi, e.arma!)));
      const vida = (r: number) => REGIOES[r as 2].vida * FOLEGO.comum;
      expect(vida(regiao) / golpe).toBeGreaterThan(1.5);
      if (regiao > 2) expect(vida(regiao - 2) / golpe).toBeLessThan(1);
    }
  });
});
