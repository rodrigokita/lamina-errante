import Phaser from 'phaser';
import { apagar, comecarTeste, gravar, terminarTeste } from '../armazem';
import { ALTURA_BOSQUE } from '../arte/cenario';
import { QUADROS_DA_MARCA, VISUAL } from '../arte/espadas';
import { movimentosDe, vestirHeroi } from '../arte/personagens';
import { esquecer } from '../ui/imagens';
import { QUADROS_DO_IMPACTO, type ForcaDoImpacto } from '../arte/icones';
import { desenharSala, faltaDesenhar } from '../arte/preparar';
import { andarDaTorre, TORRE } from '../dados/arenas';
import { ARMAS, type IdArma } from '../dados/armas';
import { ARENAS, LAMPIOES, type IdRegiao, type IdSala } from '../dados/regioes';
import { BALANCO, LENTO } from '../dados/balanceamento';
import { LUGAR_DA_FORJA, LUGAR_DAS_ARMAS } from '../dados/missoes';
import { criarTeste, type PontoDeTeste } from '../sistemas/teste';
import { INIMIGOS, RAIO_PANCADA, type IdInimigo } from '../dados/inimigos';
import { FALAS, FALAS_DA_SALA, TEXTOS } from '../dados/textos';
import { ArmaFlutuante, fileira } from '../entidades/ArmaFlutuante';
import { Heroi } from '../entidades/Heroi';
import { BRANCO_AO_MORRER, DURACAO_SUMIR, Inimigo } from '../entidades/Inimigo';
import { Pessoa } from '../entidades/Pessoa';
import { entrarNaCacada, entrarNaTorre } from '../sistemas/arena';
import { limitar, type Ponto } from '../sistemas/espaco';
import { criarMundo, inimigosAqui, regiaoAtual, salaAtual, type Evento, type Mundo } from '../sistemas/estado';
import { emLinha } from '../sistemas/inimigos';
import { estadoDoBau, passagemAberta, viajar } from '../sistemas/mapa';
import { temNovidade } from '../sistemas/missoes';
import { atualizar, renascer } from '../sistemas/mundo';
import { guardar, restaurar, type Salvamento } from '../sistemas/salvar';
import { preferencias } from '../preferencias';
import { escolherMusica, tocar } from '../som/som';
import { mostrarFaixa } from '../ui/Faixa';
import { CAMADA_SILHUETA } from '../entidades/Boneco';
import { Petalas } from '../entidades/Petalas';
import { encaixar, medirTela, type Tela } from '../tela';
import { mostrarFalas, temConversa } from '../ui/Dialogo';
import { avisar, telas, temModal } from '../ui/dom';
import { Controle } from '../ui/controle';
import type { Partida } from './Carregar';
import type { Interface } from './Interface';

/** Depois de uma travada, o jogo não pula mais que isto de uma vez. */
const PASSO_MAXIMO = 0.05;
const SALVAR_A_CADA = 10;
/** Segundos entre uma nuvenzinha de poeira e outra na corrida. */
const ESPACO_DA_POEIRA = 0.2;
/** Segundos entre um desenho e outro das salas vizinhas. */
const ESPACO_ENTRE_DESENHOS = 0.2;
const MUSICA = { 1: 'vale', 2: 'campos', 3: 'passo', 4: 'bambuzal', 5: 'termas', 6: 'mangue', 7: 'torre', 8: 'cacada' } as const satisfies Record<IdRegiao, string>;
const NO_VENTO: Record<IdRegiao, string> = { 1: 'petala', 2: 'semente', 3: 'fagulha', 4: 'folhaDeBambu', 5: 'brasinha', 6: 'vagalume', 7: 'petala', 8: 'cinza' };
/** Quanto dura a marca do golpe no inimigo, em milésimos. */
const DURACAO_DA_MARCA = 190;
/** Milésimos entre um clarão leve e outro. */
const ESPACO_DOS_IMPACTOS = 110;
/** Pixels que o inimigo comum é jogado para trás no desenho ao apanhar. */
const TRANCO = 3;
const PEDACOS = 16;
/** Segundos sem inimigo por perto até as flutuantes voltarem para as costas. */
const VOLTA_DAS_FLUTUANTES = 0.2;
/** O que sobe do chão ou cai do céu no golpe de longe de cada chefe. Quem não está aqui usa o raio. */
const COLUNA: Partial<Record<IdInimigo, { imagem: string; som: 'fogo' | 'agua' }>> = {
  ogro: { imagem: 'coluna_fogo', som: 'fogo' },
  barqueiro: { imagem: 'coluna_agua', som: 'agua' },
  rubro: { imagem: 'coluna_sangue', som: 'fogo' },
  maeRaiz: { imagem: 'coluna_raiz', som: 'agua' },
  tresBrasas: { imagem: 'coluna_fogo', som: 'fogo' },
  milCaras: { imagem: 'coluna_lua', som: 'fogo' },
};

export class Jogo extends Phaser.Scene {
  mundo!: Mundo;
  /** Jogando uma partida de mentira, com o progresso de verdade guardado. */
  emTeste = false;
  controle!: Controle;
  tela!: Tela;
  private heroi!: Heroi;
  private inimigos: Inimigo[] = [];
  private pessoas: Pessoa[] = [];
  /** Salas vizinhas e pedaços delas que ainda faltam desenhar. */
  private vizinhas: IdSala[] = [];
  private desenhos: (() => void)[] = [];
  private proximoDesenho = 0;
  private flutuantes: (ArmaFlutuante | null)[] = [];
  private ceu!: Phaser.GameObjects.Image;
  private regiao: IdRegiao = 1;
  private fundo: Phaser.GameObjects.Image[] = [];
  private passagens: Phaser.GameObjects.GameObject[] = [];
  private luzes: (Phaser.GameObjects.Image | null)[] = [];
  private brilho!: Phaser.GameObjects.Image;
  private perigo!: Phaser.GameObjects.Graphics;
  private bau: Phaser.GameObjects.Image | null = null;
  /** Riscos do golpe na tela: acompanham o herói enquanto ele corre. */
  private readonly arcos: Phaser.GameObjects.Image[] = [];
  /** Segundos que faltam do balanço da tela. */
  private balanco = 0;
  /** Segundos que faltam da cena em silhueta. */
  private silhueta = 0;
  private papel!: Phaser.GameObjects.Container;
  private petalas!: Petalas;
  private poeira = 0;
  private ultimoImpacto = 0;
  private readonly cores = new Map<string, number[]>();
  private lento = 0;
  private proximoSalvar = SALVAR_A_CADA;
  private podeSalvar = true;
  private avisouFalha = false;

  constructor() {
    super('Jogo');
  }

  create(partida: Partida): void {
    const agora = Date.now() / 1000;
    this.podeSalvar = partida.podeSalvar;
    this.emTeste = partida.teste === true;
    this.mundo = partida.salvo ? restaurar(partida.salvo, agora, Math.random) : criarMundo(agora, Math.random);
    this.controle = new Controle(document.getElementById('jogo')!);

    this.cameras.main.setOrigin(0, 0).setRoundPixels(false).setBackgroundColor('#4fb4ee');
    // O arredondamento da Phaser prende a câmera em pixels do mundo e o cenário anda aos trancos.
    // Aqui só o resultado final é arredondado, em pixels reais.
    this.cameras.main.on(Phaser.Cameras.Scene2D.Events.PRE_RENDER, (camera: Phaser.Cameras.Scene2D.Camera) => {
      (camera as unknown as { renderRoundPixels: boolean }).renderRoundPixels = true;
    });
    desenharSala(this, this.mundo.sala);
    this.ceu = this.add.image(0, 0, `fundo_ceu_${salaAtual(this.mundo).regiao}`).setOrigin(0).setScrollFactor(0, 1).setDepth(-10);
    this.perigo = this.add.graphics().setDepth(-5);
    this.papel = this.add.container(0, 0).setScrollFactor(0).setDepth(CAMADA_SILHUETA - 500).setVisible(false);
    this.petalas = new Petalas(this);
    this.heroi = new Heroi(this);
    this.montarSala();
    this.montarArmas();
    this.medir();
    this.scale.on('resize', () => this.medir());
    this.scene.launch('Interface');

    const aoSair = () => {
      if (document.visibilityState === 'hidden') this.salvar();
    };
    document.addEventListener('visibilitychange', aoSair);
    window.addEventListener('pagehide', () => this.salvar());
    // Pede ao navegador para não apagar o progresso quando faltar espaço.
    void navigator.storage?.persist?.().catch(() => false);

    this.escolherClima();
    if (partida.acabouDeAcordar) {
      this.salvar();
      void mostrarFalas(FALAS.acordar).then(() => mostrarFaixa(regiaoAtual(this.mundo)));
    } else {
      mostrarFaixa(regiaoAtual(this.mundo));
    }
  }

  update(tempo: number, delta: number): void {
    let dt = Math.min(delta / 1000, PASSO_MAXIMO);
    let eventos: Evento[] = [];
    const pausado = temModal() || temConversa();
    if (pausado) {
      this.controle.pausar();
      dt = 0;
    } else {
      if (this.lento > 0) {
        this.lento -= dt;
        dt *= LENTO.ritmo;
      }
      // O relógio é o de verdade: o retorno conta com o jogo fechado ou em segundo plano.
      this.mundo.agora = Date.now() / 1000 - dt;
      const direcao = this.silhueta > 0 ? { x: 0, y: 0 } : this.controle.direcao();
      eventos = atualizar(this.mundo, direcao, dt, Math.random);
      this.proximoSalvar -= dt;
      if (this.proximoSalvar <= 0) this.salvar();
    }

    for (const evento of eventos) this.mostrar(evento);
    this.vestirRen();
    this.heroi.atualizar(this.mundo.heroi, dt);
    for (const arco of this.arcos) {
      arco.setPosition(encaixar(this.mundo.heroi.x, this.tela.escala), encaixar(this.mundo.heroi.y, this.tela.escala) - 16);
    }
    for (const arma of this.flutuantes) arma?.atualizar(this.mundo.heroi, this.mundo.luta.aberta && this.mundo.luta.vazia < VOLTA_DAS_FLUTUANTES, dt);
    inimigosAqui(this.mundo).forEach((dados, i) => this.inimigos[i].atualizar(dados, dt));
    for (const pessoa of this.pessoas) pessoa.atualizar(this.mundo.heroi, temNovidade(this.mundo, pessoa.quem), dt);
    this.mostrarBau();
    this.desenharPerigo();
    this.adiantarDesenhos(delta / 1000);
    this.balanco = Math.max(0, this.balanco - delta / 1000);
    this.seguirHeroi();
    this.petalas.atualizar(this.cameras.main, this.tela, pausado ? 0 : Math.min(delta / 1000, PASSO_MAXIMO));
    this.levantarPoeira(dt);
    if (this.silhueta > 0) this.mostrarSilhueta(delta / 1000);
    this.brilho.x = Math.round(Math.sin(tempo / 900) * 4);
    this.brilho.setAlpha(0.35 + Math.sin(tempo / 700) * 0.15);

    const ui = this.scene.get('Interface') as Interface;
    if (ui.pronta) ui.sincronizar(eventos, dt, tempo);
  }

  /** Deixa as salas vizinhas prontas aos poucos, para a troca de sala não travar. */
  private adiantarDesenhos(dt: number): void {
    this.proximoDesenho -= dt;
    if (this.proximoDesenho > 0) return;
    this.proximoDesenho = ESPACO_ENTRE_DESENHOS;
    while (!this.desenhos.length && this.vizinhas.length) this.desenhos = faltaDesenhar(this, this.vizinhas.shift()!);
    this.desenhos.shift()?.();
  }

  viajar(sala: IdSala): void {
    const eventos: Evento[] = [];
    if (!viajar(this.mundo, sala, Math.random, eventos)) return;
    this.contar(eventos);
  }

  subirTorre(): void {
    const eventos: Evento[] = [];
    if (entrarNaTorre(this.mundo, Math.random, eventos)) this.contar(eventos);
  }

  cacar(dia: number): void {
    const eventos: Evento[] = [];
    if (entrarNaCacada(this.mundo, dia, Math.random, eventos)) this.contar(eventos);
  }

  /** Retratos dos chefes da Caçada: saem do primeiro desenho de cada um. */
  retratar(especies: IdInimigo[]): void {
    for (const especie of especies) if (!this.textures.exists(`retrato_${especie}`)) movimentosDe(this, especie)[0]();
  }

  /** Mostra eventos que nasceram fora do passo normal do jogo. */
  private contar(eventos: Evento[]): void {
    for (const evento of eventos) this.mostrar(evento);
    (this.scene.get('Interface') as Interface).contar(eventos);
  }

  /** Vitória: o golpe final vira tinta preta sobre papel claro. */
  private comecarSilhueta(): void {
    this.silhueta = LENTO.duracao;
    const largura = this.tela.largura / this.tela.escala;
    const altura = this.tela.altura / this.tela.escala;
    const { x, y } = this.naTela(this.mundo.heroi.x, this.mundo.heroi.y - 30);
    this.papel.removeAll(true);
    this.papel.add([
      this.add.tileSprite(0, 0, largura + 1, altura + 1, 'ui_papel').setOrigin(0),
      this.add.image(x / this.tela.escala, y / this.tela.escala, 'sol'),
    ]);
    this.papel.setVisible(true);
    telas().classList.add('cinema');
    this.scene.setVisible(false, 'Interface');
  }

  private mostrarSilhueta(dt: number): void {
    this.silhueta -= dt;
    if (this.silhueta > 0) {
      this.heroi.silhueta();
      inimigosAqui(this.mundo).forEach((dados, i) => {
        if (INIMIGOS[dados.especie].comportamento === 'chefe') this.inimigos[i].silhueta();
      });
      return;
    }
    this.papel.setVisible(false).removeAll(true);
    telas().classList.remove('cinema');
    this.scene.setVisible(true, 'Interface');
    this.cameras.main.flash(300, 255, 250, 235);
  }

  private levantarPoeira(dt: number): void {
    const { heroi } = this.mundo;
    if (!heroi.andando || heroi.caido > 0) return;
    this.poeira -= dt;
    if (this.poeira > 0) return;
    this.poeira = ESPACO_DA_POEIRA;
    const nuvem = this.add.image(heroi.x - heroi.lado * 6, heroi.y - 1, 'poeira').setDepth(heroi.y - 1).setAlpha(0.8);
    this.tweens.add({
      targets: nuvem,
      x: nuvem.x - heroi.lado * 7,
      y: nuvem.y - 5,
      scale: 1.6,
      alpha: 0,
      duration: 320,
      onComplete: () => nuvem.destroy(),
    });
  }

  /** Posição do mundo em pixels reais da tela. */
  naTela(x: number, y: number): { x: number; y: number } {
    const { scrollX, scrollY } = this.cameras.main;
    const { escala } = this.tela;
    return { x: Math.round(x * escala) - Math.round(scrollX * escala), y: Math.round(y * escala) - Math.round(scrollY * escala) };
  }

  progresso(): Salvamento {
    return guardar(this.mundo, true);
  }

  salvar(): void {
    this.proximoSalvar = SALVAR_A_CADA;
    if (!this.podeSalvar) return;
    gravar(this.progresso()).catch(() => {
      if (!this.avisouFalha) avisar(TEXTOS.semSalvar, 6);
      this.avisouFalha = true;
    });
  }

  async trocarProgresso(salvo: Salvamento): Promise<void> {
    await this.recarregarCom(() => gravar(salvo));
  }

  async testar(ponto: PontoDeTeste): Promise<void> {
    const { emTeste } = this;
    await this.recarregarCom(async () => {
      // O último passo da partida de verdade vai para o lugar dela antes de começar.
      if (!emTeste) await gravar(this.progresso());
      await comecarTeste(criarTeste(ponto, Date.now() / 1000));
    });
  }

  async sairDoTeste(): Promise<void> {
    await this.recarregarCom(terminarTeste);
  }

  async recomecar(): Promise<void> {
    await this.recarregarCom(apagar);
  }

  destravar(): void {
    const eventos: Evento[] = [];
    renascer(this.mundo, Math.random, eventos);
    this.contar(eventos);
  }

  /** Chamar quando mudar o que está equipado. */
  montarArmas(): void {
    this.vestirRen();
    for (const arma of this.flutuantes) arma?.destruir();
    const voam = this.mundo.heroi.espacos.map(({ arma }, i) => (i > 0 ? arma : null));
    const { meios, total } = fileira(voam.filter((arma) => arma !== null));
    let fila = 0;
    this.flutuantes = voam.map((arma) => arma && new ArmaFlutuante(this, arma, fila, meios[fila++], total));
  }

  /** A roupa nova aparece também no retrato e na bolsa. */
  private vestirRen(): void {
    if (vestirHeroi(this.textures, this.mundo.heroi)) esquecer('retrato_heroi', 'heroi_vestido');
  }

  private async recarregarCom(acao: () => Promise<void>): Promise<void> {
    // Sem isto, o salvamento ao fechar a página gravaria por cima do novo.
    const antes = this.podeSalvar;
    this.podeSalvar = false;
    try {
      await acao();
    } catch (erro) {
      this.podeSalvar = antes;
      throw erro;
    }
    location.reload();
  }

  /** No lugar escolhido nas configurações. */
  porControle(): void {
    const { largura, altura, margemBase, densidade } = this.tela;
    this.controle.posicionar(preferencias.controle, largura / densidade, altura / densidade, margemBase / densidade);
  }

  private medir(): void {
    this.tela = medirTela();
    this.porControle();
    this.cameras.main.setZoom(this.tela.escala);
    this.seguirHeroi();
  }

  private seguirHeroi(): void {
    const { heroi } = this.mundo;
    const sala = salaAtual(this.mundo);
    const { escala } = this.tela;
    const largura = this.tela.largura / escala;
    const altura = this.tela.altura / escala;
    // Metade da tela fica encaixada à parte, para o herói não tremer em relação à câmera.
    // Vai e volta uma vez, cada vez mais fraco: saltos ao acaso pareceriam travadas.
    const falta = this.balanco / BALANCO.duracao;
    const desvio = encaixar(Math.sin((1 - falta) * Math.PI * 2) * falta * BALANCO.forca, escala);
    const x = limitar(encaixar(heroi.x, escala) - encaixar(largura / 2, escala) + desvio, 0, Math.max(0, Math.floor(sala.largura - largura)));
    const sobra = Math.floor(sala.altura - altura);
    const y = limitar(encaixar(heroi.y, escala) - encaixar(altura / 2, escala), Math.min(0, sobra), Math.max(0, sobra));
    this.cameras.main.setScroll(x, sobra < 0 ? sobra : y);
  }

  private montarSala(): void {
    for (const peca of this.fundo) peca.destroy();
    for (const inimigo of this.inimigos) inimigo.destruir();
    for (const pessoa of this.pessoas) pessoa.destruir();
    const id = this.mundo.sala;
    const sala = salaAtual(this.mundo);
    desenharSala(this, id, ARENAS.includes(id) ? inimigosAqui(this.mundo).map((i) => i.especie) : []);
    this.desenhos = [];
    this.vizinhas = sala.passagens.flatMap((p) => (p.para ? [p.para.sala] : [])).reverse();
    // Na Torre, quem vem no próximo andar já fica pronto.
    const { arena } = this.mundo;
    if (arena?.tipo === 'torre' && arena.andar < TORRE.andares) {
      this.desenhos = faltaDesenhar(this, 'torre', andarDaTorre(arena.andar + 1).lugares.map((l) => l.especie));
    }
    this.regiao = sala.regiao;
    this.ceu.setTexture(`fundo_ceu_${sala.regiao}`);
    this.petalas.trocar(NO_VENTO[sala.regiao]);
    const por = (nome: string, y: number, movimento: number, camada: number) =>
      this.add.image(0, y, `${nome}_${id}`).setOrigin(0).setScrollFactor(movimento, 1).setDepth(camada);
    this.brilho = por('agua_brilho', sala.chaoBase + 24, 1, -6);
    this.fundo = [
      por('fundo_montanhas', 0, 0.1, -9),
      por('fundo_arvores', 0, 0.4, -8),
      por('chao', sala.chaoTopo - 12, 1, -7),
      por('bosque', sala.chaoTopo - 12 - ALTURA_BOSQUE, 1, -6.5),
      this.brilho,
    ];
    if (sala.santuario) {
      const { x, y } = sala.santuario;
      this.fundo.push(this.add.image(x, y - 14, 'santuario').setOrigin(0.5, 1).setDepth(y - 14));
    }
    this.luzes = LAMPIOES.map((l, i) => {
      if (l.sala !== id) return null;
      const luz = this.add.image(l.x, l.y, this.mundo.luzes.acesos.includes(i) ? 'luz_mangue' : 'luz_mangue_apagada');
      this.fundo.push(luz.setOrigin(0.5, 1).setDepth(l.y));
      return luz;
    });
    if (id === LUGAR_DA_FORJA.sala) {
      const { x, y } = LUGAR_DA_FORJA;
      this.fundo.push(this.add.image(x, y, 'forja').setOrigin(0.5, 1).setDepth(y));
    }
    if (id === LUGAR_DAS_ARMAS.sala) this.fincarArmas();
    this.bau = null;
    if (sala.bau) {
      const { x, y } = sala.bau;
      this.bau = this.add.image(x, y, 'bau_guardado').setOrigin(0.5, 1).setDepth(y);
      this.fundo.push(this.bau, this.add.image(x, y - 1, 'sombra').setAlpha(0.3).setDepth(1));
    }
    this.inimigos = inimigosAqui(this.mundo).map((dados) => new Inimigo(this, dados));
    this.pessoas = (sala.pessoas ?? []).map((p) => new Pessoa(this, p.id, p));
    this.montarPassagens();
  }

  /** A arma de cada chefe vencido, de ponta no chão ao lado do Corujão. */
  private fincarArmas(): void {
    const { x, y, vao, altura } = LUGAR_DAS_ARMAS;
    TORRE.chefes.forEach((chefe, i) => {
      const px = x + i * vao;
      this.fundo.push(this.add.image(px, y, 'sombra').setAlpha(0.35).setScale(0.6, 0.8).setDepth(y - 1));
      if (!this.mundo.chefesVencidos.includes(chefe)) return;
      const arma = this.add.image(px, y - altura, `arma_${chefe}`).setOrigin(0, 0.5).setAngle(90).setDepth(y);
      // O que passa do chão está enterrado.
      const comprimento = arma.width;
      arma.setX(px).setY(y - Math.min(altura, comprimento * 0.9)).setCrop(0, 0, Math.min(altura, comprimento * 0.9), arma.height);
      this.fundo.push(arma, this.add.image(px, y, 'monte').setOrigin(0.5, 1).setDepth(y + 0.1));
    });
  }

  private mostrarBau(): void {
    this.bau?.setTexture(`bau_${estadoDoBau(this.mundo)}`);
  }

  private montarPassagens(): void {
    for (const peca of this.passagens) peca.destroy();
    this.passagens = [];
    for (const passagem of salaAtual(this.mundo).passagens) {
      const { x, y, vertical } = passagem;
      if (vertical) {
        // Escada para o mato do fundo ou para baixo, na beira.
        const pe = vertical === 'sobe' ? y - 4 : y + 34;
        this.passagens.push(this.add.image(x, pe, `escada_${vertical}`).setOrigin(0.5, 1).setDepth(vertical === 'sobe' ? -6.2 : -4));
        for (const lado of [-27, 27]) this.passagens.push(this.add.image(x + lado, y + (vertical === 'sobe' ? 0 : 6), 'lampiao').setOrigin(0.5, 1).setDepth(y));
        continue;
      }
      const aberta = passagemAberta(this.mundo, passagem);
      this.passagens.push(
        this.add.image(x, y - 6, 'luz_passagem').setDepth(-4).setTint(aberta ? 0xffffff : 0x3a3058).setAlpha(aberta ? 1 : 0.7),
      );
      for (const lado of [-32, 32]) {
        this.passagens.push(
          this.add.image(x, y + lado, aberta ? 'lampiao' : 'lampiao_apagado').setOrigin(0.5, 1).setDepth(y + lado),
        );
      }
      if (!aberta) this.passagens.push(this.add.image(x, y - 6, 'cadeado').setDepth(y));
    }
  }

  /** Área vermelha no chão: vai enchendo até o golpe especial do chefe sair. */
  private desenharPerigo(): void {
    this.perigo.clear();
    for (const inimigo of inimigosAqui(this.mundo)) {
      const g = inimigo.golpeAvisado;
      // No salto a área continua marcada até ele cair.
      if (!g || (inimigo.estado !== 'preparar' && g.jeito !== 'salto')) continue;
      const cheio = inimigo.estado === 'preparar' ? 1 - inimigo.tempo / g.preparo : 1;
      const { de, ate, raio } = g;
      if (emLinha(g.jeito)) {
        const grossura = raio * 1.7;
        this.perigo.lineStyle(grossura, 0xd2232a, 0.28).lineBetween(de.x, de.y, ate.x, ate.y);
        this.perigo
          .lineStyle(grossura, 0xd2232a, 0.38)
          .lineBetween(de.x, de.y, de.x + (ate.x - de.x) * cheio, de.y + (ate.y - de.y) * cheio);
      } else {
        const d = raio * 2;
        for (const { x, y } of [ate, ...g.outros]) {
          this.perigo.fillStyle(0xd2232a, 0.25).fillEllipse(x, y, d, d / 1.5, 40);
          this.perigo.lineStyle(2, 0xff5a52, 0.9).strokeEllipse(x, y, d, d / 1.5, 40);
          this.perigo.fillStyle(0xd2232a, 0.35).fillEllipse(x, y, d * cheio, (d / 1.5) * cheio, 40);
        }
      }
    }
  }

  private mostrar(evento: Evento): void {
    switch (evento.tipo) {
      case 'ataque':
        tocar(ARMAS[evento.arma].tipo);
        if (evento.espaco === 0) {
          this.mostrarGolpe(evento, this.heroi.atacar());
        } else {
          this.flutuantes[evento.espaco]?.atacar(this.mundo.heroi, evento.alvo);
          const { forma } = ARMAS[evento.arma];
          if (forma.jeito === 'queda') {
            for (const parte of [1, 0.6]) this.mostrarOnda(evento.alvo.x, evento.alvo.y, forma.raio * parte, evento.batida * 1000, VISUAL[evento.arma].rastro);
          }
        }
        break;
      case 'golpe': {
        const { vida, especie } = inimigosAqui(this.mundo)[evento.inimigo];
        const firme = ['chefe', 'planta'].includes(INIMIGOS[especie].comportamento);
        this.inimigos[evento.inimigo].piscar(firme ? 0 : TRANCO * Math.sign(evento.x - this.mundo.heroi.x));
        this.marcar(evento.arma, evento.x, evento.y - 18, evento.critico);
        // A batida que mata tem o próprio clarão.
        if (vida > 0) this.mostrarImpacto(evento.x, evento.y - 18, evento.critico ? 'forte' : 'leve');
        if (evento.critico) this.soltarFaiscas(evento.x, evento.y - 18, 4);
        if (evento.critico) tocar('critico');
        break;
      }
      case 'morte': {
        const { comportamento, altura } = INIMIGOS[inimigosAqui(this.mundo)[evento.inimigo].especie];
        this.mostrarImpacto(evento.x, evento.y - 18, 'final');
        // O chefe tem a própria cena de queda.
        if (comportamento !== 'chefe') this.soltarPedacos(this.inimigos[evento.inimigo].desenho, altura, evento.x, evento.y);
        this.soltarLuzes(evento.x, evento.y - 18, evento.premio ? 0xffffff : 0xffcf5c);
        this.time.delayedCall(380, () => tocar(evento.arma || evento.peca ? 'copia' : 'absorver'));
        if (evento.arma || evento.peca) this.salvar();
        break;
      }
      case 'chefeVencido':
        this.lento = LENTO.duracao;
        this.comecarSilhueta();
        tocar('vitoria');
        escolherMusica(MUSICA[this.regiao]);
        this.soltarFaiscas(this.mundo.heroi.x, this.mundo.heroi.y - 30, 16);
        this.montarArmas();
        this.montarPassagens();
        this.salvar();
        break;
      case 'chefeDaNoite':
        tocar('chefe');
        break;
      case 'etapaVencida':
        tocar('copia');
        this.soltarFaiscas(evento.x, evento.y - 24, 14);
        break;
      case 'poder':
        if (evento.quebrou) this.soltarFaiscas(evento.x, evento.y - 24, 12);
        else if (evento.poder === 'bando' || evento.poder === 'casca') this.mostrarOnda(evento.x, evento.y, 46);
        break;
      case 'cacadaFim':
        if (evento.copias || evento.metas.length) tocar('evoluir');
        this.montarArmas();
        this.salvar();
        break;
      case 'lampiaoAceso': {
        const { x, y } = LAMPIOES[evento.qual];
        this.luzes[evento.qual]?.setTexture('luz_mangue');
        tocar('acender');
        this.soltarFaiscas(x, y - 24, 14);
        this.mostrarOnda(x, y, 40);
        break;
      }
      case 'bauAberto': {
        const { x, y } = salaAtual(this.mundo).bau!;
        tocar('evoluir');
        this.soltarFaiscas(x, y - 14, 18);
        this.soltarLuzes(x, y - 14, 0xffcf5c);
        this.montarArmas();
        this.salvar();
        break;
      }
      case 'andarVencido':
        tocar('copia');
        this.salvar();
        break;
      case 'heroiFerido':
        if (evento.dano > 0) {
          this.heroi.piscar();
          tocar('ferido');
        }
        break;
      case 'heroiCaiu':
        tocar('queda');
        escolherMusica(MUSICA[this.regiao]);
        break;
      case 'chefeGolpeou':
        if (evento.jeito === 'raio') {
          for (const lugar of evento.lugares) this.cairDoCeu(lugar, evento.especie);
          break;
        }
        tocar(evento.jeito === 'investida' ? 'investida' : 'chefe');
        if (evento.jeito !== 'investida' && preferencias.tremor) this.balanco = BALANCO.duracao;
        break;
      case 'inimigoGolpeou':
        switch (INIMIGOS[evento.especie].comportamento) {
          case 'bruto':
          case 'chefe':
            tocar('pancada');
            this.mostrarOnda(evento.ate.x, evento.ate.y, RAIO_PANCADA);
            break;
          case 'arqueiro':
            tocar('flecha');
            this.voarFlecha(evento.de, evento.ate, evento.especie === 'zarabatana' ? 'dardo' : 'flecha');
            break;
          case 'lanceiro':
            tocar('perfuracao');
        }
        break;
      case 'desviou':
        tocar('desvio');
        break;
      case 'mudouSala': {
        const regiaoAntes = this.regiao;
        this.montarSala();
        this.seguirHeroi();
        this.cameras.main.fadeIn(220, 27, 22, 38);
        tocar('passagem');
        this.escolherClima();
        this.salvar();
        // Quem sobe depressa não pode ler a faixa do andar de baixo.
        if (this.regiao !== regiaoAntes || this.mundo.arena) telas().querySelector('.faixa')?.remove();
        const noTopo = this.mundo.arena?.andar === TORRE.andares;
        const falas = noTopo ? FALAS.rubro : evento.primeiraVez ? FALAS_DA_SALA[evento.sala] : undefined;
        const conversa = falas ? mostrarFalas(falas) : Promise.resolve();
        // Na Torre a fraqueza muda no caminho: cada bloco de andares se apresenta.
        const novoBloco = this.mundo.arena?.tipo === 'torre' && this.mundo.arena.andar % 5 === 1;
        if (this.regiao !== regiaoAntes || novoBloco) void conversa.then(() => mostrarFaixa(regiaoAtual(this.mundo)));
        break;
      }
    }
  }

  private voarFlecha(de: Ponto, ate: Ponto, imagem: string): void {
    const flecha = this.add
      .image(de.x, de.y - 16, imagem)
      .setRotation(Math.atan2(ate.y - de.y, ate.x - de.x))
      .setDepth(de.y + 1);
    this.tweens.add({ targets: flecha, x: ate.x, y: ate.y - 16, duration: 170, onComplete: () => flecha.destroy() });
  }

  /** Raio do Guardião, teia da Tecelã ou a coluna dos outros chefes. */
  private cairDoCeu({ x, y }: Ponto, especie: IdInimigo): void {
    const coluna = COLUNA[especie];
    if (coluna) {
      tocar(coluna.som);
      const jato = this.add.image(x, y + 6, coluna.imagem).setOrigin(0.5, 1).setDepth(y + 6).setScale(1, 0.1);
      this.mostrarOnda(x, y, 32);
      this.tweens.add({ targets: jato, scaleY: 1, duration: 110, ease: 'Quad.out' });
      this.tweens.add({ targets: jato, alpha: 0, delay: 260, duration: 220, onComplete: () => jato.destroy() });
      return;
    }
    const deTeia = especie === 'tecela';
    tocar(deTeia ? 'teia' : 'raio');
    const peca = deTeia
      ? this.add.image(x, y, 'teia').setDepth(2).setScale(0.3)
      : this.add.image(x, y + 3, 'raio').setOrigin(0.5, 1).setDepth(y + 3);
    if (!deTeia) this.mostrarOnda(x, y, 32);
    this.tweens.add({
      targets: peca,
      ...(deTeia ? { scale: { from: 0.3, to: 1, duration: 90 } } : {}),
      alpha: { from: 1, to: 0, delay: deTeia ? 420 : 90, duration: 240 },
      onComplete: () => peca.destroy(),
    });
  }

  private escolherClima(): void {
    const chefe = inimigosAqui(this.mundo).some(
      (i) => INIMIGOS[i.especie].comportamento === 'chefe' && i.estado !== 'morto',
    );
    escolherMusica(chefe ? 'chefe' : MUSICA[this.regiao]);
  }

  /** Cada espada deixa a própria marca no inimigo, na hora em que a lâmina chega. */
  private marcar(arma: IdArma, x: number, y: number, critico: boolean): void {
    const marca = this.add.image(x, y, `marca_${arma}_0`).setDepth(899).setVisible(false).setScale(critico ? 1.25 : 1);
    if (this.mundo.heroi.lado < 0) marca.setFlipX(true);
    this.tweens.addCounter({
      from: 0,
      to: QUADROS_DA_MARCA,
      duration: DURACAO_DA_MARCA,
      onStart: () => marca.setVisible(true),
      onUpdate: (tween) => marca.setTexture(`marca_${arma}_${Math.min(QUADROS_DA_MARCA - 1, Math.floor(tween.getValue() ?? 0))}`),
      onComplete: () => marca.destroy(),
    });
  }

  private mostrarGolpe({ arma, x, y, angulo, alvo, batida }: Extract<Evento, { tipo: 'ataque' }>, qual: 0 | 1): void {
    const { forma, alcance } = ARMAS[arma];
    const { rastro } = VISUAL[arma];
    if (forma.jeito === 'arco') {
      // Corte deitado, na altura da cintura: a meia-lua fica achatada e só acompanha de leve a altura do alvo.
      const lado = Math.cos(angulo) < 0 ? Math.PI : 0;
      // O segundo golpe desce na diagonal.
      const direcao = lado + (Math.sin(angulo) * 0.35 + qual * 0.4) * (lado ? -1 : 1);
      this.arcos.push(this.mostrarArco(x, y - 18, direcao, rastro, batida).setScale(1.1, 0.42));
    }
    if (forma.jeito === 'linha') this.mostrarRisco(x, y - 16, Math.atan2(Math.sin(angulo) * 0.67, Math.cos(angulo)), alcance, rastro, batida);
    if (forma.jeito === 'queda') this.mostrarOnda(alvo.x, alvo.y, forma.raio, batida * 1000, rastro);
  }

  /** Anel de poeira de quem bate no chão. */
  private mostrarOnda(x: number, y: number, raio: number, atraso = 0, cor = 0xffffff): void {
    const onda = this.add.ellipse(x, y, raio * 2, (raio * 2) / 1.5).setStrokeStyle(1, cor, 0.6).setScale(0.25).setDepth(2).setVisible(false);
    this.tweens.add({
      targets: onda,
      scale: 1,
      alpha: 0,
      delay: atraso,
      duration: 260,
      ease: 'Quad.out',
      onStart: () => onda.setVisible(true),
      onComplete: () => onda.destroy(),
    });
  }

  private mostrarArco(x: number, y: number, direcao: number, cor: number, batida: number): Phaser.GameObjects.Image {
    const arco = this.add
      .image(Math.round(x), Math.round(y), 'arco')
      .setOrigin(0.05, 0.5)
      .setRotation(direcao)
      .setDepth(y + 2)
      .setAlpha(0.6)
      .setTint(cor);
    // O risco só aparece quando a lâmina desce, não na hora em que ela é erguida.
    arco.setVisible(false);
    this.tweens.add({
      targets: arco,
      alpha: 0,
      delay: Math.max(0, batida * 1000 - 30),
      duration: 120,
      onStart: () => arco.setVisible(true),
      onComplete: () => {
        const i = this.arcos.indexOf(arco);
        if (i >= 0) this.arcos.splice(i, 1);
        arco.destroy();
      },
    });
    return arco;
  }

  private mostrarRisco(x: number, y: number, direcao: number, alcance: number, cor: number, batida: number): void {
    const risco = this.add
      .rectangle(x, y, alcance, 2, cor)
      .setOrigin(0, 0.5)
      .setRotation(direcao)
      .setDepth(y + 2)
      .setAlpha(0.45)
      .setVisible(false);
    this.tweens.add({ targets: risco, alpha: 0, scaleY: 0.2, delay: Math.max(0, batida * 1000 - 20), duration: 120, onStart: () => risco.setVisible(true), onComplete: () => risco.destroy() });
  }

  /** Clarão curto e anel fino no lugar da batida. Com muitas lâminas ao mesmo tempo, as leves não se amontoam. */
  private mostrarImpacto(x: number, y: number, forca: ForcaDoImpacto): void {
    const agora = this.time.now;
    if (forca === 'leve' && agora - this.ultimoImpacto < ESPACO_DOS_IMPACTOS) return;
    this.ultimoImpacto = agora;
    const impacto = this.add.image(Math.round(x), Math.round(y), `impacto_${forca}_0`).setDepth(898).setAlpha(forca === 'leve' ? 0.75 : 0.9);
    this.tweens.addCounter({
      from: 0,
      to: QUADROS_DO_IMPACTO,
      duration: forca === 'leve' ? 120 : 160,
      onUpdate: (tween) => impacto.setTexture(`impacto_${forca}_${Math.min(QUADROS_DO_IMPACTO - 1, Math.floor(tween.getValue() ?? 0))}`),
      onComplete: () => impacto.destroy(),
    });
  }

  /** O corpo vira pedacinhos: cada um se solta quando o recorte chega na altura dele, voa para fora e apaga. */
  private soltarPedacos(desenho: string, altura: number, x: number, y: number): void {
    const cores = this.coresDe(desenho);
    for (let i = 0; i < PEDACOS; i++) {
      const parte = i / (PEDACOS - 1);
      const lado = i % 2 ? 1 : -1;
      const deX = x + lado * (2 + Math.random() * 6);
      const deY = y - altura * (1 - parte);
      const pedaco = this.add
        .image(deX, deY, 'faisca')
        .setDepth(897)
        .setTint(i % 3 ? cores[i % cores.length] : 0xffffff)
        .setScale(i % 3 === 1 ? 1.5 : 1)
        .setVisible(false);
      this.tweens.add({
        targets: pedaco,
        x: deX + lado * (8 + Math.random() * 16),
        y: deY - 12 + Math.random() * 16,
        delay: (BRANCO_AO_MORRER + (DURACAO_SUMIR - BRANCO_AO_MORRER) * parte) * 1000 - 20,
        duration: 340,
        ease: 'Cubic.out',
        onStart: () => pedaco.setVisible(true),
        onUpdate: (tween) => pedaco.setAlpha(Math.min(1, (1 - tween.progress) * 2.5)),
        onComplete: () => pedaco.destroy(),
      });
    }
  }

  /** Algumas cores tiradas do próprio desenho, para os pedacinhos combinarem com quem caiu. */
  private coresDe(desenho: string): number[] {
    const prontas = this.cores.get(desenho);
    if (prontas) return prontas;
    const { width, height } = this.textures.getFrame(desenho);
    const cores: number[] = [];
    const apagadas: number[] = [];
    for (let n = 1; n < 60 && cores.length < 6; n++) {
      const cor = this.textures.getPixel(Math.floor(width * (0.3 + ((n * 0.37) % 0.4))), Math.floor(height * (0.2 + ((n * 0.61) % 0.7))), desenho);
      if (!cor || cor.alpha < 200) continue;
      // Contorno escuro e tom de terra sumiriam no chão.
      if (cor.s > 0.45 && cor.v > 0.6) cores.push(cor.color);
      else if (cor.v > 0.6) apagadas.push(cor.color);
    }
    if (cores.length < 2) cores.push(...apagadas.slice(0, 4));
    if (!cores.length) cores.push(0xffffff);
    this.cores.set(desenho, cores);
    return cores;
  }

  private soltarFaiscas(x: number, y: number, quantas: number): void {
    for (let i = 0; i < quantas; i++) {
      const faisca = this.add.image(x, y, 'faisca').setDepth(900);
      const direcao = Math.random() * Math.PI * 2;
      const longe = 8 + Math.random() * 14;
      this.tweens.add({
        targets: faisca,
        x: x + Math.cos(direcao) * longe,
        y: y + Math.sin(direcao) * longe,
        alpha: 0,
        duration: 220 + Math.random() * 120,
        ease: 'Quad.out',
        onComplete: () => faisca.destroy(),
      });
    }
  }

  /** Rastros de luz que saem do inimigo e perseguem o herói, mesmo andando. */
  private soltarLuzes(x: number, y: number, cor: number): void {
    for (let i = 0; i < 6; i++) {
      const luz = this.add.image(x, y, 'luz').setDepth(901).setTint(cor);
      const curvaX = x + (Math.random() - 0.5) * 60;
      const curvaY = y - 10 - Math.random() * 30;
      const voo = { t: 0 };
      this.tweens.add({
        targets: voo,
        t: 1,
        duration: 380 + i * 45,
        ease: 'Sine.in',
        onUpdate: () => {
          const { t } = voo;
          const r = 1 - t;
          luz.setPosition(
            r * r * x + 2 * r * t * curvaX + t * t * this.mundo.heroi.x,
            r * r * y + 2 * r * t * curvaY + t * t * (this.mundo.heroi.y - 18),
          );
          luz.setScale(1 - t * 0.5);
        },
        onComplete: () => luz.destroy(),
      });
    }
  }
}
