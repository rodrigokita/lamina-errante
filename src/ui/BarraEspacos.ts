import { PECAS, type LugarPeca } from '../dados/pecas';
import { ARMAS, ESPACOS_DE_ARMA, ESPACOS_DE_PECA, RARIDADES } from '../dados/armas';
import { lugarAberto, recargaDaArma } from '../sistemas/armas';
import type { Heroi } from '../sistemas/estado';
import type { Aba } from './Bolsa';
import { avisar, botao, criar, telas } from './dom';
import { ICONE_TIPO } from './icones';
import { imagem } from './imagens';

/** Os 5 espaços de arma e os 2 de defesa, embaixo da tela. */
export class BarraEspacos {
  private readonly barra = criar('div', 'espacos');
  private recargas: (HTMLElement | null)[] = [];

  constructor(private readonly abrirBolsa: (aba?: Aba) => void) {
    telas().append(this.barra);
  }

  /** Chamar quando mudar arma, cópia ou espaço aberto. */
  redesenhar(heroi: Heroi): void {
    this.recargas = [];
    const pecas = ESPACOS_DE_ARMA.map((comoAbre, i) => {
      const espaco = heroi.espacos[i];
      if (!espaco) return this.fechado(`Arma ${i + 1}`, comoAbre);
      const b = botao('', () => this.abrirBolsa(), 'espaco');
      b.setAttribute('aria-label', `Arma ${i + 1}`);
      this.recargas[i] = null;
      if (espaco.arma) {
        const dados = ARMAS[espaco.arma];
        b.style.backgroundColor = RARIDADES[dados.raridade].cor;
        const tipo = imagem(ICONE_TIPO[dados.tipo], 1);
        tipo.classList.add('tipo');
        const desenho = imagem(`arma_${espaco.arma}`, 1.5, 58);
        desenho.classList.add('arma');
        const recarga = criar('span', 'recarga');
        this.recargas[i] = recarga;
        b.append(desenho, recarga, tipo, criar('span', 'copias', `x${heroi.armas[espaco.arma]}`));
      }
      return b;
    });
    pecas.push(...ESPACOS_DE_PECA.map(({ lugar, nome, comoAbre }) => (lugarAberto(heroi, lugar) ? this.defesa(heroi, lugar, nome) : this.fechado(nome, comoAbre))));
    this.barra.replaceChildren(...pecas);
  }

  atualizar(heroi: Heroi): void {
    heroi.espacos.forEach((espaco, i) => {
      const recarga = this.recargas[i];
      if (!recarga || !espaco.arma) return;
      recarga.style.transform = `scaleY(${(espaco.recarga / recargaDaArma(heroi, espaco.arma)).toFixed(2)})`;
    });
  }

  private defesa(heroi: Heroi, lugar: LugarPeca, nome: string): HTMLButtonElement {
    const b = botao('', () => this.abrirBolsa('armadura'), 'espaco');
    b.setAttribute('aria-label', nome);
    const peca = heroi[lugar];
    if (peca) {
      b.style.backgroundColor = RARIDADES[PECAS[peca].raridade].cor;
      const tipo = imagem(ICONE_TIPO[PECAS[peca].tipo], 1);
      tipo.classList.add('tipo');
      const desenho = imagem(`peca_${peca}`, 1.6);
      desenho.classList.add('elmo');
      b.append(desenho, tipo, criar('span', 'copias', `x${heroi.pecas[peca]}`));
    }
    return b;
  }

  private fechado(nome: string, comoAbre: string): HTMLButtonElement {
    const b = botao('', () => avisar(`${nome}: ${comoAbre}`), 'espaco fechado');
    b.setAttribute('aria-label', `${nome}, fechado`);
    b.append(imagem('cadeado', 1.2));
    return b;
  }
}
