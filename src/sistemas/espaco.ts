import { PESO_VERTICAL } from '../dados/balanceamento';

export interface Ponto {
  x: number;
  y: number;
}

export function distancia(a: Ponto, b: Ponto): number {
  return Math.hypot(b.x - a.x, (b.y - a.y) * PESO_VERTICAL);
}

export function limitar(valor: number, minimo: number, maximo: number): number {
  return Math.min(Math.max(valor, minimo), maximo);
}

/** Ângulo no chão, em radianos. */
export function angulo(de: Ponto, para: Ponto): number {
  return Math.atan2((para.y - de.y) * PESO_VERTICAL, para.x - de.x);
}

export function dentroDoArco(
  origem: Ponto,
  direcao: number,
  alvo: Ponto,
  alcance: number,
  meioArcoGraus: number,
): boolean {
  if (distancia(origem, alvo) > alcance) return false;
  const diferenca = angulo(origem, alvo) - direcao;
  const menor = Math.abs(Math.atan2(Math.sin(diferenca), Math.cos(diferenca)));
  return menor <= (meioArcoGraus * Math.PI) / 180;
}

/** Transforma o arrasto do dedo em direção, com força de 0 a 1. */
export function vetorDoControle(dx: number, dy: number, raio: number, zonaMorta: number): Ponto {
  const tamanho = Math.hypot(dx, dy);
  if (tamanho <= zonaMorta) return { x: 0, y: 0 };
  const forca = Math.min(1, (tamanho - zonaMorta) / (raio - zonaMorta));
  return { x: (dx / tamanho) * forca, y: (dy / tamanho) * forca };
}
