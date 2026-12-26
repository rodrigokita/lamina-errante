import type { Heroi } from '../sistemas/estado';
import { formatar } from '../sistemas/numeros';
import { TEXTOS } from '../dados/textos';
import { criar, telas } from './dom';
import { imagem } from './imagens';

const LINHAS: [string, (heroi: Heroi) => number][] = [
  ['icone_vida', (h) => h.atributos.vida],
  ['icone_regeneracao', (h) => h.atributos.regeneracao],
  ['icone_corte', (h) => h.atributos.dano.corte],
  ['icone_defesa', (h) => h.atributos.defesa.corte],
];

/** Retrato, nome e atributos do herói no canto de cima. */
export class Painel {
  private readonly valores: { ler: (heroi: Heroi) => number; texto: HTMLElement }[];

  constructor() {
    const painel = criar('div', 'painel');
    const retrato = criar('div', 'moldura');
    retrato.append(imagem('retrato_heroi', 2));
    painel.append(retrato, criar('strong', '', TEXTOS.heroi));
    this.valores = LINHAS.map(([icone, ler]) => {
      const texto = criar('span');
      const linha = criar('div', 'atributo');
      linha.append(imagem(icone, 1.3), texto);
      painel.append(linha);
      return { ler, texto };
    });
    telas().append(painel);
  }

  atualizar(heroi: Heroi): void {
    for (const { ler, texto } of this.valores) {
      const valor = formatar(ler(heroi));
      if (texto.textContent !== valor) texto.textContent = valor;
    }
  }
}
