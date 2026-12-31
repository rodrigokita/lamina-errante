import { describe, expect, it } from 'vitest';
import { TORRE } from '../src/dados/arenas';
import { ehLobo } from '../src/dados/inimigos';
import { MATERIAIS, RASTROS } from '../src/dados/missoes';
import type { IdSala } from '../src/dados/regioes';
import { atualizarArena, entrarNaTorre, premioDaCacada, topoTrancado } from '../src/sistemas/arena';
import { criarMundo, type Evento, type Mundo } from '../src/sistemas/estado';
import { entrarNaSala } from '../src/sistemas/mapa';
import { objetivos, ondeEstaMaterial, temMaterial, temNovidade } from '../src/sistemas/missoes';
import { converterForca } from '../src/sistemas/escala';
import { conferir, deCodigo, guardar, paraCodigo, restaurar } from '../src/sistemas/salvar';
import { criarTeste, PONTOS_DE_TESTE } from '../src/sistemas/teste';
import { rodar, semCritico } from './apoio';

function falar(mundo: Mundo, sala: IdSala): string | undefined {
  entrarNaSala(mundo, sala, semCritico, []);
  mundo.inimigos[sala].forEach((i) => Object.assign(i, { estado: 'morto', voltaEm: Infinity }));
  const { x, y } = mundo.salas[sala].pessoas![0];
  Object.assign(mundo.heroi, { x, y: y + 5 });
  return rodar(mundo, 0.2).flatMap((e) => (e.tipo === 'conversou' ? [e.assunto] : []))[0];
}

function comTudo(): Mundo {
  const mundo = criarMundo(1000, semCritico);
  mundo.chefesVencidos = [...TORRE.chefes];
  mundo.salasVisitadas = ['1-1', '2-1', '3-1', '4-1', '5-1', '6-1'];
  mundo.tomo = 'cacada';
  mundo.livro = 'apagado';
  for (const missao of [mundo.lobos, mundo.sombras, mundo.luzes]) missao.estado = 'feita';
  mundo.lobos.vencidos = mundo.sombras.vencidos = 4;
  return mundo;
}

describe('Rastro da Sombra', () => {
  it('só começa depois da caçada do Passo', () => {
    const mundo = criarMundo(1000, semCritico);
    expect(falar(mundo, '4-1')).toBe('sombrasAntes');
    expect(temNovidade(mundo, 'kiba')).toBe(false);
    expect(mundo.sombras.estado).toBe('nova');
  });

  it('quatro etapas, a última é o alfa; cada uma dá força na hora, sem abrir outro espaço', () => {
    const mundo = criarMundo(1000, semCritico);
    mundo.lobos = { estado: 'feita', vencidos: 4, sala: null };
    const espacos = mundo.heroi.espacos.length;
    expect(falar(mundo, '4-1')).toBe('sombrasNova');
    RASTROS.sombras.etapas.forEach(({ especie, premio }, n) => {
      const sala = mundo.sombras.sala!;
      const soltos = Object.values(mundo.inimigos).flat().filter((i) => ehLobo(i.especie) && i.estado !== 'morto');
      expect(soltos.map((i) => i.especie)).toEqual([especie]);
      entrarNaSala(mundo, sala, semCritico, []);
      const [lobo] = soltos;
      mundo.inimigos[sala] = [lobo];
      lobo.vida = 1;
      lobo.premio = null;
      mundo.heroi.atributos.vida = mundo.heroi.vida = 1e7;
      Object.assign(mundo.heroi, { x: lobo.x - 20, y: lobo.y });
      const antes = structuredClone(mundo.heroi.atributos);
      expect(rodar(mundo, 3)).toContainEqual({ tipo: 'loboVencido', rastro: 'sombras', vencidos: n + 1, premio });
      const { atributos } = mundo.heroi;
      const ganho = 'tipo' in premio ? atributos[premio.atributo][premio.tipo] - antes[premio.atributo][premio.tipo] : atributos.vida - antes.vida;
      expect(ganho).toBeCloseTo(premio.valor);
    });
    expect(temMaterial(mundo, 'presa')).toBe(false);
    expect(falar(mundo, '4-1')).toBe('sombrasPronta');
    expect(temMaterial(mundo, 'presa')).toBe(true);
    expect(mundo.heroi.espacos).toHaveLength(espacos);
  });

  it('fechar o jogo no meio mantém o lobo da vez, inclusive o alfa', () => {
    const mundo = criarMundo(1000, semCritico);
    mundo.sombras = { estado: 'ativa', vencidos: 3, sala: '4-2' };
    const volta = restaurar(deCodigo(paraCodigo(guardar(mundo, true)))!, 1010, semCritico);
    expect(volta.sombras).toEqual(mundo.sombras);
    expect(volta.inimigos['4-2'].filter((i) => ehLobo(i.especie)).map((i) => i.especie)).toEqual(['loboAlfa']);
  });
});

describe('Forja', () => {
  it('guarda o que já foi levado e forja na hora com os cinco', () => {
    const mundo = comTudo();
    mundo.luzes.estado = 'nova';
    mundo.sombras.estado = 'nova';
    expect(falar(mundo, '1-2')).toBe('forjaNova');
    expect(mundo.forja.entregues).toEqual(['casca', 'dente', 'carvao']);
    expect(temNovidade(mundo, 'tomo')).toBe(false);
    mundo.heroi.x += 200;
    rodar(mundo, 0.1);
    expect(falar(mundo, '1-2')).toBe('tomoEscolha');
    mundo.sombras.estado = 'feita';
    expect(temNovidade(mundo, 'tomo')).toBe(true);
    expect(objetivos(mundo).map((o) => o.texto)).toContain('Leve à Dona Tomo: 1-2');
    expect(falar(mundo, '1-2')).toBe('forjaEntrega');
    mundo.luzes.estado = 'feita';
    expect(falar(mundo, '1-2')).toBe('forjaPronta');
    expect(mundo.heroi.armas.espadaRetaMitica).toBe(1);
    expect(mundo.heroi.espacos.at(-1)!.arma).toBe('espadaRetaMitica');
    expect(falar(mundo, '1-2')).toBe('cacada');
    expect(mundo.heroi.armas.espadaRetaMitica).toBe(1);
  });

  it('diz onde está cada material só depois que a região abriu', () => {
    const mundo = criarMundo(1000, semCritico);
    expect(MATERIAIS.map((m) => ondeEstaMaterial(mundo, m.id))).toEqual([null, null, null, null, null]);
    mundo.salasVisitadas = ['1-1', '2-1', '3-1'];
    expect(MATERIAIS.map((m) => ondeEstaMaterial(mundo, m.id))).toEqual(['2-4', '3-1', null, null, null]);
  });

  it('sem a lâmina a Torre para no andar 29; com ela, Rubro aparece', () => {
    const mundo = comTudo();
    mundo.torre.andar = 28;
    expect(entrarNaTorre(mundo, semCritico, [])).toBe(true);
    mundo.inimigos.torre.forEach((i) => (i.estado = 'morto'));
    const eventos: Evento[] = [];
    for (let t = 0; t < 600; t++) atualizarArena(mundo, 0.1, semCritico, eventos);
    expect(eventos.filter((e) => e.tipo === 'topoTrancado')).toHaveLength(1);
    expect(mundo.arena!.andar).toBe(29);
    expect(falar(mundo, '1-3')).toBe('torreTrancada');
    expect(entrarNaTorre(mundo, semCritico, [])).toBe(false);
    expect(falar(mundo, '1-2')).toBe('forjaPronta');
    expect(topoTrancado(mundo)).toBe(false);
    expect(entrarNaTorre(mundo, semCritico, [])).toBe(true);
    expect(mundo.inimigos.torre.some((i) => i.especie === 'rubro')).toBe(true);
  });

  it('a Caçada passa a dar cópias das míticas depois de Rubro', () => {
    const mundo = comTudo();
    mundo.forja.estado = 'feita';
    expect(premioDaCacada(mundo, 0, 4).arma).toBe('espadaLargaEpica');
    mundo.torre.andar = TORRE.andares;
    expect(premioDaCacada(mundo, 0, 6)).toEqual({ arma: 'espadaRetaMitica', copias: 2 });
  });
});

describe('progresso antigo', () => {
  it('quem já caçou os lobos recebe os prêmios uma vez, e quem venceu a Torre continua vencedor', () => {
    const mundo = comTudo();
    mundo.torre.andar = TORRE.andares;
    const { sombras: _, forja: _f, ...resto } = guardar(mundo, true);
    const novo = conferir({ ...resto, versao: 4 })!;
    expect(novo.atributos.vida).toBe(converterForca(mundo.heroi.atributos).vida + 500);
    expect(novo.sombras.estado).toBe('nova');
    expect(conferir(novo)!.atributos).toEqual(novo.atributos);
    const volta = restaurar(novo, 1010, semCritico);
    expect(topoTrancado(volta)).toBe(false);
    expect(falar(volta, '1-3')).toBe('torreVencida');
  });

  it('forja estragada volta ao que dá para confiar', () => {
    const salvo = guardar(criarMundo(1000, semCritico), true);
    const ler = (forja: unknown) => conferir({ ...salvo, forja })!.forja;
    expect(ler('x')).toEqual({ estado: 'nova', entregues: [] });
    expect(ler({ estado: 'ativa', entregues: ['casca', 'casca', 'nada'] })).toEqual({ estado: 'ativa', entregues: ['casca'] });
  });
});

describe('modo de teste', () => {
  const pontos = Object.values(PONTOS_DE_TESTE).flat();

  it.each(pontos)('%s abre uma partida inteira', (_, ponto) => {
    const salvo = criarTeste(ponto, 1000);
    expect(conferir(JSON.parse(JSON.stringify(salvo)))).toEqual(salvo);
    const mundo = restaurar(salvo, 1000, semCritico);
    expect(mundo.heroi.espacos.every((e) => e.arma)).toBe(true);
    expect(rodar(mundo, 2).some((e) => e.tipo === 'heroiCaiu' || e.tipo === 'conversou')).toBe(false);
  });

  it('forja, escada e Rubro chegam no ponto prometido', () => {
    const abrir = (onde: 'forja' | 'escada' | 'rubro') => restaurar(criarTeste({ onde }, 1000), 1000, semCritico);
    expect(falar(abrir('forja'), '1-2')).toBe('forjaPronta');
    expect(falar(abrir('escada'), '1-3')).toBe('torreTrancada');
    const mundo = abrir('rubro');
    expect(entrarNaTorre(mundo, semCritico, [])).toBe(true);
    expect(mundo.arena!.andar).toBe(TORRE.andares);
  });
});
