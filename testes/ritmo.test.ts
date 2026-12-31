import { describe, expect, it } from 'vitest';
import { cacar, enfrentarSemTreino, jogarAte, jogarTudo, sorteFixa, subirTorre, type Jogador, type Resultado } from '../ferramentas/robo';
import { ARMAS } from '../src/dados/armas';
import { FOLEGO, MULT_TIPO } from '../src/dados/balanceamento';
import { INIMIGOS } from '../src/dados/inimigos';
import { MARCOS } from '../src/dados/marcos';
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
  ['apressado', { desvio: 0.6, voltas: 2 }],
];

/** Minutos do robô em cada região: do menor ao maior aceito. Ele não se perde nem conversa; uma pessoa leva bem mais. */
const MINUTOS = [[10, 28], [22, 50], [38, 80], [45, 95], [60, 125], [75, 150]];

describe('ritmo do jogo inteiro', () => {
  it.each(JOGADORES)('jogador %s', (nome, jogador) => {
    const partidas = [1, 2].map((semente) => {
      const regioes: Resultado[] = [];
      jogarTudo(jogador, semente, (_r, _m, resultado) => regioes.push(resultado));
      return regioes;
    });
    const linhas = MINUTOS.map(([minimo, maximo], i) => {
      const daqui = partidas.map((p) => p[i]);
      const n = (campo: keyof Resultado) => media(daqui, campo).toFixed(0);
      expect(daqui.every((p) => p.venceu), `região ${i + 1}`).toBe(true);
      expect(media(daqui, 'minutos'), `região ${i + 1}`).toBeGreaterThan(minimo);
      expect(media(daqui, 'minutos'), `região ${i + 1}`).toBeLessThan(maximo);
      // Quem corre direto para o chefe perde a primeira luta, e a que vence não vira uma troca de socos sem fim.
      expect(daqui.every((p) => p.tentativas > 1)).toBe(true);
      expect(media(daqui, 'lutaFinal'), `luta da região ${i + 1}`).toBeLessThan(50);
      return `${nome}, região ${i + 1}: ${n('minutos')} min, ${n('tentativas')} idas ao chefe, luta final de ${n('lutaFinal')} s`;
    });
    console.log(linhas.join('\n'));
    expect(partidas.every((p) => p[5].lobos === 4 && p[5].sombras === 4 && p[5].luzes === 5)).toBe(true);
  }, 60_000);

  it('na Região 2, insistir só em corte não vence nem no dobro do tempo', () => {
    const jogar = (teimoso: boolean, limite?: number) => [1, 2, 3].map((i) => jogarAte(2, { desvio: 0.6, voltas: 5, teimoso }, i, limite));
    const certo = media(jogar(false), 'minutos');
    expect(jogar(true, certo * 2).some((p) => p.venceu)).toBe(false);
  }, 40_000);
});

/** O pedido: +1 por inimigo no começo, 100 a 200 de um chefe menor, e força absorvida perto da do jogo de referência. */
describe('números pequenos, como no original', () => {
  it('o comum dá de 1 a 8 de dano e os chefes de 25 a 200', () => {
    const danos = ([1, 2, 3, 4, 5, 6] as const).map((r) => REGIOES[r].danoAbsorvido);
    expect(danos).toEqual([1, 1, 2, 3, 5, 8]);
    expect(danos.map((d) => d * INIMIGOS.ogro.fatorAbsorcao)).toEqual([25, 25, 50, 75, 125, 200]);
  });

  it('a força ao vencer cada região é a dos marcos usados no modo de teste e na conversão', () => {
    jogarTudo({ desvio: 0.6, voltas: 5 }, 2, (regiao, { heroi: { atributos: a } }) => {
      const m = MARCOS[regiao - 1];
      const perto = (tem: number, marco: number) => {
        expect(tem / marco, `região ${regiao}`).toBeGreaterThan(0.6);
        expect(tem / marco, `região ${regiao}`).toBeLessThan(1.7);
      };
      perto(a.vida, m.vida);
      for (const t of ['corte', 'perfuracao', 'impacto'] as const) if (m.dano[t] > 0) perto(a.dano[t], m.dano[t]);
    });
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
    expect(minutos).toBeGreaterThan(60);
    expect(minutos).toBeLessThan(240);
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
    expect(ganho).toBeGreaterThanOrEqual(1);
    expect(ganho).toBeLessThan(40);
  });
});

describe('golpes para derrubar', () => {
  it('o comum da região atual não cai com um golpe de quem acabou de chegar; o de duas atrás cai no ponto fraco, e o de três, de qualquer jeito', () => {
    for (const regiao of [2, 3, 4, 5, 6] as const) {
      const { heroi } = restaurar(criarTeste({ onde: 'regiao', regiao }, 0), 0, () => 0.4);
      const golpes = heroi.espacos.map((e) => ({ tipo: ARMAS[e.arma!].tipo, dano: golpeDaArma(heroi, e.arma!) }));
      const vida = (r: number) => REGIOES[r as 2].vida * FOLEGO.comum;
      const contra = (r: number) => Math.max(...golpes.map((g) => g.dano * (REGIOES[r as 2].fraqueza === g.tipo ? MULT_TIPO.fraco : 1)));
      expect(vida(regiao) / Math.max(...golpes.map((g) => g.dano))).toBeGreaterThan(1.5);
      if (regiao > 2) expect(vida(regiao - 2) / contra(regiao - 2)).toBeLessThan(1);
      if (regiao > 3) expect(vida(regiao - 3) / Math.min(...golpes.map((g) => g.dano))).toBeLessThan(1);
    }
  });
});
