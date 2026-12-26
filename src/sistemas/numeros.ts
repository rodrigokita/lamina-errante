const LETRAS = ['', 'K', 'M', 'B', 'T'];

/** 1234 vira "1,23K". Abaixo de 10 mostra até duas casas; até mil, uma. */
export function formatar(valor: number): string {
  let letra = 0;
  let n = valor;
  while (Math.abs(n) >= 1000 && letra < LETRAS.length - 1) {
    n /= 1000;
    letra++;
  }
  let texto = arredondar(n, letra);
  // 999.999 arredonda para "1000K": sobe para "1,00M".
  if (Math.abs(Number(texto)) >= 1000 && letra < LETRAS.length - 1) {
    letra++;
    texto = arredondar(n / 1000, letra);
  }
  return texto.replace('.', ',') + LETRAS[letra];
}

function arredondar(n: number, letra: number): string {
  const tamanho = Math.abs(n);
  if (letra === 0) {
    const casas = tamanho < 10 ? 100 : 10;
    return String(Math.round(n * casas) / casas);
  }
  return n.toFixed(tamanho >= 100 ? 0 : tamanho >= 10 ? 1 : 2);
}
