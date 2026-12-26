import type { Fala } from '../dados/textos';
import { botao, criar, telas } from './dom';
import { imagem } from './imagens';

let cancelarAtual: (() => void) | null = null;

/** Mostra as falas uma por vez. Termina quando a última é tocada ou ao pular. */
export function mostrarFalas(falas: Fala[], comPular = true): Promise<void> {
  mostrarFalas.cancelar();
  return new Promise((pronto) => {
    const fundo = criar('div', 'dialogo');
    const retrato = criar('div', 'retrato');
    const nome = criar('strong');
    const texto = criar('p');
    const corpo = criar('div', 'fala');
    corpo.append(nome, texto, criar('span', 'seguir', 'Toque para continuar ▸'));
    const caixa = criar('div', 'balao');
    caixa.append(retrato, corpo);
    fundo.append(caixa);

    const terminar = () => {
      if (cancelarAtual !== terminar) return;
      cancelarAtual = null;
      fundo.remove();
      pronto();
    };
    cancelarAtual = terminar;

    let i = 0;
    const mostrar = () => {
      const fala = falas[i];
      nome.textContent = fala.quem;
      texto.textContent = fala.texto;
      const desenho = imagem(fala.retrato, 1);
      // Os chefes têm retrato maior: precisam de menos aumento.
      retrato.replaceChildren(imagem(fala.retrato, desenho.width < 30 ? 3 : 2));
    };
    fundo.addEventListener('click', () => {
      i++;
      if (i < falas.length) mostrar();
      else terminar();
    });
    if (comPular && falas.length > 1) {
      const pular = botao('Pular', terminar, 'fraco pequeno');
      pular.addEventListener('click', (e) => e.stopPropagation());
      corpo.append(pular);
    }
    mostrar();
    telas().append(fundo);
  });
}

mostrarFalas.cancelar = (): void => cancelarAtual?.();
/** O jogo também para durante uma conversa. */
export const temConversa = (): boolean => cancelarAtual !== null;
