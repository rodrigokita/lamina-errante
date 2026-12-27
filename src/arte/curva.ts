/** Curvas que passam por todos os pontos sem parar em nenhum: é o que deixa o movimento contínuo. */

/** `quando` em ordem crescente. Sai parado do primeiro ponto e chega parado no último. */
export function curva(quando: readonly number[], valores: readonly number[], t: number): number {
  const fim = quando.length - 1;
  if (t <= quando[0]) return valores[0];
  if (t >= quando[fim]) return valores[fim];
  let i = 0;
  while (t > quando[i + 1]) i++;
  const vao = quando[i + 1] - quando[i];
  const rumo = (k: number) => {
    if (k === 0 || k === fim) return 0;
    const antes = valores[k] - valores[k - 1];
    const depois = valores[k + 1] - valores[k];
    // Onde o movimento vira, ele para: sem isto passaria do ponto.
    return antes * depois <= 0 ? 0 : (valores[k + 1] - valores[k - 1]) / (quando[k + 1] - quando[k - 1]);
  };
  return hermite(valores[i], valores[i + 1], rumo(i) * vao, rumo(i + 1) * vao, (t - quando[i]) / vao);
}

/** Pontos em volta fechada, um por unidade: depois do último vem o primeiro. */
export function volta(valores: readonly number[], t: number): number {
  const n = valores.length;
  const i = Math.floor(t);
  const v = (k: number) => valores[(((i + k) % n) + n) % n];
  return hermite(v(0), v(1), (v(1) - v(-1)) / 2, (v(2) - v(0)) / 2, t - i);
}

function hermite(a: number, b: number, ma: number, mb: number, u: number): number {
  const u2 = u * u;
  const u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * ma + (3 * u2 - 2 * u3) * b + (u3 - u2) * mb;
}

export const entre = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Traz o ângulo, em graus, para a volta mais perto de `perto`. */
export const pertoDe = (giro: number, perto: number): number => giro - Math.round((giro - perto) / 360) * 360;

/** Parte do caminho que falta e que é andada em `dt`, igual em 60 ou 120 quadros por segundo. */
export const chegando = (dt: number, demora: number): number => 1 - Math.exp(-dt / demora);
