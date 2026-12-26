import type { DadosRegiao } from '../dados/regioes';
import type { TipoDano } from '../dados/tipos';
import { criar, telas } from './dom';
import { ICONE_TIPO } from './icones';
import { imagem } from './imagens';

const DURACAO = 3000;

/** Pincelada preta que apresenta a região ao entrar. */
export function mostrarFaixa(regiao: DadosRegiao): void {
  telas().querySelector('.faixa')?.remove();
  const faixa = criar('div', 'faixa');
  const dica = (texto: string, tipo: TipoDano | null) => {
    const peca = criar('span', '', `${texto}: `);
    if (tipo) peca.append(imagem(ICONE_TIPO[tipo], 1.4));
    else peca.append('nenhuma');
    return peca;
  };
  const dicas = criar('div', 'dicas');
  dicas.append(dica('Inimigos usam', regiao.inimigosUsam), dica('Fraqueza', regiao.fraqueza));
  faixa.append(criar('strong', '', regiao.nome), dicas);
  telas().append(faixa);
  setTimeout(() => faixa.remove(), DURACAO);
}
