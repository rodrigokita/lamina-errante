import { describe, expect, it } from 'vitest';
import { andarDaTorre, CACADA, METAS, NOITES, PODER, TORRE } from '../src/dados/arenas';
import { LAMPIOES, SALAS, type IdSala, type LugarInimigo } from '../src/dados/regioes';
import { diaDaCacada, entrarNaCacada, entrarNaTorre } from '../src/sistemas/arena';
import { habilidadeAberta, melhorCombinacao } from '../src/sistemas/armas';
import { distancia } from '../src/sistemas/espaco';
import { criarMundo, inimigosAqui, regiaoAtual, type Evento, type Mundo } from '../src/sistemas/estado';
import { defesaDoHeroi } from '../src/sistemas/livro';
import { entrarNaSala } from '../src/sistemas/mapa';
import { objetivos, temNovidade } from '../src/sistemas/missoes';
import { conferir, guardar, restaurar } from '../src/sistemas/salvar';
import { mundoCom, rodar, semCritico } from './apoio';

function pronto(): Mundo {
  const mundo = criarMundo(1000, semCritico);
  mundo.chefesVencidos = [...TORRE.chefes];
  mundo.livro = 'restaurado';
  mundo.forja.estado = 'feita';
  Object.assign(mundo.heroi.atributos, { vida: 1e12, dano: { corte: 1e12, perfuracao: 0, impacto: 0 } });
  mundo.heroi.vida = 1e12;
  return mundo;
}

/** Vence quem estiver na sala, encostando em cada um. */
function limpar(mundo: Mundo): Evento[] {
  const eventos: Evento[] = [];
  const { sala, arena } = mundo;
  for (let i = 0; i < 40 && mundo.arena === arena && mundo.sala === sala; i++) {
    const alvo = inimigosAqui(mundo).find((e) => e.estado !== 'morto');
    if (!alvo) break;
    alvo.vida = 1;
    Object.assign(mundo.heroi, { x: alvo.x - 20, y: alvo.y });
    eventos.push(...rodar(mundo, 0.3));
  }
  return eventos;
}

function falar(mundo: Mundo, sala: IdSala): string | undefined {
  entrarNaSala(mundo, sala, semCritico, []);
  mundo.inimigos[sala].forEach((i) => Object.assign(i, { estado: 'morto', voltaEm: Infinity }));
  const { x, y } = mundo.salas[sala].pessoas![0];
  Object.assign(mundo.heroi, { x, y: y + 5 });
  return rodar(mundo, 0.2).flatMap((e) => (e.tipo === 'conversou' ? [e.assunto] : []))[0];
}

describe('Regiões 5 e 6', () => {
  it('cada chefe entrega a arma que é fraqueza da região seguinte', () => {
    expect(SALAS['5-4'].inimigos.find((i) => i.especie === 'ogro')!.arma).toBe('laminaCurvaEpica');
    expect(SALAS['4-4'].inimigos.find((i) => i.especie === 'tecela')!.arma).toBe('espadaRetaRara');
  });

  it('o Ogro abre o corpo, e a couraça soma com o elmo do mesmo tipo', () => {
    const mundo = pronto();
    mundo.chefesVencidos = ['tecela'];
    Object.assign(mundo.heroi, { cabecaAberta: true, pecas: { elmoMare: 1 }, cabeca: 'elmoMare' });
    const lugares: LugarInimigo[] = [{ especie: 'ogro', x: 300, y: 300, peca: 'couracaBrasa' }];
    mundo.inimigos['1-1'] = mundoCom(lugares).inimigos['1-1'];
    expect(limpar(mundo)).toContainEqual({ tipo: 'chefeVencido', especie: 'ogro', primeiraVez: true });
    expect(mundo.heroi).toMatchObject({ corpoAberto: true, corpo: 'couracaBrasa' });
    expect(defesaDoHeroi(mundo.heroi, 'perfuracao')).toBe(24_000);
    mundo.heroi.pecas.couracaCasco = 1;
    expect(melhorCombinacao(mundo)).toBe(true);
    expect(mundo.heroi.corpo).toBe('couracaCasco');
  });

  it('arma épica já vem com uma habilidade; a estrela abre a segunda', () => {
    const { heroi } = criarMundo(1000, semCritico);
    expect(habilidadeAberta(heroi, 'laminaCurvaEpica', 'sede')).toBe(true);
    expect(habilidadeAberta(heroi, 'laminaCurvaEpica', 'olhoClinico')).toBe(false);
    expect(habilidadeAberta(heroi, 'laminaCurvaRara', 'ritmo')).toBe(false);
    heroi.estrelas = { laminaCurvaEpica: 1 };
    expect(habilidadeAberta(heroi, 'laminaCurvaEpica', 'olhoClinico')).toBe(true);
  });
});

describe('Luzes do Mangue', () => {
  it('cinco lampiões, só sem inimigo por perto, e a recompensa é um espaço', () => {
    const mundo = pronto();
    const espacos = mundo.heroi.espacos.length;
    mundo.heroi.armas.espadaRetaComum = 1;
    Object.assign(mundo.heroi, LAMPIOES[0]);
    expect(falar(mundo, '6-1')).toBe('luzesNova');
    LAMPIOES.forEach(({ sala, x, y }, i) => {
      expect(objetivos(mundo)[0].texto).toContain(`${i} de 5: ${sala}`);
      entrarNaSala(mundo, sala, semCritico, []);
      mundo.inimigos[sala].forEach((e) => Object.assign(e, { estado: 'morto', voltaEm: Infinity }));
      const [guarda] = mundo.inimigos[sala].filter((e) => e.especie === 'pescador');
      Object.assign(guarda, { estado: 'perseguir', x: x + 60, y, vida: 1e15, tonto: 5 });
      Object.assign(mundo.heroi, { x, y: y + 5 });
      expect(rodar(mundo, 0.1).some((e) => e.tipo === 'lampiaoAceso')).toBe(false);
      guarda.estado = 'morto';
      expect(rodar(mundo, 0.1)).toContainEqual({ tipo: 'lampiaoAceso', qual: i, acesos: i + 1 });
    });
    expect(falar(mundo, '6-1')).toBe('luzesPronta');
    expect(mundo.heroi.espacos).toHaveLength(espacos + 1);
    mundo.heroi.x += 200;
    rodar(mundo, 0.1);
    expect(falar(mundo, '6-1')).toBe('luzesFeita');
    expect(mundo.heroi.espacos).toHaveLength(espacos + 1);
  });
});

describe('Torre', () => {
  it('só abre com os seis chefes', () => {
    const mundo = pronto();
    mundo.chefesVencidos.pop();
    expect(entrarNaTorre(mundo, semCritico, [])).toBe(false);
    mundo.chefesVencidos.push('barqueiro');
    expect(temNovidade(mundo, 'corujao')).toBe(true);
    expect(falar(mundo, '1-3')).toBe('torreNova');
    expect(temNovidade(mundo, 'corujao')).toBe(false);
  });

  it('sobe sozinha a cada luta e abre o quinto espaço no topo, uma vez só', () => {
    const mundo = pronto();
    const espacos = mundo.heroi.espacos.length;
    expect(entrarNaTorre(mundo, semCritico, [])).toBe(true);
    for (let andar = 1; andar <= TORRE.andares; andar++) {
      expect(mundo.arena!.andar).toBe(andar);
      expect(regiaoAtual(mundo).nome).toBe(`Torre: andar ${andar}`);
      const eventos = limpar(mundo);
      expect(eventos).toContainEqual({ tipo: 'andarVencido', andar });
      if (andar < TORRE.andares) rodar(mundo, TORRE.subida);
    }
    expect(mundo.chefesVencidos).toContain('rubro');
    expect(mundo.chefesVencidos).toHaveLength(7);
    rodar(mundo, 3);
    expect(mundo.sala).toBe('torre');
    expect(mundo.heroi.espacos).toHaveLength(espacos + 1);
    Object.assign(mundo.heroi, { x: 20, y: 300 });
    rodar(mundo, 0.1);
    expect(mundo).toMatchObject({ sala: '1-3', arena: null });
    expect(entrarNaTorre(mundo, semCritico, [])).toBe(false);
  });

  it('cair volta para a porta sem perder o andar', () => {
    const mundo = pronto();
    mundo.torre.andar = 6;
    entrarNaTorre(mundo, semCritico, []);
    Object.assign(mundo.heroi.atributos, { vida: 1, dano: { corte: 0, perfuracao: 0, impacto: 0 } });
    mundo.heroi.vida = 1;
    Object.assign(mundo.heroi, { x: 330, y: 300 });
    rodar(mundo, 8);
    expect(mundo).toMatchObject({ sala: '1-3', arena: null, torre: { andar: 6 } });
  });

  it('cada andar é mais forte que o anterior do mesmo tipo', () => {
    expect(andarDaTorre(8).regiao.vida).toBeGreaterThan(andarDaTorre(7).regiao.vida);
    expect(new Set([1, 6, 11].map((a) => andarDaTorre(a).regiao.fraqueza)).size).toBe(3);
  });
});

describe('Caçada Sombria', () => {
  /** Vence a etapa: a leva de demônios e o chefe. */
  function vencerEtapa(mundo: Mundo): Evento[] {
    const eventos: Evento[] = [];
    const { etapas } = mundo.arena!;
    for (let i = 0; i < 200 && mundo.arena?.etapas === etapas; i++) {
      for (const e of inimigosAqui(mundo)) Object.assign(e, { vida: Math.min(e.vida, 1), casca: 0 });
      const alvo = inimigosAqui(mundo).find((e) => e.estado !== 'morto');
      if (alvo) Object.assign(mundo.heroi, { x: alvo.x - 20, y: alvo.y });
      eventos.push(...rodar(mundo, 0.1));
    }
    return eventos;
  }

  it('cada etapa é uma leva e o chefe da noite, e a seguinte é mais forte', () => {
    const mundo = pronto();
    expect(entrarNaCacada(mundo, diaDaCacada(mundo), semCritico, [])).toBe(true);
    const [chefe, ...demonios] = inimigosAqui(mundo);
    expect(chefe).toMatchObject({ estado: 'morto', especie: NOITES[diaDaCacada(mundo)].chefe });
    expect(demonios.map((d) => d.especie)).toEqual(CACADA.demonios);
    const { vidaMaxima } = demonios[0];
    const eventos = vencerEtapa(mundo);
    expect(eventos.filter((e) => e.tipo === 'chefeDaNoite')).toHaveLength(1);
    expect(eventos.some((e) => e.tipo === 'etapaVencida' && e.etapa === 1)).toBe(true);
    // O chefe daqui não é um dos seis: não abre porta nem conta vitória.
    expect(eventos.some((e) => e.tipo === 'chefeVencido')).toBe(false);
    Object.assign(mundo.heroi, { x: 300, y: 300 });
    rodar(mundo, CACADA.pausa + 0.05);
    for (const d of demonios) expect(distancia(d, { x: 300, y: 300 })).toBeGreaterThan(80);
    expect(demonios[0].vidaMaxima / vidaMaxima).toBeCloseTo(CACADA.cresce.vida);
  });

  it('guarda o recorde de cada chefe e paga cada meta uma vez; a mítica pede as seis regiões', () => {
    const mundo = pronto();
    const dia = diaDaCacada(mundo);
    const { mitica } = NOITES[dia];
    const acabar = (etapas: number) => {
      entrarNaCacada(mundo, dia, semCritico, []);
      Object.assign(mundo.arena!, { etapas, resta: 0.01 });
      return rodar(mundo, 0.05).find((e) => e.tipo === 'cacadaFim')!;
    };
    mundo.chefesVencidos = ['capitao'];
    const primeira = acabar(METAS[3].etapa);
    expect(primeira).toMatchObject({ recorde: true, caiu: false, copias: 4 });
    expect(primeira.metas).toHaveLength(3);
    expect(mundo.heroi.armas[mitica]).toBeUndefined();
    expect(mundo).toMatchObject({ sala: '1-2', arena: null, tinta: 60 });
    mundo.chefesVencidos = [...TORRE.chefes];
    expect(acabar(3).metas).toEqual([]);
    expect(acabar(METAS[3].etapa)).toMatchObject({ recorde: false, metas: [{ arma: mitica, copias: 1 }] });
    expect(acabar(METAS[3].etapa).metas).toEqual([]);
    expect(mundo.recordes[dia]).toBe(METAS[3].etapa);
    expect(mundo.heroi.armas[mitica]).toBe(1);
  });

  it('hoje só o chefe do dia; quem já caiu uma vez pode ser caçado sempre', () => {
    const mundo = pronto();
    const outro = (diaDaCacada(mundo) + 3) % 7;
    expect(entrarNaCacada(mundo, outro, semCritico, [])).toBe(false);
    mundo.recordes[outro] = 1;
    expect(entrarNaCacada(mundo, outro, semCritico, [])).toBe(true);
  });

  /** Chefe da noite em pé, com vida de sobra, e o herói colado nele. */
  function contra(dia: number): { mundo: Mundo; chefe: Mundo['inimigos']['1-1'][number] } {
    const mundo = pronto();
    mundo.recordes[dia] = 1;
    entrarNaCacada(mundo, dia, semCritico, []);
    const [chefe, ...demonios] = inimigosAqui(mundo);
    for (const d of demonios) d.estado = 'morto';
    rodar(mundo, CACADA.pausa + 0.05);
    Object.assign(chefe, { vida: chefe.vidaMaxima * 0.6, x: mundo.heroi.x + 20, y: mundo.heroi.y, especial: 99 });
    mundo.heroi.atributos.dano = { corte: 0, perfuracao: 0, impacto: 0 };
    mundo.heroi.armas = {};
    mundo.heroi.espacos.forEach((e) => (e.arma = null));
    return { mundo, chefe };
  }

  it('casca: segura os golpes, quebra e volta', () => {
    const { mundo, chefe } = contra(0);
    expect(chefe.casca).toBeGreaterThan(0);
    Object.assign(mundo.heroi, { armas: { laminaCurvaComum: 1 } });
    mundo.heroi.espacos[0].arma = 'laminaCurvaComum';
    const { vida } = chefe;
    expect(rodar(mundo, 1).some((e) => e.tipo === 'poder' && e.quebrou)).toBe(false);
    expect(chefe.vida).toBe(vida);
    chefe.casca = 1;
    expect(rodar(mundo, 1).some((e) => e.tipo === 'poder' && e.quebrou)).toBe(true);
    chefe.casca = 0;
    mundo.heroi.armas = {};
    mundo.heroi.espacos[0].arma = null;
    rodar(mundo, PODER.casca.volta + 0.2);
    expect(chefe.casca).toBeGreaterThan(0);
  });

  it('cura e roubo devolvem vida, veneno dói sem derrubar, máscara muda a fraqueza e tambor chama gente', () => {
    for (const dia of [1, 3]) {
      const { mundo, chefe } = contra(dia);
      mundo.heroi.vida = mundo.heroi.atributos.vida = 1e9;
      const { vida } = chefe;
      rodar(mundo, 4);
      expect(chefe.vida).toBeGreaterThan(vida);
    }
    const veneno = contra(5).mundo;
    veneno.heroi.vida = veneno.heroi.atributos.vida = 1e9;
    expect(rodar(veneno, 5).filter((e) => e.tipo === 'veneno').length).toBeGreaterThan(1);
    const caras = contra(4).mundo;
    const antes = regiaoAtual(caras).fraqueza;
    rodar(caras, PODER.caras + 0.1);
    expect(regiaoAtual(caras).fraqueza).not.toBe(antes);
    const { mundo } = contra(6);
    rodar(mundo, 0.1);
    expect(inimigosAqui(mundo).filter((i) => i.estado !== 'morto')).toHaveLength(1 + PODER.bando.quantos);
  });

  it('abre depois do Capitão, com a força da última região vencida', () => {
    const mundo = criarMundo(1000, semCritico);
    expect(entrarNaCacada(mundo, 0, semCritico, [])).toBe(false);
    expect(falar(mundo, '1-2')).toBe('tomoNova');
    mundo.chefesVencidos = ['capitao'];
    mundo.salasVisitadas.push('2-1');
    expect(temNovidade(mundo, 'tomo')).toBe(true);
    expect(entrarNaCacada(mundo, diaDaCacada(mundo), semCritico, [])).toBe(true);
    expect(regiaoAtual(mundo).tipoDanoAbsorvido).toBe('perfuracao');
    expect(mundo.salasVisitadas).not.toContain('cacada');
  });
});

describe('salvamento da Fase 6', () => {
  it('guarda tudo de novo, e fechar dentro da Torre abre na porta', () => {
    const mundo = pronto();
    Object.assign(mundo, { luzes: { estado: 'ativa', acesos: [0, 3] }, tomo: 'cacada', torre: { andar: 12, vista: true }, recordes: [0, 5, 0, 0, 9, 0, 0], metas: [0, 2, 0, 0, 3, 0, 0] });
    Object.assign(mundo.heroi, { corpoAberto: true, cabecaAberta: true, pecas: { couracaBrasa: 2 }, corpo: 'couracaBrasa' });
    entrarNaTorre(mundo, semCritico, []);
    const volta = restaurar(conferir(guardar(mundo, true))!, 1001, semCritico);
    expect(volta).toMatchObject({ sala: '1-3', arena: null, luzes: mundo.luzes, tomo: 'cacada', torre: mundo.torre, recordes: mundo.recordes, metas: mundo.metas });
    expect(volta.heroi).toMatchObject({ corpo: 'couracaBrasa', corpoAberto: true });
  });

  it('recorde antigo, em pontos, recomeça do zero', () => {
    const salvo = { ...guardar(criarMundo(1000, semCritico), true), versao: 6, recordes: [0, 45, 0, 0, 80, 0, 0], metas: undefined };
    expect(conferir(salvo)).toMatchObject({ recordes: [0, 0, 0, 0, 0, 0, 0], metas: [0, 0, 0, 0, 0, 0, 0] });
  });

  it('progresso da versão 3 abre com o novo zerado, e quem já venceu a Tecelã segue', () => {
    const mundo = criarMundo(1000, semCritico);
    const { corpo: _a, corpoAberto: _b, luzes: _c, tomo: _d, torre: _e, recordes: _f, metas: _g, ...antigo } = guardar(mundo, true);
    expect(conferir({ ...antigo, versao: 3 })).toEqual(guardar(mundo, true));
  });
});
