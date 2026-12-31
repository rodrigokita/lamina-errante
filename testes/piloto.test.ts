import { describe, expect, it } from 'vitest';
import { sorteFixa } from '../ferramentas/robo';
import { ORDEM_SALAS, SALAS, type IdSala } from '../src/dados/regioes';
import { criarMundo, inimigosAqui, type Evento, type Mundo } from '../src/sistemas/estado';
import { entrarNaSala } from '../src/sistemas/mapa';
import { atualizar } from '../src/sistemas/mundo';
import { daConta, rumoSozinho } from '../src/sistemas/piloto';
import { restaurar } from '../src/sistemas/salvar';
import { criarTeste } from '../src/sistemas/teste';
import { semCritico } from './apoio';

function deixar(mundo: Mundo, minutos: number, semente = 1): Evento[] {
  const sorte = sorteFixa(semente);
  const eventos: Evento[] = [];
  for (let t = 0; t < minutos * 60; t += 1 / 30) eventos.push(...atualizar(mundo, null, 1 / 30, sorte));
  return eventos;
}
const conta = (eventos: Evento[], tipo: Evento['tipo']) => eventos.filter((e) => e.tipo === tipo).length;

describe('modo automático', () => {
  it('do começo do jogo, caça sozinho na primeira sala sem cair, sem sair dela e sem conversar', () => {
    const mundo = criarMundo(0, sorteFixa(1));
    const eventos = deixar(mundo, 10);
    expect(mundo.sala).toBe('1-1');
    expect(conta(eventos, 'morte')).toBeGreaterThan(60);
    expect(conta(eventos, 'heroiCaiu')).toBe(0);
    expect(conta(eventos, 'mudouSala') + conta(eventos, 'conversou') + conta(eventos, 'portaTrancada')).toBe(0);
    expect(mundo.heroi.atributos.dano.corte).toBeGreaterThan(20);
  });

  it('em toda sala comum, quem está na hora de estar ali ganha força e quase não cai', () => {
    const linhas: string[] = [];
    for (const sala of ORDEM_SALAS.filter((s) => !s.endsWith('-4'))) {
      const regiao = SALAS[sala].regiao as 1;
      const mundo = restaurar(criarTeste({ onde: 'regiao', regiao }, 0), 0, sorteFixa(3));
      if (regiao === 1) Object.assign(mundo.heroi.atributos, { vida: 300, dano: { corte: 40, perfuracao: 0, impacto: 0 } });
      entrarNaSala(mundo, sala, semCritico, []);
      Object.assign(mundo.heroi, { x: 90, y: 300 });
      const eventos = deixar(mundo, 5);
      linhas.push(`${sala}: ${conta(eventos, 'morte')} vencidos, ${conta(eventos, 'heroiCaiu')} quedas`);
      expect(conta(eventos, 'morte'), sala).toBeGreaterThan(25);
      expect(conta(eventos, 'heroiCaiu'), sala).toBeLessThanOrEqual(1);
    }
    console.log(linhas.join('\n'));
  });

  it('não puxa briga com quem não consegue vencer', () => {
    const mundo = criarMundo(0, semCritico);
    entrarNaSala(mundo, '1-3', semCritico, []);
    const elite = inimigosAqui(mundo).find((i) => i.especie === 'elite')!;
    expect(daConta(mundo, elite)).toBe(false);
    for (const i of inimigosAqui(mundo)) if (i !== elite) Object.assign(i, { estado: 'morto', voltaEm: 1e9 });
    mundo.heroi.x = 90;
    deixar(mundo, 0.5);
    expect(elite).toMatchObject({ estado: 'parado', vida: elite.vidaMaxima });
    mundo.heroi.atributos.dano.corte = 500;
    expect(daConta(mundo, elite)).toBe(true);
    deixar(mundo, 0.5);
    expect(elite.estado).toBe('morto');
  });

  it('na sala do chefe não vai para cima: essa luta é do jogador', () => {
    for (const sala of ['1-4', '6-4'] as IdSala[]) {
      const mundo = criarMundo(0, semCritico);
      entrarNaSala(mundo, sala, semCritico, []);
      Object.assign(mundo.heroi, { x: 62, y: 300 });
      expect(rumoSozinho(mundo)).toEqual({ x: 0, y: 0 });
    }
  });
});
