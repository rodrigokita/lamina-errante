import { describe, expect, it } from 'vitest';
import { ATRIBUTOS_INICIAIS, HEROI, RETORNO } from '../src/dados/balanceamento';
import { INIMIGOS } from '../src/dados/inimigos';
import { ORDEM_SALAS, REGIAO_1, SALAS, SANTUARIO } from '../src/dados/regioes';
import { absorver, sortearPremio } from '../src/sistemas/absorcao';
import { dpsDoHeroi, equipar, ganharCopia, golpeDaArma } from '../src/sistemas/armas';
import { dentroDaLinha, distancia, vetorDoControle } from '../src/sistemas/espaco';
import { criarMundo, inimigosAqui } from '../src/sistemas/estado';
import { chamarChefes, temChefeMorto } from '../src/sistemas/inimigos';
import { bandeiras } from '../src/sistemas/mapa';
import { atualizar } from '../src/sistemas/mundo';
import { mundoCom, PARADO, PASSO, rodar, semCritico } from './apoio';

const { x, y } = SANTUARIO;

describe('absorção', () => {
  it('soma só no atributo certo e não altera o original', () => {
    const depois = absorver(ATRIBUTOS_INICIAIS, { atributo: 'dano', tipo: 'corte', valor: 4 });
    expect(depois.dano).toEqual({ corte: 4, perfuracao: 0, impacto: 0 });
    expect(depois.vida).toBe(100);
    expect(ATRIBUTOS_INICIAIS.dano.corte).toBe(0);
  });

  it('prêmios da Região 1 seguem o plano', () => {
    expect(sortearPremio(REGIAO_1, 1, 0.2)).toEqual({ atributo: 'dano', tipo: 'corte', valor: 1 });
    expect(sortearPremio(REGIAO_1, 1, 0.6)).toEqual({ atributo: 'vida', valor: 10 });
    expect(sortearPremio(REGIAO_1, 1, 0.85)).toEqual({ atributo: 'regeneracao', valor: 0.2 });
    expect(sortearPremio(REGIAO_1, 1, 0.95)).toEqual({ atributo: 'defesa', tipo: 'corte', valor: 0.5 });
  });

  it('a planta dá um quinto do que dá um espadachim', () => {
    const mundo = mundoCom([{ especie: 'planta', x: x + 20, y }]);
    expect(atualizar(mundo, PARADO, PASSO, semCritico).map((e) => e.tipo)).toEqual(['ataque', 'golpe', 'morte']);
    expect(mundo.heroi.atributos.dano.corte).toBeCloseTo(0.2);
  });
});

describe('espadachim', () => {
  const criar = () => mundoCom([{ especie: 'espadachim', x: x + 60, y }]);

  it('persegue e avisa por 0,4 s antes de bater', () => {
    const mundo = criar();
    let aviso = 0;
    let feriu = false;
    for (let t = 0; t < 5 && !feriu; t += PASSO) {
      if (inimigosAqui(mundo)[0].estado === 'preparar') aviso += PASSO;
      feriu = atualizar(mundo, PARADO, PASSO, semCritico).some((e) => e.tipo === 'heroiFerido');
    }
    expect(feriu).toBe(true);
    expect(aviso).toBeGreaterThanOrEqual(INIMIGOS.espadachim.preparo - PASSO);
  });

  it('erra o golpe se o herói andar para longe durante o aviso', () => {
    const mundo = criar();
    while (inimigosAqui(mundo)[0].estado !== 'preparar') atualizar(mundo, PARADO, PASSO, semCritico);
    const eventos = rodar(mundo, INIMIGOS.espadachim.preparo + 0.1, { x: 0, y: 1 });
    expect(eventos.some((e) => e.tipo === 'heroiFerido')).toBe(false);
  });

  it('volta depois do tempo marcado, mas nunca em cima do herói', () => {
    const mundo = criar();
    const [inimigo] = inimigosAqui(mundo);
    inimigo.vida = 1;
    rodar(mundo, 3);
    expect(inimigo.estado).toBe('morto');
    mundo.heroi.x = inimigo.casa.x;
    rodar(mundo, RETORNO.comum + 1);
    expect(inimigo.estado).toBe('morto');
    mundo.heroi.x += 200;
    rodar(mundo, 0.1);
    expect(inimigo.estado).toBe('parado');
    expect(inimigo.vida).toBe(REGIAO_1.vida);
  });
});

describe('armas', () => {
  it('inimigo armado dá uma cópia, sem atributo, e o golpe sobe', () => {
    const mundo = mundoCom([{ especie: 'armado', x: x + 20, y, arma: 'laminaCurvaComum' }]);
    inimigosAqui(mundo)[0].vida = 1;
    atualizar(mundo, PARADO, PASSO, semCritico);
    expect(mundo.heroi.armas.laminaCurvaComum).toBe(2);
    expect(mundo.heroi.atributos).toEqual(ATRIBUTOS_INICIAIS);
    expect(golpeDaArma(mundo.heroi, 'laminaCurvaComum')).toBe(20);
    expect(dpsDoHeroi(mundo.heroi)).toBe(20);
  });

  it('equipar troca de lugar e recusa o que o herói não tem', () => {
    const { heroi } = mundoCom([]);
    expect(equipar(heroi, 'espadaRetaComum', 0)).toBe(false);
    ganharCopia(heroi, 'espadaRetaComum');
    expect(heroi.espacos.map((e) => e.arma)).toEqual(['laminaCurvaComum']);
    expect(equipar(heroi, 'espadaRetaComum', 1)).toBe(false);
    heroi.espacos.push({ arma: 'espadaRetaComum', recarga: 0 });
    expect(equipar(heroi, 'espadaRetaComum', 0)).toBe(true);
    expect(heroi.espacos.map((e) => e.arma)).toEqual(['espadaRetaComum', 'laminaCurvaComum']);
  });

  it('espada reta atravessa em linha e não pega quem está do lado', () => {
    const origem = { x: 0, y: 0 };
    expect(dentroDaLinha(origem, 0, { x: 60, y: 4 }, 70, 12)).toBe(true);
    expect(dentroDaLinha(origem, 0, { x: 60, y: 20 }, 70, 12)).toBe(false);
    expect(dentroDaLinha(origem, 0, { x: -30, y: 0 }, 70, 12)).toBe(false);
  });
});

describe('salas', () => {
  it('cada passagem leva a um ponto seguro e tem caminho de volta', () => {
    for (const sala of ORDEM_SALAS) {
      for (const { para } of SALAS[sala].passagens) {
        if (!para) continue;
        const destino = SALAS[para.sala];
        expect(destino.passagens.some((p) => p.para?.sala === sala)).toBe(true);
        for (const p of destino.passagens) expect(Math.abs(p.x - para.x)).toBeGreaterThan(14);
        for (const i of destino.inimigos) {
          expect(distancia(para, i), `${sala} -> ${para.sala}`).toBeGreaterThan(INIMIGOS[i.especie].visao);
        }
      }
    }
  });

  it('atravessar muda de sala e os mortos continuam contando', () => {
    const mundo = mundoCom([{ especie: 'espadachim', x: x + 60, y }]);
    const [inimigo] = inimigosAqui(mundo);
    inimigo.vida = 1;
    rodar(mundo, 3);
    expect(bandeiras(mundo, '1-1')).toHaveLength(1);
    Object.assign(mundo.heroi, { x: 640, y: 300 });
    expect(rodar(mundo, 0.5, { x: 1, y: 0 })).toContainEqual({ tipo: 'mudouSala', sala: '1-2', primeiraVez: true });
    mundo.agora += RETORNO.comum;
    Object.assign(mundo.heroi, { x: 40, y: 300 });
    rodar(mundo, 0.5, { x: -1, y: 0 });
    expect(mundo.sala).toBe('1-1');
    expect(inimigosAqui(mundo)[0].estado).toBe('parado');
    expect(bandeiras(mundo, '1-1')).toHaveLength(0);
  });

  it('a saída da Região 1 fica trancada e avisa uma vez só', () => {
    const mundo = criarMundo(0, semCritico);
    mundo.sala = '1-4';
    inimigosAqui(mundo).forEach((i) => Object.assign(i, { estado: 'morto', voltaEm: 9999 }));
    Object.assign(mundo.heroi, { x: 520, y: 300 });
    const avisos = rodar(mundo, 2, { x: 1, y: 0 }).filter((e) => e.tipo === 'portaTrancada');
    expect(avisos).toEqual([{ tipo: 'portaTrancada', motivo: 'Vença o chefe da Região 1' }]);
  });
});

describe('chefe', () => {
  function noChefe() {
    const mundo = criarMundo(0, semCritico);
    mundo.sala = '1-4';
    const chefe = inimigosAqui(mundo)[2];
    Object.assign(mundo.heroi, { x: 320, y: 300 });
    return { mundo, chefe };
  }

  it('derrota quem chega cedo demais e recupera a vida', () => {
    const { mundo, chefe } = noChefe();
    const eventos = rodar(mundo, 15);
    expect(eventos).toContainEqual({ tipo: 'heroiCaiu', dica: 'chefe' });
    expect(mundo.sala).toBe('1-1');
    expect(chefe.vida).toBe(chefe.vidaMaxima);
  });

  it('usa os dois ataques e resiste a corte pela metade', () => {
    const { mundo } = noChefe();
    mundo.heroi.atributos.vida = mundo.heroi.vida = 1e6;
    const eventos = rodar(mundo, 20);
    Object.assign(mundo.heroi, { x: 200, y: 380 });
    eventos.push(...rodar(mundo, 6, { x: -0.6, y: 0 }));
    const jeitos = new Set(eventos.flatMap((e) => (e.tipo === 'chefeGolpeou' ? [e.jeito] : [])));
    expect(jeitos).toEqual(new Set(['giro', 'investida']));
    expect(eventos.find((e) => e.tipo === 'golpe' && e.inimigo === 2)).toMatchObject({ dano: 5, relacao: 'resisteLeve' });
  });

  it('vencer abre a Arma 2 com a espada reta, só na primeira vez', () => {
    const { mundo, chefe } = noChefe();
    for (const vez of [1, 2]) {
      Object.assign(chefe, { estado: 'parado', vida: 1, x: 310, y: 300 });
      mundo.heroi.espacos.forEach((e) => (e.recarga = 0));
      const eventos = atualizar(mundo, PARADO, PASSO, semCritico);
      expect(eventos).toContainEqual({ tipo: 'chefeVencido', especie: 'capitao', primeiraVez: vez === 1 });
    }
    expect(mundo.heroi.espacos.map((e) => e.arma)).toEqual(['laminaCurvaComum', 'espadaRetaComum']);
    expect(mundo.heroi.armas.espadaRetaComum).toBe(2);
  });

  it('chamar de volta não espera nem apaga o prêmio, e não nasce em cima do herói', () => {
    const { mundo, chefe } = noChefe();
    expect(temChefeMorto(mundo)).toBe(false);
    Object.assign(chefe, { estado: 'parado', vida: 1, x: 310, y: 300 });
    atualizar(mundo, PARADO, PASSO, semCritico);
    Object.assign(mundo.heroi, chefe.casa);
    chamarChefes(mundo, semCritico);
    rodar(mundo, 1);
    expect(chefe.estado).toBe('morto');
    mundo.heroi.x = 30;
    chamarChefes(mundo, semCritico);
    expect(chefe).toMatchObject({ estado: 'parado', vida: chefe.vidaMaxima });
    expect(mundo.heroi.armas.espadaRetaComum).toBe(1);
    expect(temChefeMorto(mundo)).toBe(false);
  });
});

it('cai, renasce no santuário com vida cheia e não perde atributos', () => {
  const mundo = mundoCom([{ especie: 'espadachim', x: x + 150, y }]);
  mundo.heroi.atributos.dano.corte = 3;
  mundo.heroi.vida = 1;
  mundo.heroi.x += 130;
  mundo.heroi.espacos[0].recarga = 99;
  expect(rodar(mundo, 1.5).some((e) => e.tipo === 'heroiCaiu')).toBe(true);
  expect(rodar(mundo, HEROI.tempoCaido).some((e) => e.tipo === 'heroiRenasceu')).toBe(true);
  expect(mundo.heroi).toMatchObject({ x, y, vida: 100, caido: 0 });
  expect(mundo.heroi.atributos.dano.corte).toBe(3);
});

it('controle ignora tremor do dedo e nunca passa da força máxima', () => {
  expect(vetorDoControle(2, 2, 40, 6)).toEqual({ x: 0, y: 0 });
  const v = vetorDoControle(300, 400, 40, 6);
  expect(Math.hypot(v.x, v.y)).toBeCloseTo(1);
});
