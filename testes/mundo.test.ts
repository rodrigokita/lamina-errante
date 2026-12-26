import { describe, expect, it } from 'vitest';
import { ATRIBUTOS_INICIAIS, HEROI, RETORNO } from '../src/dados/balanceamento';
import { INIMIGOS } from '../src/dados/inimigos';
import { REGIAO_1, SALA_1_1, type DadosSala } from '../src/dados/regioes';
import { absorver, sortearPremio } from '../src/sistemas/absorcao';
import { distancia, vetorDoControle } from '../src/sistemas/espaco';
import { atualizar, criarMundo, type Evento, type Mundo } from '../src/sistemas/mundo';

const PARADO = { x: 0, y: 0 };
const PASSO = 1 / 60;
/** Sempre dá prêmio de dano aos inimigos e nunca dá crítico. */
const semCritico = () => 0.4;

function salaCom(inimigos: DadosSala['inimigos']): DadosSala {
  return { ...SALA_1_1, inimigos };
}

function rodar(mundo: Mundo, segundos: number, direcao = PARADO, sorte = semCritico): Evento[] {
  const eventos: Evento[] = [];
  for (let t = 0; t < segundos; t += PASSO) eventos.push(...atualizar(mundo, direcao, PASSO, sorte));
  return eventos;
}

/** Sorte com semente, para a partida ser sempre igual. */
function sorteFixa(semente: number): () => number {
  let s = semente;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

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

  it('cortar uma planta dá força na hora', () => {
    const { x, y } = SALA_1_1.santuario;
    const mundo = criarMundo(REGIAO_1, salaCom([{ especie: 'planta', x: x + 20, y }]), semCritico);
    const eventos = atualizar(mundo, PARADO, PASSO, semCritico);
    expect(eventos.map((e) => e.tipo)).toEqual(['ataque', 'golpe', 'morte']);
    expect(mundo.heroi.atributos.dano.corte).toBe(0.5);
  });
});

describe('espadachim', () => {
  const { x, y } = SALA_1_1.santuario;
  const criar = () => criarMundo(REGIAO_1, salaCom([{ especie: 'espadachim', x: x + 60, y }]), semCritico);

  it('persegue e avisa por 0,4 s antes de bater', () => {
    const mundo = criar();
    let aviso = 0;
    let feriu = false;
    for (let t = 0; t < 5 && !feriu; t += PASSO) {
      if (mundo.inimigos[0].estado === 'preparar') aviso += PASSO;
      feriu = atualizar(mundo, PARADO, PASSO, semCritico).some((e) => e.tipo === 'heroiFerido');
    }
    expect(feriu).toBe(true);
    expect(aviso).toBeGreaterThanOrEqual(INIMIGOS.espadachim.preparo - PASSO);
  });

  it('erra o golpe se o herói andar para longe durante o aviso', () => {
    const mundo = criar();
    while (mundo.inimigos[0].estado !== 'preparar') atualizar(mundo, PARADO, PASSO, semCritico);
    const eventos = rodar(mundo, INIMIGOS.espadachim.preparo + 0.1, { x: 0, y: 1 });
    expect(eventos.some((e) => e.tipo === 'heroiFerido')).toBe(false);
  });

  it('volta depois do tempo marcado, mas nunca em cima do herói', () => {
    const mundo = criar();
    mundo.inimigos[0].vida = 1;
    rodar(mundo, 3);
    expect(mundo.inimigos[0].estado).toBe('morto');
    mundo.heroi.x = mundo.inimigos[0].casa.x;
    rodar(mundo, RETORNO.comum + 1);
    expect(mundo.inimigos[0].estado).toBe('morto');
    mundo.heroi.x += 200;
    rodar(mundo, 0.1);
    expect(mundo.inimigos[0].estado).toBe('parado');
    expect(mundo.inimigos[0].vida).toBe(REGIAO_1.vida);
  });
});

describe('queda e renascimento', () => {
  it('cai, renasce no santuário com vida cheia e não perde atributos', () => {
    const { x, y } = SALA_1_1.santuario;
    const mundo = criarMundo(REGIAO_1, salaCom([{ especie: 'espadachim', x: x + 60, y }]), semCritico);
    mundo.heroi.atributos.dano.corte = 3;
    mundo.heroi.vida = 1;
    mundo.heroi.x += 40;
    mundo.heroi.arma.recarga = 99;
    const eventos = rodar(mundo, 1.5);
    expect(eventos.some((e) => e.tipo === 'heroiCaiu')).toBe(true);
    const depois = rodar(mundo, HEROI.tempoCaido);
    expect(depois.some((e) => e.tipo === 'heroiRenasceu')).toBe(true);
    expect(mundo.heroi).toMatchObject({ x, y, vida: 100, caido: 0 });
    expect(mundo.heroi.atributos.dano.corte).toBe(3);
  });
});

describe('controle', () => {
  it('ignora tremor do dedo e nunca passa da força máxima', () => {
    expect(vetorDoControle(2, 2, 40, 6)).toEqual({ x: 0, y: 0 });
    const v = vetorDoControle(300, 400, 40, 6);
    expect(Math.hypot(v.x, v.y)).toBeCloseTo(1);
  });
});

describe('robô jogando por 5 minutos', () => {
  it.each([1, 2, 3, 4, 5])('partida %d: fica mais forte e nada quebra', (semente) => {
    const sorte = sorteFixa(semente);
    const mundo = criarMundo(REGIAO_1, SALA_1_1, sorte);
    let mortes = 0;
    let quedas = 0;
    for (let t = 0; t < 300; t += PASSO) {
      const { heroi } = mundo;
      const alvo = mundo.inimigos
        .filter((i) => i.estado !== 'morto')
        .sort((a, b) => distancia(heroi, a) - distancia(heroi, b))[0];
      let direcao = PARADO;
      if (alvo && distancia(heroi, alvo) > 30) {
        const d = Math.hypot(alvo.x - heroi.x, alvo.y - heroi.y);
        direcao = { x: (alvo.x - heroi.x) / d, y: (alvo.y - heroi.y) / d };
      }
      for (const e of atualizar(mundo, direcao, PASSO, sorte)) {
        if (e.tipo === 'morte') mortes++;
        if (e.tipo === 'heroiCaiu') quedas++;
      }
      expect(Number.isFinite(heroi.x + heroi.y + heroi.vida)).toBe(true);
      expect(heroi.vida).toBeLessThanOrEqual(heroi.atributos.vida);
    }
    console.log(`semente ${semente}: ${mortes} derrotados, ${quedas} quedas, corte ${mundo.heroi.atributos.dano.corte}, vida ${mundo.heroi.atributos.vida}`);
    expect(mortes).toBeGreaterThan(30);
    expect(mundo.heroi.atributos.dano.corte).toBeGreaterThan(5);
    expect(mundo.inimigos).toHaveLength(SALA_1_1.inimigos.length);
  });
});
