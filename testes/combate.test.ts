import { describe, expect, it } from 'vitest';
import {
  ataqueDaArma,
  danoCausado,
  danoRecebido,
  defesaTotal,
  dps,
  golpe,
} from '../src/sistemas/combate';
import { formatar } from '../src/sistemas/numeros';

// Personagem real medido: corte absorvido 1900, impacto absorvido 2010.
const CORTE = 1900;
const IMPACTO = 2010;

describe('casos da seção 3 do plano', () => {
  const golpeCorte = golpe(CORTE, ataqueDaArma(3, 520));
  const golpeImpacto = golpe(IMPACTO, ataqueDaArma(7, 210));

  it('ataque da espada de impacto rara', () => expect(ataqueDaArma(7, 210)).toBe(1470));
  it('ataque da lâmina de corte épica', () => expect(ataqueDaArma(3, 520)).toBe(1560));
  it('golpe de corte', () => expect(golpeCorte).toBe(3460));
  it('golpe de corte em inimigo fraco', () =>
    expect(danoCausado(golpeCorte, 'fraco', false)).toBeCloseTo(6574, 6));
  it('mesmo golpe com crítico', () =>
    expect(Math.round(danoCausado(golpeCorte, 'fraco', true))).toBe(12359));
  it('impacto em inimigo resistente', () =>
    expect(danoCausado(golpeImpacto, 'resiste', false)).toBeCloseTo(348, 6));
  it('impacto normal com crítico', () =>
    expect(Math.round(danoCausado(golpeImpacto, 'normal', true))).toBe(6542));
  it('DPS com 3 armas', () => {
    const total = dps([
      { golpe: golpeImpacto, recarga: 1.8 },
      { golpe: 2945, recarga: 1.9 },
      { golpe: golpeCorte, recarga: 1.0 },
    ]);
    expect(Math.round(total)).toBe(6943);
  });
  it('defesa maior que o ataque', () => expect(danoRecebido(7, 2037)).toBe(0));
});

it('defesa soma o absorvido com as peças', () => expect(defesaTotal(10, [40, 80])).toBe(130));

describe('números na tela', () => {
  it.each([
    [0.25, '0,25'],
    [0.5, '0,5'],
    [10, '10'],
    [18.8, '18,8'],
    [999.96, '1,00K'],
    [1234, '1,23K'],
    [6542, '6,54K'],
    [12359, '12,4K'],
    [999_999, '1,00M'],
    [2_500_000_000, '2,50B'],
    [7e12, '7,00T'],
  ])('%d vira %s', (valor, texto) => expect(formatar(valor)).toBe(texto));
});
