/** Peças básicas das telas feitas em HTML: botões, janelas e avisos. */
import { tocar } from '../som/som';

export function telas(): HTMLElement {
  return document.getElementById('telas')!;
}

export function criar<T extends keyof HTMLElementTagNameMap>(
  tag: T,
  classe = '',
  texto = '',
): HTMLElementTagNameMap[T] {
  const peca = document.createElement(tag);
  if (classe) peca.className = classe;
  if (texto) peca.textContent = texto;
  return peca;
}

export function botao(texto: string, aoTocar: () => void, classe = ''): HTMLButtonElement {
  const b = criar('button', classe, texto);
  b.type = 'button';
  b.addEventListener('click', () => {
    tocar('toque');
    aoTocar();
  });
  return b;
}

let abertos = 0;
/** Enquanto houver janela aberta, o jogo fica parado. */
export const temModal = (): boolean => abertos > 0;

/** Fecha ao tocar fora da caixa. Com `obrigatoria`, só os botões dela fecham. */
export function abrirModal(titulo: string, obrigatoria = false): { caixa: HTMLElement; fechar: () => void } {
  const fundo = criar('div', 'modal');
  const caixa = criar('div', 'caixa');
  caixa.append(criar('h2', '', titulo));
  fundo.append(caixa);
  telas().append(fundo);
  telas().querySelector('.avisos')?.replaceChildren();
  abertos++;
  let aberto = true;
  const fechar = () => {
    if (!aberto) return;
    aberto = false;
    abertos--;
    fundo.remove();
  };
  if (!obrigatoria) {
    fundo.append(criar('small', 'fora', 'Toque fora para fechar'));
    // O toque precisa começar e terminar fora: selecionar um texto e soltar fora não fecha.
    let comecouFora = false;
    fundo.addEventListener('pointerdown', (e) => (comecouFora = !caixa.contains(e.target as Node)));
    fundo.addEventListener('click', (e) => {
      if (!comecouFora || caixa.contains(e.target as Node)) return;
      tocar('toque');
      fechar();
    });
  }
  return { caixa, fechar };
}

/** Recado curto que some sozinho. */
export function avisar(texto: string, segundos = 3): void {
  let pilha = telas().querySelector<HTMLElement>('.avisos');
  if (!pilha) {
    pilha = criar('div', 'avisos');
    telas().append(pilha);
  }
  if (pilha.childElementCount >= 3) pilha.firstElementChild!.remove();
  const aviso = criar('div', 'aviso', texto);
  pilha.append(aviso);
  setTimeout(() => aviso.remove(), segundos * 1000);
}

/** Segundos em "2:05" ou "45". */
export function formatarTempo(segundos: number): string {
  const s = Math.ceil(segundos);
  return s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : String(s);
}
