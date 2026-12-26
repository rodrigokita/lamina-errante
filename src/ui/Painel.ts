import type { Heroi } from '../sistemas/estado';
import { formatar } from '../sistemas/numeros';
import { TEXTOS } from '../dados/textos';
import { criar, telas } from './dom';
import { imagem } from './imagens';

const LINHAS: [string, (heroi: Heroi) => number][] = [
  ['icone_vida', (h) => h.atributos.vida],
  ['icone_regeneracao', (h) => h.atributos.regeneracao],
  ['icone_defesa', (h) => h.atributos.defesa.corte],
  ['icone_corte', (h) => h.atributos.dano.corte],
  ['icone_perfuracao', (h) => h.atributos.dano.perfuracao],
  ['icone_impacto', (h) => h.atributos.dano.impacto],
];

/** Retrato, nome e atributos do herói no canto de cima. */
export class Painel {
  private readonly valores: { ler: (heroi: Heroi) => number; texto: HTMLElement }[];

  constructor() {
    const painel = criar('div', 'painel');
    const retrato = criar('div', 'moldura');
    retrato.append(imagem('retrato_heroi', 2));
    painel.append(retrato, criar('strong', '', TEXTOS.heroi));
    const defesas = criar('div', 'fila');
    const danos = criar('div', 'fila');
    this.valores = LINHAS.map(([icone, ler], i) => {
      const texto = criar('span');
      const linha = criar('div', 'atributo');
      linha.append(imagem(icone, 1.3), texto);
      (i === 0 ? painel : i < 3 ? defesas : danos).append(linha);
      return { ler, texto };
    });
    painel.append(defesas, danos);
    telas().append(painel);
  }

  atualizar(heroi: Heroi): void {
    for (const { ler, texto } of this.valores) {
      const valor = formatar(ler(heroi));
      if (texto.textContent !== valor) texto.textContent = valor;
    }
  }
}
