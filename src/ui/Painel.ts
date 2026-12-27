import { regiaoAtual, type Heroi, type Mundo } from '../sistemas/estado';
import { defesaDoHeroi, vidaMaxima } from '../sistemas/livro';
import { formatar } from '../sistemas/numeros';
import { TEXTOS } from '../dados/textos';
import { criar, telas } from './dom';
import { imagem } from './imagens';

/** A defesa mostrada é a que vale contra os inimigos do lugar. */
const LINHAS: [string, (heroi: Heroi, mundo: Mundo) => number][] = [
  ['icone_vida', (h) => vidaMaxima(h)],
  ['icone_regeneracao', (h) => h.atributos.regeneracao],
  ['icone_defesa', (h, m) => defesaDoHeroi(h, regiaoAtual(m).inimigosUsam)],
  ['icone_corte', (h) => h.atributos.dano.corte],
  ['icone_perfuracao', (h) => h.atributos.dano.perfuracao],
  ['icone_impacto', (h) => h.atributos.dano.impacto],
];

/** Retrato, nome e atributos do herói no canto de cima. */
export class Painel {
  private readonly valores: { ler: (heroi: Heroi, mundo: Mundo) => number; texto: HTMLElement }[];

  private readonly retrato = criar('div', 'moldura');
  private vestido = '';

  constructor() {
    const painel = criar('div', 'painel');
    painel.append(this.retrato, criar('strong', '', TEXTOS.heroi));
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

  atualizar(mundo: Mundo): void {
    const vestido = `${mundo.heroi.cabeca} ${mundo.heroi.corpo}`;
    if (vestido !== this.vestido) {
      this.vestido = vestido;
      this.retrato.replaceChildren(imagem('retrato_heroi', 2));
    }
    for (const { ler, texto } of this.valores) {
      const valor = formatar(ler(mundo.heroi, mundo));
      if (texto.textContent !== valor) texto.textContent = valor;
    }
  }
}
