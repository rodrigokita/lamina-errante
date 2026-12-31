import { describe, expect, it } from 'vitest';
import { ATRIBUTOS_INICIAIS, RETORNO } from '../src/dados/balanceamento';
import { MARCOS, MARCOS_ANTIGOS } from '../src/dados/marcos';
import { converterForca } from '../src/sistemas/escala';
import { criarMundo, espacoCom, type Mundo } from '../src/sistemas/estado';
import { conferir, deCodigo, guardar, paraCodigo, restaurar } from '../src/sistemas/salvar';
import { semCritico } from './apoio';

function partidaAvancada(): Mundo {
  const mundo = criarMundo(5000, semCritico);
  mundo.sala = '1-3';
  mundo.jogado = 640;
  mundo.salasVisitadas = ['1-1', '1-2', '1-3', '1-4'];
  mundo.chefesVencidos = ['capitao'];
  mundo.heroi.atributos.dano.corte = 41.2;
  mundo.heroi.atributos.vida = 380;
  Object.assign(mundo.heroi, { x: 200, y: 333, vida: 120 });
  mundo.heroi.armas = { laminaCurvaComum: 14, espadaRetaComum: 1 };
  mundo.heroi.estrelas = { laminaCurvaComum: 2 };
  mundo.heroi.espacos = [
    espacoCom('espadaRetaComum', true),
    espacoCom('laminaCurvaComum'),
  ];
  Object.assign(mundo.inimigos['1-2'][6], { estado: 'morto', voltaEm: 5000 + RETORNO.elite });
  return mundo;
}

describe('salvar', () => {
  const mundo = partidaAvancada();
  const salvo = guardar(mundo, true);

  it('fechar e abrir não perde nada', () => {
    const volta = restaurar(conferir(structuredClone(salvo))!, 5010, semCritico);
    expect(volta.heroi).toEqual(mundo.heroi);
    expect(guardar(volta, true)).toEqual({ ...salvo, salvoEm: 5010 });
  });

  it('progresso da versão antiga abre sem perder nada', () => {
    const { estrelas: _, fixos: __, ...antigo } = salvo;
    expect(conferir({ ...antigo, versao: 1 })).toEqual({ ...salvo, estrelas: {}, fixos: [false, false], atributos: converterForca(salvo.atributos) });
  });

  it('até a versão 7 os números eram maiores: a força passa para o mesmo ponto do caminho novo, uma vez só', () => {
    MARCOS_ANTIGOS.forEach((antes, i) => {
      const lido = conferir({ ...salvo, versao: 7, atributos: antes })!;
      expect(lido.atributos).toEqual(MARCOS[i]);
      expect(conferir(lido)!.atributos).toEqual(MARCOS[i]);
    });
    // Quem acabou de começar continua como estava, e quem está no meio fica no meio.
    expect(converterForca(ATRIBUTOS_INICIAIS)).toEqual(ATRIBUTOS_INICIAIS);
    const meio = converterForca({ ...MARCOS_ANTIGOS[3], vida: 1_065_000 });
    expect(meio.vida).toBe(113_000);
    // Passou do topo da Torre: nada de infinito nem de perder força.
    const alem = converterForca({ ...MARCOS_ANTIGOS[6], vida: 1e9 });
    expect(alem.vida).toBeGreaterThan(MARCOS[6].vida);
    expect(alem.vida).toBeLessThan(MARCOS[6].vida * 2);
  });

  it('o retorno conta com o jogo fechado', () => {
    expect(restaurar(salvo, 5000 + RETORNO.elite - 1, semCritico).inimigos['1-2'][6].estado).toBe('morto');
    expect(restaurar(salvo, 5000 + RETORNO.elite, semCritico).inimigos['1-2'][6].estado).toBe('parado');
  });

  it('relógio atrasado não deixa inimigo sumido por horas', () => {
    expect(restaurar(salvo, 10, semCritico).inimigos['1-2'][6].voltaEm).toBe(10 + RETORNO.elite);
  });

  it('quem fecha caído abre no santuário', () => {
    const caido = partidaAvancada();
    Object.assign(caido.heroi, { vida: 0, caido: 1 });
    expect(guardar(caido, true)).toMatchObject({ sala: '1-1', vida: 380 });
  });

  it('código de texto vai e volta, mesmo com linhas quebradas', () => {
    const codigo = paraCodigo(salvo);
    expect(deCodigo(codigo)).toEqual(salvo);
    expect(deCodigo(` ${codigo.slice(0, 40)}\n${codigo.slice(40)} `)).toEqual(salvo);
  });

  it('recusa código cortado, estranho ou estragado', () => {
    const codigo = paraCodigo(salvo);
    for (const ruim of ['', 'oi', codigo.slice(0, -5), codigo.replace('LAMINA', 'OUTRO')]) {
      expect(deCodigo(ruim)).toBeNull();
    }
    for (const mudanca of [{ versao: 99 }, { sala: '9-9' }, { vida: Number.NaN }, { atributos: null }, { espacos: [] }]) {
      expect(conferir({ ...salvo, ...mudanca })).toBeNull();
    }
    expect(conferir(null)).toBeNull();
  });
});
