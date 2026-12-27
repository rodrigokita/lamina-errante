import { describe, expect, it } from 'vitest';
import { ARMAS, EVOLUCAO, PESO_DO_GOLPE, type IdArma } from '../src/dados/armas';
import { INIMIGOS } from '../src/dados/inimigos';
import { REGIAO_2 } from '../src/dados/regioes';
import { evoluir, forcaAqui, golpeDaArma, melhorCombinacao, podeEvoluir, copiasParaEvoluir } from '../src/sistemas/armas';
import { relacaoCom, relacoesDe } from '../src/sistemas/combate';
import { criarMundo, espacoCom, inimigosAqui, type Mundo } from '../src/sistemas/estado';
import { atualizar, renascer } from '../src/sistemas/mundo';
import { PARADO, PASSO, rodar, semCritico, UM_GOLPE } from './apoio';

/** Herói parado na Região 2, com estas armas, ao lado do inimigo escolhido. */
function na(sala: '2-1' | '2-3' | '2-4', especie: string, armas: Mundo['heroi']['armas'], longe = 20) {
  const mundo = criarMundo(0, semCritico);
  mundo.sala = sala;
  const lista = inimigosAqui(mundo);
  const inimigo = lista.find((i) => i.especie === especie)!;
  for (const i of lista) if (i !== inimigo) Object.assign(i, { estado: 'morto', voltaEm: 1e9 });
  const { heroi } = mundo;
  heroi.armas = armas;
  heroi.espacos = (Object.keys(armas) as IdArma[]).map((id) => espacoCom(id));
  heroi.vida = heroi.atributos.vida = 1e7;
  Object.assign(heroi, { x: inimigo.x - longe, y: inimigo.y });
  return { mundo, heroi, inimigo };
}
const golpes = (mundo: Mundo, segundos = UM_GOLPE) =>
  rodar(mundo, segundos).flatMap((e) => (e.tipo === 'golpe' ? [e] : []));

describe('fraqueza e resistência', () => {
  it('na Região 2 a perfuração dá 1,9 vez o dano e o corte é normal', () => {
    const { mundo } = na('2-1', 'ceifeiro', { espadaRetaComum: 10, laminaCurvaComum: 10 });
    const [reta, curva] = golpes(mundo, 0.5);
    expect(reta).toMatchObject({ relacao: 'fraco', dano: expect.closeTo(130 * 1.9 * PESO_DO_GOLPE) });
    expect(curva).toMatchObject({ relacao: 'normal', dano: 100 * PESO_DO_GOLPE });
  });

  it('o Couraçado contraria a região: corte só 10%, impacto dobra', () => {
    expect(relacoesDe('couracado', REGIAO_2)).toEqual([['corte', 'resiste'], ['impacto', 'fraco']]);
    expect(relacaoCom('couracado', 'perfuracao', REGIAO_2)).toBe('normal');
  });

  it('cair batendo no tipo errado explica o motivo', () => {
    const { mundo, heroi } = na('2-4', 'brejeiro', { laminaCurvaComum: 1 });
    heroi.vida = heroi.atributos.vida = 900;
    const queda = rodar(mundo, 20).find((e) => e.tipo === 'heroiCaiu');
    expect(queda).toMatchObject({ dica: 'tipo' });
  });
});

describe('melhor combinação', () => {
  const armas = { laminaCurvaComum: 12, espadaRetaComum: 10, laminaCurvaIncomum: 1 };

  it('prefere o tipo da fraqueza da região', () => {
    const { mundo, heroi } = na('2-1', 'ceifeiro', armas);
    heroi.espacos = [espacoCom('laminaCurvaIncomum'), espacoCom('laminaCurvaComum')];
    expect(melhorCombinacao(mundo)).toBe(true);
    expect(heroi.espacos.map((e) => e.arma)).toEqual(['espadaRetaComum', 'laminaCurvaComum']);
    expect(melhorCombinacao(mundo)).toBe(false);
  });

  it('não mexe no espaço preso', () => {
    const { mundo, heroi } = na('2-1', 'ceifeiro', armas);
    heroi.espacos = [espacoCom('laminaCurvaIncomum', true), espacoCom('laminaCurvaComum')];
    melhorCombinacao(mundo);
    expect(heroi.espacos.map((e) => e.arma)).toEqual(['laminaCurvaIncomum', 'espadaRetaComum']);
  });

  it('na sala do chefe vale a fraqueza dele', () => {
    const { mundo } = na('2-4', 'brejeiro', { laminaCurvaComum: 60, espadaRetaComum: 20 });
    expect(forcaAqui(mundo, 'espadaRetaComum')).toBeGreaterThan(forcaAqui(mundo, 'laminaCurvaComum'));
  });
});

describe('evolução', () => {
  it('nunca enfraquece a arma, com qualquer número de cópias e estrelas', () => {
    const { heroi } = criarMundo(0, semCritico);
    for (const id of Object.keys(ARMAS) as IdArma[]) {
      const pedidas = copiasParaEvoluir(id);
      heroi.armas[id] = pedidas - 1;
      expect(evoluir(heroi, id)).toBe(false);
      for (let copias = pedidas; copias < pedidas * 4; copias += 7) {
        heroi.armas[id] = copias;
        heroi.estrelas[id] = 0;
        while (podeEvoluir(heroi, id)) {
          const antes = golpeDaArma(heroi, id);
          evoluir(heroi, id);
          expect(golpeDaArma(heroi, id)).toBeGreaterThan(antes);
        }
      }
      Object.assign(heroi.armas, { [id]: 999 });
      heroi.estrelas[id] = EVOLUCAO.maximo;
      expect(evoluir(heroi, id)).toBe(false);
    }
  });
});

describe('revezamento das espadas', () => {
  const luta = (ids: IdArma[], segundos: number, longe = 20) => {
    const n = na('2-1', 'ceifeiro', Object.fromEntries(ids.map((id) => [id, 1])));
    n.heroi.espacos = ids.map((id) => espacoCom(id));
    n.heroi.vida = n.heroi.atributos.vida = 1e12;
    n.inimigo.vida = n.inimigo.vidaMaxima = 1e15;
    const golpes: { espaco: number; quando: number; chega: number }[] = [];
    for (let t = 0; t < segundos; t += PASSO) {
      Object.assign(n.inimigo, { x: n.heroi.x + longe, y: n.heroi.y, estado: 'parado' });
      for (const e of atualizar(n.mundo, PARADO, PASSO, semCritico)) if (e.tipo === 'ataque') golpes.push({ espaco: e.espaco, quando: t, chega: t + e.batida });
    }
    return { ...n, golpes };
  };
  const CINCO: IdArma[] = ['espadaLargaLendaria', 'laminaCurvaMitica', 'espadaRetaMitica', 'laminaCurvaLendaria', 'laminaCurvaRara'];

  it('a da mão abre, mesmo sendo a mais lenta, e as outras vêm em ordem', () => {
    const { golpes } = luta(CINCO, 5);
    expect(golpes.slice(0, 5).map((g) => g.espaco)).toEqual([0, 1, 2, 3, 4]);
  });

  it('duas espadas nunca batem no mesmo instante', () => {
    const { golpes } = luta(CINCO, 30);
    const chegadas = golpes.map((g) => g.chega).sort((a, b) => a - b);
    for (let i = 1; i < chegadas.length; i++) expect(chegadas[i] - chegadas[i - 1]).toBeGreaterThan(0.045);
  });

  it('a fila quase não tira golpes de ninguém', () => {
    const { golpes, heroi } = luta(['espadaLargaLendaria', 'espadaRetaMitica', 'espadaRetaRara', 'laminaCurvaEpica', 'espadaLargaEpica'], 60);
    heroi.espacos.forEach(({ arma }, i) => {
      expect(golpes.filter((g) => g.espaco === i).length, arma!).toBeGreaterThan((60 / ARMAS[arma!].recarga) * 0.85);
    });
  });

  it('o dano só sai quando a lâmina chega, e segue o inimigo que anda', () => {
    const { mundo, inimigo } = na('2-1', 'ceifeiro', { laminaCurvaComum: 1 });
    const antes = inimigo.vida;
    rodar(mundo, 0.05);
    expect(inimigo.vida).toBe(antes);
    inimigo.x += 40;
    rodar(mundo, 0.1);
    expect(inimigo.vida).toBeLessThan(antes);
  });

  it('bater não empurra o inimigo para fora do alcance da mão', () => {
    const { mundo, heroi, inimigo } = na('2-1', 'ceifeiro', { laminaCurvaComum: 1 });
    inimigo.vida = 1e12;
    heroi.vida = heroi.atributos.vida = 1e12;
    const dados = rodar(mundo, 20).filter((e) => e.tipo === 'golpe').length;
    expect(dados).toBeGreaterThan(20);
  });

  it('a flutuante de longo alcance dá meio segundo para a da mão abrir', () => {
    expect(luta(['laminaCurvaComum', 'espadaRetaComum'], 0.45, 55).golpes).toHaveLength(0);
    expect(luta(['laminaCurvaComum', 'espadaRetaComum'], 3, 55).golpes.map((g) => g.espaco)).toEqual([1, 1, 1, 1]);
  });

  it('nenhuma espada tem a mesma velocidade de outra', () => {
    const recargas = Object.values(ARMAS).map((a) => a.recarga);
    expect(new Set(recargas).size).toBe(recargas.length);
  });
});

describe('habilidades', () => {
  const comEstrela = (id: IdArma, especie = 'ceifeiro') => {
    const n = na('2-1', especie, { [id]: 1 });
    n.heroi.estrelas = { [id]: 1 };
    n.inimigo.vida = n.inimigo.vidaMaxima = 1e9;
    return n;
  };

  it('Ritmo acelera até 50% e passa depois de 30 s sem atacar', () => {
    const { mundo, heroi, inimigo } = comEstrela('laminaCurvaComum');
    const [espaco] = heroi.espacos;
    for (let i = 0; i < 12; i++) {
      espaco.recarga = 0;
      mundo.luta.golpes = [];
      Object.assign(inimigo, { x: heroi.x + 20, y: heroi.y });
      atualizar(mundo, PARADO, PASSO, semCritico);
    }
    expect(espaco.ritmo.vezes).toBe(10);
    expect(espaco.recarga).toBeCloseTo(ARMAS.laminaCurvaComum.recarga / 1.5);
    Object.assign(inimigo, { estado: 'morto', voltaEm: 1e9 });
    rodar(mundo, 31);
    expect(espaco.ritmo.vezes).toBe(0);
  });

  it('Olho Clínico soma 25% só em quem é fraco', () => {
    expect(golpes(comEstrela('espadaRetaComum').mundo)[0].dano).toBeCloseTo(13 * 2.5 * 1.9 * 1.25 * PESO_DO_GOLPE);
  });

  it('Tremor deixa o inimigo comum parado por um instante', () => {
    const { mundo, heroi, inimigo } = comEstrela('espadaLargaIncomum');
    Object.assign(inimigo, { estado: 'perseguir', x: heroi.x + 55 });
    while (inimigo.tonto === 0) atualizar(mundo, PARADO, PASSO, semCritico);
    const { x } = inimigo;
    rodar(mundo, 0.3);
    expect(inimigo.x).toBe(x);
    rodar(mundo, 0.3);
    expect(inimigo.x).toBeLessThan(x);
  });

  it('Sede cura e Eco repete com metade, quando a sorte ajuda', () => {
    const sede = comEstrela('laminaCurvaIncomum');
    sede.heroi.vida = 1e6;
    const cura = rodar(sede.mundo, UM_GOLPE, PARADO, () => 0.05).find((e) => e.tipo === 'curou');
    expect(cura).toMatchObject({ valor: 9e5 });
    const eco = comEstrela('espadaRetaIncomum');
    const danos = rodar(eco.mundo, UM_GOLPE, PARADO, () => 0.12).flatMap((e) => (e.tipo === 'golpe' ? [e.dano] : []));
    expect(danos).toHaveLength(2);
    expect(danos[1]).toBeCloseTo(danos[0] / 2);
  });
});

describe('inimigos da Região 2', () => {
  it('a estocada do lanceiro segue a faixa avisada: sair de lado salva', () => {
    for (const desvia of [false, true]) {
      const { mundo, heroi, inimigo } = na('2-1', 'lanceiro', { laminaCurvaComum: 1 }, 55);
      while (inimigo.estado !== 'preparar') atualizar(mundo, PARADO, PASSO, semCritico);
      expect(inimigo.golpeAvisado).toMatchObject({ jeito: 'estocada' });
      if (desvia) heroi.y += 30;
      const feriu = rodar(mundo, INIMIGOS.lanceiro.preparo + 0.05).some((e) => e.tipo === 'heroiFerido');
      expect(feriu).toBe(!desvia);
    }
  });

  it('a espada larga pega quem está junto do alvo', () => {
    const { mundo, heroi, inimigo } = na('2-1', 'ceifeiro', { espadaLargaIncomum: 1 }, 40);
    const vizinho = inimigosAqui(mundo).find((i) => i.especie === 'lanceiro')!;
    Object.assign(vizinho, { estado: 'parado', x: inimigo.x + 25, y: inimigo.y, tonto: 1 });
    inimigo.tonto = 1;
    expect(golpes(mundo)).toHaveLength(2);
    expect(heroi.espacos[0].recarga).toBeGreaterThan(ARMAS.espadaLargaIncomum.recarga - UM_GOLPE - PASSO);
  });

  it('o chefe usa giro, investida e salto, e dá a espada larga', () => {
    const { mundo, heroi, inimigo } = na('2-4', 'brejeiro', { espadaRetaComum: 1 }, 60);
    let s = 7;
    const sorte = () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
    const jeitos = new Set<string>();
    for (let t = 0; t < 60; t += PASSO) {
      inimigo.vida = inimigo.vidaMaxima;
      for (const e of atualizar(mundo, PARADO, PASSO, sorte)) if (e.tipo === 'chefeGolpeou') jeitos.add(e.jeito);
    }
    expect(jeitos).toEqual(new Set(['giro', 'investida', 'salto']));
    Object.assign(inimigo, { vida: 1, x: heroi.x + 20, y: heroi.y });
    rodar(mundo, 2);
    expect(heroi.armas.espadaLargaIncomum).toBe(1);
    expect(mundo.chefesVencidos).toEqual(['brejeiro']);
  });

  it('quem cai na Região 2 renasce no santuário de lá', () => {
    const { mundo } = na('2-3', 'couracado', { laminaCurvaComum: 1 });
    renascer(mundo, semCritico, []);
    expect(mundo.sala).toBe('2-1');
  });
});
