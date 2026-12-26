import { QUADROS_DO_EFEITO, VISUAL } from '../arte/espadas';
import type { IdArma } from '../dados/armas';
import { criar } from './dom';
import { imagem } from './imagens';

/** A espada grande, com o brilho ou os raios se mexendo. */
export function vitrine(id: IdArma): HTMLElement {
  const caixa = criar('div', 'vitrine');
  const { efeito } = VISUAL[id];
  const por = (nome: string, classe: string): HTMLImageElement => {
    const img = imagem(nome, 3, 230);
    img.classList.add(classe);
    caixa.append(img);
    return img;
  };
  if (efeito?.aura) por(`aura_${id}`, 'aura');
  por(`espada_${id}`, 'lamina');
  if (efeito) {
    caixa.classList.toggle('raios', efeito.jeito === 'raios');
    for (let i = 0; i < QUADROS_DO_EFEITO; i++) por(`efeito_${id}_${i}`, 'quadro').style.setProperty('--i', String(i));
  }
  return caixa;
}
