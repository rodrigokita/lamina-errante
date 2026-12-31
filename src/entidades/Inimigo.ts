import type Phaser from 'phaser';
import { QUADROS_DO_GALOPE } from '../arte/lobo';
import { chaoPorQuadro, GOLPE, maoDaArma, nomeDoRaro, QUADROS, RITMO_PARADO } from '../arte/personagens';
import { COR_DA_CLASSE, ehLobo, INIMIGOS, type IdInimigo } from '../dados/inimigos';
import type { Inimigo as DadosInimigo } from '../sistemas/estado';
import { chegando, entre, pertoDe } from '../arte/curva';
import { passadaEm } from '../arte/passada';
import { Boneco, OPACIDADE_DA_SOMBRA } from './Boneco';

/** Os comuns viram um vulto branco e se desfazem de cima para baixo. O chefe cai de joelhos, deita e só então some. */
export const BRANCO_AO_MORRER = 0.09;
export const DURACAO_SUMIR = 0.27;
const CHEFE_APAGANDO = 0.25;
const DURACAO_SUMIR_CHEFE = 3.2;
const ESPACO_ENTRE_VULTOS = 0.05;
const ALTURA_DO_SALTO = 58;
/** Quanto menor, mais colada a arma fica na pose. */
const DEMORA_DA_ARMA = 0.022;

/** Quem não está aqui usa a lâmina dos renegados. */
const ARMA_NA_MAO: Partial<Record<IdInimigo, string>> = {
  elite: 'arma_elite',
  capitao: 'arma_capitao',
  lanceiro: 'arma_lanca',
  batedor: 'arma_lanca',
  couracado: 'arma_couracado',
  brejeiro: 'arma_brejeiro',
  arqueiro: 'arma_arco',
  sentinela: 'arma_lanca',
  sentinelaArmada: 'arma_lanca',
  monge: 'arma_monge',
  guardiao: 'arma_guardiao',
  vulto: 'arma_vulto',
  vultoArmado: 'arma_vulto',
  maceiro: 'arma_maceiro',
  guardaLua: 'arma_guardaLua',
  tecela: 'arma_tecela',
  foguistaArmado: 'arma_elite',
  cinzento: 'arma_cinzento',
  caldeireiro: 'arma_caldeireiro',
  ogro: 'arma_ogro',
  pescador: 'arma_arpao',
  pescadorArmado: 'arma_arpao',
  zarabatana: 'arma_zarabatana',
  afogado: 'arma_afogado',
  barqueiro: 'arma_barqueiro',
  demonio: 'arma_demonio',
  demonioVeloz: 'arma_vulto',
  demonioBruto: 'arma_demonioBruto',
  rubro: 'arma_rubro',
  cascoVelho: 'arma_cascoVelho',
  maeRaiz: 'arma_maeRaiz',
  tresBrasas: 'arma_tresBrasas',
  sanguessuga: 'arma_sanguessuga',
  milCaras: 'arma_milCaras',
  lacraia: 'arma_lacraia',
  tambor: 'arma_tambor',
};
const USA_LANCA: IdInimigo[] = ['lanceiro', 'batedor', 'brejeiro', 'sentinela', 'sentinelaArmada', 'pescador', 'pescadorArmado', 'barqueiro', 'sanguessuga'];

/** Raros são os mesmos inimigos com outra roupa. */
const desenhoDe = ({ especie, classe }: DadosInimigo): string => (classe === 'raro' ? nomeDoRaro(especie) : especie);

/** A lâmina já foi erguida na preparação: aqui ela só desce. */
function poseAoGolpear({ especie, tempo }: DadosInimigo): number {
  const passou = 1 - tempo / INIMIGOS[especie].duracaoGolpe;
  return passou < 0.25 ? 1 : passou < 0.55 ? 2 : 3;
}

/** Desenha qualquer inimigo: plantas, espadachins e chefes. */
export class Inimigo extends Boneco {
  private readonly aura: Phaser.GameObjects.Image;
  private readonly arma: Phaser.GameObjects.Image | null = null;
  private relogio = Math.random() * 2;
  private sumindo = 0;
  private readonly duracaoSumir: number;
  private proximoVulto = 0;
  private lamina: { x: number; y: number; giro: number; fio: number } | null = null;
  private ultimoQuadro = '';
  private meio = '';
  private noMeio = 0;
  private readonly lanca: boolean;
  private readonly larguraDaSombra: number;

  constructor(cena: Phaser.Scene, dados: DadosInimigo) {
    const luta = INIMIGOS[dados.especie].comportamento !== 'planta';
    super(cena, luta ? `${desenhoDe(dados)}_parado_0` : dados.especie);
    const { altura } = INIMIGOS[dados.especie];
    this.larguraDaSombra = altura > 60 ? 2 : ehLobo(dados.especie) ? 1.6 : altura >= 50 ? 1.25 : 1;
    this.lanca = USA_LANCA.includes(dados.especie);
    this.aura = cena.add.image(0, 0, 'aura').setDepth(1).setVisible(false);
    if (luta) {
      const chefe = INIMIGOS[dados.especie].comportamento === 'chefe';
      if (!ehLobo(dados.especie)) this.arma = cena.add.image(0, 0, ARMA_NA_MAO[dados.especie] ?? 'arma_inimigo');
      this.duracaoSumir = chefe ? DURACAO_SUMIR_CHEFE : DURACAO_SUMIR;
    } else {
      this.duracaoSumir = DURACAO_SUMIR;
    }
    // Quem já estava morto ao entrar na sala não reaparece para sumir.
    if (dados.estado === 'morto') this.sumindo = this.duracaoSumir;
  }

  override silhueta(): void {
    super.silhueta(...(this.arma ? [this.arma] : []));
  }

  destruir(): void {
    super.destruir();
    this.arma?.destroy();
    this.aura.destroy();
  }

  atualizar(dados: DadosInimigo, dt: number): void {
    this.relogio += dt;
    this.posicionar(dados.x, dados.y, dados.lado, dt);

    const morto = dados.estado === 'morto';
    this.sumindo = morto ? this.sumindo + dt : 0;
    const visivel = !morto || this.sumindo < this.duracaoSumir;
    const chefe = INIMIGOS[dados.especie].comportamento === 'chefe';
    const opacidade = morto && chefe ? Math.min(1, Math.max(0, (this.duracaoSumir - this.sumindo) / CHEFE_APAGANDO)) : 1;
    this.corpo.setVisible(visivel).setAlpha(opacidade);
    this.sombra.setVisible(visivel).setScale(this.larguraDaSombra);
    if (INIMIGOS[dados.especie].comportamento === 'planta') {
      this.desfazer(morto);
      return;
    }
    // O inimigo que volta neste lugar pode ser de outra classe.
    const cor = COR_DA_CLASSE[dados.classe];
    this.aura.setVisible(visivel && !morto && cor !== undefined);
    if (cor !== undefined) {
      this.aura
        .setTint(cor)
        .setPosition(this.sombra.x, this.sombra.y)
        .setAlpha(0.7 + 0.2 * Math.sin(this.relogio * 3));
    }

    const quadro = this.quadro(dados);
    this.corpo.setTexture(this.semSalto(quadro, dt));

    // Em descanso a lâmina aponta para trás; a lança fica em pé.
    const correndo = quadro.includes('_andar_');
    let giro = this.lanca ? -80 : correndo ? 190 + passadaEm(Number(quadro.split('_andar_')[1])).balanco : 148;
    // O remo é segurado mais embaixo, para a pá não tapar o vazio do capuz.
    let pega = dados.especie === 'barqueiro' ? 0.2 : this.lanca ? 0.42 : 0.13;
    const comArco = INIMIGOS[dados.especie].comportamento === 'arqueiro';
    let { lado } = dados;
    const g = dados.golpeAvisado;
    const [de, ate] = g ? [g.de, g.ate] : [dados, dados.mira];
    const mira = dados.estado === 'golpear' ? (Math.atan2(ate.y - de.y, Math.abs(ate.x - de.x)) * 180) / Math.PI : 0;
    if (dados.tonto > 0) this.corpo.setTint(0x9fc4ff);
    if (dados.estado === 'preparar') {
      const total = dados.golpeAvisado?.preparo ?? INIMIGOS[dados.especie].preparo;
      giro = -115 - 30 * (1 - dados.tempo / total);
      if (this.lanca) {
        giro = g?.jeito === 'salto' ? -80 : g?.jeito === 'giro' ? -150 : mira;
        // Puxa a lança para trás antes de estocar.
        pega = 0.5;
      }
      // Corpo avermelhado só no especial do chefe: é o aviso para sair da área.
      if (g) this.corpo.setTint(Math.floor(this.relogio * 16) % 2 ? 0xff8a7a : 0xffffff);
    } else if (quadro.endsWith('_atacar_3')) {
      giro = GOLPE[3].giro;
    } else if (dados.estado === 'golpear') {
      giro = GOLPE[poseAoGolpear(dados)].giro;
      if (dados.golpeAvisado?.jeito === 'giro') {
        // Rodopia: vira de lado a cada instante, com a lâmina na horizontal.
        giro = 4;
        if (Math.floor(dados.tempo / 0.05) % 2) lado = lado > 0 ? -1 : 1;
        this.corpo.setFlipX(lado < 0);
      } else if (g?.jeito === 'salto') {
        const t = 1 - dados.tempo / INIMIGOS[dados.especie].duracaoGolpe;
        this.corpo.y -= Math.sin(t * Math.PI) * ALTURA_DO_SALTO;
        giro = 80;
        pega = 0.3;
      } else if (g?.jeito === 'investida') {
        giro = mira;
        this.deixarVulto(dt);
      } else if (this.lanca) {
        giro = mira;
        pega = 0.12;
      }
    }
    if (!chefe) this.desfazer(morto);
    if (!this.arma) return;
    if (comArco) {
      // O arco fica sempre na frente do corpo e segue a mira.
      giro = dados.estado === 'preparar' || dados.estado === 'golpear' ? mira : 25;
      pega = dados.especie === 'zarabatana' ? 0.2 : 0.6;
    }
    this.arma.clearTint().setVisible(visivel && !morto).setAlpha(opacidade);
    this.acompanhar(maoDaArma(quadro), giro, dt);
    const { x, y, giro: g2, fio } = this.lamina!;
    // Virando o fio, a lâmina nunca fica tão fina que vire um risco.
    this.segurar(this.arma, { x, y }, g2, lado, pega, (fio < 0 ? -1 : 1) * Math.max(0.35, Math.abs(fio)));
  }

  /** O recorte come o corpo de cima para baixo. */
  private desfazer(morto: boolean): void {
    if (!morto) {
      if (this.corpo.isCropped) this.corpo.setCrop();
      this.sombra.setAlpha(OPACIDADE_DA_SOMBRA);
      return;
    }
    const { width, height } = this.corpo;
    const topo = Math.min(1, Math.max(0, (this.sumindo - BRANCO_AO_MORRER) / (DURACAO_SUMIR - BRANCO_AO_MORRER)));
    this.corpo.setTintFill(0xffffff).setCrop(0, height * topo, width, height * (1 - topo));
    this.sombra.setAlpha(OPACIDADE_DA_SOMBRA * (1 - topo));
  }

  /** Nome do desenho que está na tela, para os pedacinhos saírem com as cores dele. */
  get desenho(): string {
    return this.corpo.texture.key;
  }

  /** A arma persegue a posição certa em vez de pular para ela. */
  private acompanhar(mao: { x: number; y: number }, giro: number, dt: number): void {
    const fio = Math.cos((giro * Math.PI) / 180) < 0 && giro > 0 ? -1 : 1;
    const l = (this.lamina ??= { ...mao, giro, fio });
    const t = chegando(dt, DEMORA_DA_ARMA);
    l.x = entre(l.x, mao.x, t);
    l.y = entre(l.y, mao.y, t);
    l.giro = pertoDe(entre(l.giro, pertoDe(giro, l.giro), t), 0);
    l.fio = entre(l.fio, fio, t);
  }

  /** Entre duas poses seguidas do golpe, mostra a do meio por um instante. */
  private semSalto(quadro: string, dt: number): string {
    this.noMeio = Math.max(0, this.noMeio - dt);
    const [antes, agora] = [this.ultimoQuadro, quadro].map((q) => q.split('_atacar_'));
    if (quadro !== this.ultimoQuadro) {
      this.ultimoQuadro = quadro;
      const meio = `${agora[0]}_atacar_${(Number(antes[1]) + Number(agora[1])) / 2}`;
      this.meio = Math.abs(Number(antes[1]) - Number(agora[1])) === 1 && this.corpo.scene.textures.exists(meio) ? meio : quadro;
      this.noMeio = 0.028;
    }
    return this.noMeio > 0 ? this.meio : quadro;
  }

  /** Sombra lilás que fica para trás na investida. */
  private deixarVulto(dt: number): void {
    this.proximoVulto -= dt;
    if (this.proximoVulto > 0) return;
    this.proximoVulto = ESPACO_ENTRE_VULTOS;
    const { scene, x, y, texture, flipX, depth } = this.corpo;
    const vulto = scene.add.image(x, y, texture.key).setOrigin(0.5, 1).setFlipX(flipX).setDepth(depth - 1);
    vulto.setTintFill(0xb88df2).setAlpha(0.55);
    scene.tweens.add({ targets: vulto, alpha: 0, duration: 260, onComplete: () => vulto.destroy() });
  }

  private quadro(dados: DadosInimigo): string {
    const { especie, estado, golpeAvisado } = dados;
    const nome = desenhoDe(dados);
    const andando = estado === 'perseguir' || estado === 'voltar';
    if (estado === 'morto') {
      if (INIMIGOS[especie].comportamento !== 'chefe') return `${nome}_dano_0`;
      const t = this.sumindo;
      return `${nome}_cair_${t < 0.1 ? 0 : t < 0.22 ? 1 : t < 0.4 ? 2 : t < 0.47 ? 3 : 4}`;
    }
    if (INIMIGOS[especie].comportamento === 'arqueiro' && (estado === 'preparar' || estado === 'golpear')) return `${nome}_atacar_2`;
    // A lança é puxada na altura da cintura, não por cima da cabeça.
    if (estado === 'preparar') return `${nome}_atacar_${this.lanca && golpeAvisado?.jeito !== 'giro' ? 4 : 0}`;
    if (estado === 'golpear' && (golpeAvisado || this.lanca)) return `${nome}_atacar_2`;
    // O lobo salta e só depois morde.
    if (estado === 'golpear' && ehLobo(especie)) return `${nome}_atacar_${dados.tempo > INIMIGOS[especie].duracaoGolpe * 0.45 ? 1 : 2}`;
    if (estado === 'golpear') return `${nome}_atacar_${poseAoGolpear(dados)}`;
    if (estado === 'descansar' && dados.tempo > INIMIGOS[especie].descanso - 0.14) return `${nome}_atacar_3`;
    if (this.ferido) return `${nome}_dano_0`;
    return andando
      ? `${nome}_andar_${Math.floor(this.andado / chaoPorQuadro(nome)) % (ehLobo(especie) ? QUADROS_DO_GALOPE : QUADROS.andar)}`
      : `${nome}_parado_${Math.floor(this.relogio * RITMO_PARADO) % QUADROS.parado}`;
  }
}
