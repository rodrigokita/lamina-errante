import { describe, expect, it } from 'vitest';
import { INIMIGOS } from '../src/dados/inimigos';
import { CAMINHOS, custoDaTecnica } from '../src/dados/livro';
import { RASTROS } from '../src/dados/missoes';
import { type IdSala, type LugarInimigo } from '../src/dados/regioes';
import { melhorCombinacao } from '../src/sistemas/armas';
import { criarMundo, inimigosAqui, type Evento, type Mundo } from '../src/sistemas/estado';
import { aprender, bonus, custoDoCaminho, defesaDoHeroi, vidaMaxima } from '../src/sistemas/livro';
import { destinos, entrarNaSala, viajar } from '../src/sistemas/mapa';
import { objetivos } from '../src/sistemas/missoes';
import { atualizar } from '../src/sistemas/mundo';
import { conferir, guardar, restaurar } from '../src/sistemas/salvar';
import { mundoCom, PARADO, PASSO, rodar, semCritico } from './apoio';

const x = 300;
const y = 300;

function comInimigo(especie: LugarInimigo['especie'], longe = 40): Mundo {
  const mundo = mundoCom([{ especie, x: x + longe, y }]);
  Object.assign(mundo.heroi, { x, y });
  mundo.heroi.vida = mundo.heroi.atributos.vida = 1e6;
  Object.assign(inimigosAqui(mundo)[0], { vida: 1e9, vidaMaxima: 1e9 });
  return mundo;
}

/** Chega perto de alguém e devolve o assunto da conversa. */
function falar(mundo: Mundo, sala: IdSala): string | undefined {
  entrarNaSala(mundo, sala, semCritico, []);
  mundo.inimigos[sala].forEach((i) => Object.assign(i, { estado: 'morto', voltaEm: Infinity }));
  const { x: px, y: py } = mundo.salas[sala].pessoas![0];
  Object.assign(mundo.heroi, { x: px, y: py + 5 });
  const conversas = rodar(mundo, 0.2).filter((e): e is Extract<Evento, { tipo: 'conversou' }> => e.tipo === 'conversou');
  expect(conversas.length).toBeLessThanOrEqual(1);
  return conversas[0]?.assunto;
}

describe('inimigos novos', () => {
  it('o arqueiro marca a linha da flecha, acerta quem fica e erra quem sai', () => {
    const parado = comInimigo('arqueiro', 100);
    expect(rodar(parado, 3).some((e) => e.tipo === 'heroiFerido')).toBe(true);

    const esperto = comInimigo('arqueiro', 100);
    const [arqueiro] = inimigosAqui(esperto);
    for (let t = 0; t < 2 && arqueiro.estado !== 'preparar'; t += PASSO) atualizar(esperto, PARADO, PASSO, semCritico);
    expect(arqueiro.golpeAvisado?.jeito).toBe('flecha');
    expect(rodar(esperto, 0.9, { x: 0, y: 1 }).some((e) => e.tipo === 'heroiFerido')).toBe(false);
  });

  it('o arqueiro foge de quem encosta', () => {
    const mundo = comInimigo('arqueiro', 45);
    const [arqueiro] = inimigosAqui(mundo);
    rodar(mundo, 2.3);
    expect(arqueiro.x - mundo.heroi.x).toBeGreaterThan(60);
  });

  it('o vulto esquiva de 40% dos golpes, rodeia e dá o bote', () => {
    const mundo = comInimigo('vulto', 30);
    const jeitos = new Set<string>();
    let golpes = 0;
    let desvios = 0;
    let semente = 1;
    const sorte = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
    for (let t = 0; t < 400; t += PASSO) {
      for (const e of atualizar(mundo, PARADO, PASSO, sorte)) {
        if (e.tipo === 'golpe') golpes++;
        if (e.tipo === 'desviou' && e.quem === 'inimigo') desvios++;
        if (e.tipo === 'inimigoGolpeou') jeitos.add(e.jeito);
      }
    }
    expect(jeitos).toEqual(new Set(['bote']));
    expect(golpes + desvios).toBeGreaterThan(80);
    expect(desvios / (golpes + desvios)).toBeCloseTo(INIMIGOS.vulto.desvio!, 1);
  });

  it.each(['guardiao', 'tecela'] as const)('%s: na fúria, o golpe de longe cai em três lugares', (especie) => {
    const mundo = comInimigo(especie, 150);
    const [chefe] = inimigosAqui(mundo);
    chefe.vida = 4e8;
    const quantos: number[] = [];
    for (let t = 0; t < 20; t += PASSO) {
      mundo.heroi.x = chefe.x - 100;
      for (const e of atualizar(mundo, PARADO, PASSO, semCritico)) {
        if (e.tipo === 'chefeGolpeou' && e.jeito === 'raio') quantos.push(e.lugares.length);
      }
    }
    expect(quantos.length).toBeGreaterThan(0);
    expect(quantos.every((n) => n === 3)).toBe(true);
  });
});

describe('Rastro dos Lobos', () => {
  it('são quatro lobos, um por vez, e a recompensa é o terceiro espaço', () => {
    const mundo = criarMundo(1000, semCritico);
    mundo.heroi.armas = { laminaCurvaComum: 5, espadaRetaComum: 5 };
    const espacos = mundo.heroi.espacos.length;
    expect(falar(mundo, '3-1')).toBe('lobosNova');
    for (let n = 0; n < 4; n++) {
      const lobos = Object.values(mundo.inimigos).flat().filter((i) => i.especie === 'lobo' && i.estado !== 'morto');
      expect(lobos).toHaveLength(1);
      const sala = mundo.lobos.sala!;
      expect(RASTROS.lobos.salas).toContain(sala);
      expect(sala).not.toBe(mundo.sala);
      expect(objetivos(mundo)[0].texto).toBe(`Lobo ${n + 1} de 4: ${sala}`);
      entrarNaSala(mundo, sala, semCritico, []);
      mundo.inimigos[sala] = mundo.inimigos[sala].filter((i) => i.especie === 'lobo');
      lobos[0].vida = 1;
      Object.assign(mundo.heroi, { x: lobos[0].x - 20, y: lobos[0].y, vida: 1e6 });
      mundo.heroi.atributos.vida = 1e6;
      expect(rodar(mundo, 3)).toContainEqual({ tipo: 'loboVencido', rastro: 'lobos', vencidos: n + 1, premio: RASTROS.lobos.etapas[n].premio });
    }
    expect(mundo.lobos).toEqual({ estado: 'pronta', vencidos: 4, sala: null });
    expect(falar(mundo, '3-1')).toBe('lobosPronta');
    expect(mundo.heroi.espacos).toHaveLength(espacos + 1);
    expect(mundo.heroi.espacos.at(-1)!.arma).toBe('espadaRetaComum');
    mundo.heroi.x += 200;
    rodar(mundo, 0.1);
    expect(falar(mundo, '3-1')).toBe('lobosFeita');
    expect(mundo.heroi.espacos).toHaveLength(espacos + 1);
  });

  it('fechar o jogo no meio da caçada mantém o lobo no mesmo lugar', () => {
    const mundo = criarMundo(1000, semCritico);
    falar(mundo, '3-1');
    const { sala } = mundo.lobos;
    const volta = restaurar(conferir(guardar(mundo, true))!, 1010, semCritico);
    expect(volta.lobos).toEqual(mundo.lobos);
    expect(volta.inimigos[sala!].filter((i) => i.especie === 'lobo')).toHaveLength(1);
  });
});

describe('Livro das Técnicas', () => {
  it('só abre com a Tinta Rara do Guarda-Lua', () => {
    const mundo = criarMundo(1000, semCritico);
    mundo.tinta = 1000;
    expect(aprender(mundo, 'lamina')).toBe(false);
    expect(falar(mundo, '1-3')).toBe('livroNovo');
    expect(falar(mundo, '1-3')).toBe('livroApagado');

    entrarNaSala(mundo, '4-3', semCritico, []);
    mundo.inimigos['4-3'] = mundo.inimigos['4-3'].filter((i) => i.especie === 'guardaLua');
    const [guarda] = mundo.inimigos['4-3'];
    guarda.vida = 1;
    Object.assign(mundo.heroi, { x: guarda.x - 25, y: guarda.y });
    expect(rodar(mundo, 0.2)).toContainEqual({ tipo: 'tintaRara' });
    expect(falar(mundo, '1-3')).toBe('livroRestaurado');
    expect(aprender(mundo, 'lamina')).toBe(true);
    expect(falar(mundo, '1-3')).toBe('livroAberto');
  });

  it('cobra 20, 32, 51... e para no fim do caminho', () => {
    expect([0, 1, 2].map(custoDaTecnica)).toEqual([20, 32, 51]);
    const mundo = criarMundo(1000, semCritico);
    mundo.livro = 'restaurado';
    mundo.tinta = 20;
    expect(aprender(mundo, 'sangue')).toBe(true);
    expect(mundo.tinta).toBe(0);
    expect(vidaMaxima(mundo.heroi)).toBeCloseTo(mundo.heroi.atributos.vida * 1.1);
    expect(aprender(mundo, 'sangue')).toBe(false);
    mundo.tinta = 1e6;
    for (let i = 0; i < 10; i++) aprender(mundo, 'vento');
    expect(mundo.heroi.tecnicas.vento).toBe(CAMINHOS.vento.tecnicas.length);
    expect(custoDoCaminho(mundo.heroi, 'vento')).toBeNull();
    expect(bonus(mundo.heroi, 'desvio')).toBeCloseTo(0.24);
  });

  it('com o caminho do Vento, Ren desvia de parte dos golpes', () => {
    const mundo = comInimigo('espadachim');
    mundo.heroi.tecnicas.vento = 6;
    const eventos: Evento[] = [];
    for (let t = 0; t < 5; t += PASSO) eventos.push(...atualizar(mundo, PARADO, PASSO, () => 0.2));
    expect(eventos.some((e) => e.tipo === 'desviou' && e.quem === 'heroi')).toBe(true);
    expect(eventos.some((e) => e.tipo === 'heroiFerido')).toBe(false);
  });

  it('inimigo deixa tinta, planta não', () => {
    for (const [especie, tinta] of [['cardo', 0], ['espadachim', 1], ['monge', 5]] as const) {
      const mundo = comInimigo(especie, 25);
      inimigosAqui(mundo)[0].vida = 0.1;
      rodar(mundo, 0.2);
      expect(mundo.tinta).toBe(tinta);
    }
  });
});

describe('elmos', () => {
  it('a Tecelã abre a cabeça, e o elmo só protege do tipo dele', () => {
    const mundo = criarMundo(1000, semCritico);
    mundo.heroi.pecas = { elmoLua: 3 };
    entrarNaSala(mundo, '4-4', semCritico, []);
    const tecela = mundo.inimigos['4-4'].find((i) => i.especie === 'tecela')!;
    tecela.vida = 1;
    mundo.heroi.vida = mundo.heroi.atributos.vida = 1e9;
    Object.assign(mundo.heroi, { x: tecela.x - 25, y: tecela.y });
    rodar(mundo, 0.2);
    expect(mundo.heroi.pecas).toEqual({ elmoLua: 3, elmoSeda: 1 });
    // Aqui os inimigos usam impacto.
    expect(mundo.heroi.cabeca).toBe('elmoLua');
    expect(defesaDoHeroi(mundo.heroi, 'impacto')).toBe(3 * 160);
    expect(defesaDoHeroi(mundo.heroi, 'corte')).toBe(0);
    mundo.sala = '1-1';
    expect(melhorCombinacao(mundo)).toBe(true);
    expect(mundo.heroi.cabeca).toBe('elmoSeda');
  });
});

describe('viagem rápida', () => {
  it('abre com a Região 2 vencida e só para santuário já visto', () => {
    const mundo = criarMundo(1000, semCritico);
    mundo.salasVisitadas = ['1-1', '1-2', '2-1'];
    expect(viajar(mundo, '2-1', semCritico, [])).toBe(false);
    mundo.chefesVencidos = ['capitao', 'brejeiro'];
    expect(destinos(mundo)).toEqual(['1-1', '2-1']);
    expect(viajar(mundo, '3-1', semCritico, [])).toBe(false);
    const eventos: Evento[] = [];
    expect(viajar(mundo, '2-1', semCritico, eventos)).toBe(true);
    expect(eventos).toEqual([{ tipo: 'mudouSala', sala: '2-1', primeiraVez: false }]);
    expect(rodar(mundo, 0.5).some((e) => e.tipo === 'heroiFerido')).toBe(false);
  });
});

describe('salvamento da Fase 5', () => {
  it('guarda missão, livro e elmo', () => {
    const mundo = criarMundo(1000, semCritico);
    Object.assign(mundo, { tinta: 77, tintaRara: true, livro: 'restaurado', chefesVencidos: ['tecela'] });
    mundo.lobos = { estado: 'feita', vencidos: 4, sala: null };
    Object.assign(mundo.heroi, { pecas: { elmoSeda: 2 }, cabeca: 'elmoSeda', cabecaAberta: true });
    mundo.heroi.tecnicas = { lamina: 1, sangue: 2, vento: 3 };
    const volta = restaurar(conferir(guardar(mundo, true))!, 1001, semCritico);
    expect(volta.heroi).toEqual(mundo.heroi);
    expect(volta).toMatchObject({ tinta: 77, tintaRara: true, livro: 'restaurado', lobos: mundo.lobos });
  });

  it('progresso da versão 2 abre com tudo novo zerado', () => {
    const mundo = criarMundo(1000, semCritico);
    const { lobos: _, tinta: _t, tintaRara: _r, livro: _l, tecnicas: _c, pecas: _p, cabeca: _a, cabecaAberta: _b, ...antigo } = guardar(mundo, true);
    expect(conferir({ ...antigo, versao: 2 })).toEqual(guardar(mundo, true));
  });

  it('caçada estragada recomeça em vez de travar a missão', () => {
    const salvo = guardar(criarMundo(1000, semCritico), true);
    for (const lobos of [{ estado: 'ativa', vencidos: 2, sala: null }, { estado: 'ativa', vencidos: 9, sala: '3-1' }, 'x']) {
      expect(conferir({ ...salvo, lobos })!.lobos.estado).toBe('nova');
    }
  });
});
