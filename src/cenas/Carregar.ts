import Phaser from 'phaser';
import { ler, type Leitura } from '../armazem';
import { criarEfeitos, criarIcones } from '../arte/icones';
import { criarObjetos } from '../arte/objetos';
import { criarPaineis } from '../arte/paineis';
import { criarHeroi, criarPersonagem } from '../arte/personagens';
import { desenharSala } from '../arte/preparar';
import { SALA_INICIAL } from '../dados/regioes';
import type { Salvamento } from '../sistemas/salvar';
import { prepararSom } from '../som/som';
import { abrirModal, botao, criar } from '../ui/dom';
import { usarTexturas, vestirTelas } from '../ui/imagens';

/** No iPhone, o banco às vezes não responde logo que o navegador abre. */
const ESPERA_MAXIMA = 4000;
const ESPERA_DA_LETRA = 1500;

/** O que a cena Jogo recebe ao começar. */
export interface Partida {
  salvo: Salvamento | null;
  /** Falso quando o aparelho não deixou ler: não gravar por cima do que pode existir. */
  podeSalvar: boolean;
  acabouDeAcordar?: boolean;
  teste?: boolean;
}

export class Carregar extends Phaser.Scene {
  constructor() {
    super('Carregar');
  }

  create(): void {
    usarTexturas(this.textures);
    criarHeroi(this);
    criarObjetos(this);
    criarEfeitos(this);
    criarIcones(this);
    criarPaineis(this);
    vestirTelas();
    prepararSom();
    void this.comecar();
  }

  private async comecar(): Promise<void> {
    // O texto da queda é desenhado com esta letra: sem ela pronta, sairia na letra comum.
    const letra = document.fonts.load('64px "Kaushan Script"', 'Caiu').catch(() => []);
    await Promise.race([letra, new Promise((pronto) => setTimeout(pronto, ESPERA_DA_LETRA))]);
    let leitura: Leitura;
    try {
      leitura = await Promise.race([
        ler(),
        new Promise<never>((_, errado) => setTimeout(() => errado(new Error('demorou')), ESPERA_MAXIMA)),
      ]);
    } catch {
      this.avisarFalha();
      return;
    }
    this.seguir({ ...leitura, podeSalvar: true });
  }

  private seguir(partida: Partida): void {
    if (partida.salvo?.introVista) {
      this.scene.start('Jogo', partida);
      return;
    }
    criarPersonagem(this, 'rubro');
    desenharSala(this, SALA_INICIAL);
    this.scene.start('Introducao', partida);
  }

  private avisarFalha(): void {
    const { caixa, fechar } = abrirModal('Não consegui abrir seu progresso', true);
    caixa.append(
      criar('p', '', 'O navegador não respondeu. Tentar de novo costuma resolver.'),
      botao('Tentar de novo', () => location.reload()),
      botao('Jogar sem salvar', () => {
        fechar();
        this.seguir({ salvo: null, podeSalvar: false });
      }, 'fraco'),
    );
  }
}
