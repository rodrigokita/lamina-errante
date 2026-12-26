import Phaser from 'phaser';
import { ler } from '../armazem';
import { criarCenario } from '../arte/cenario';
import { criarObjetos } from '../arte/objetos';
import { criarPersonagens } from '../arte/personagens';
import { ORDEM_SALAS, SALAS } from '../dados/regioes';
import type { Salvamento } from '../sistemas/salvar';
import { abrirModal, botao, criar } from '../ui/dom';
import { usarTexturas } from '../ui/imagens';
import { criarIcones, criarProvisorios } from './arteProvisoria';

/** No iPhone, o banco às vezes não responde logo que o navegador abre. */
const ESPERA_MAXIMA = 4000;

/** O que a cena Jogo recebe ao começar. */
export interface Partida {
  salvo: Salvamento | null;
  /** Falso quando o aparelho não deixou ler: não gravar por cima do que pode existir. */
  podeSalvar: boolean;
  acabouDeAcordar?: boolean;
}

export class Carregar extends Phaser.Scene {
  constructor() {
    super('Carregar');
  }

  create(): void {
    usarTexturas(this.textures);
    criarPersonagens(this);
    criarObjetos(this);
    criarProvisorios(this);
    criarIcones(this);
    ORDEM_SALAS.forEach((id, i) => criarCenario(this, id, SALAS[id], i + 1));
    void this.comecar();
  }

  private async comecar(): Promise<void> {
    let salvo: Salvamento | null;
    try {
      salvo = await Promise.race([
        ler(),
        new Promise<never>((_, errado) => setTimeout(() => errado(new Error('demorou')), ESPERA_MAXIMA)),
      ]);
    } catch {
      this.avisarFalha();
      return;
    }
    this.seguir({ salvo, podeSalvar: true });
  }

  private seguir(partida: Partida): void {
    this.scene.start(partida.salvo?.introVista ? 'Jogo' : 'Introducao', partida);
  }

  private avisarFalha(): void {
    const { caixa, fechar } = abrirModal('Não consegui abrir seu progresso');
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
