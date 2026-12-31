import Phaser from 'phaser';
import { ARMAS, type IdArma } from '../dados/armas';
import { COR_DA_CLASSE, INIMIGOS, type IdInimigo } from '../dados/inimigos';
import { LENTO } from '../dados/balanceamento';
import { PECAS, type IdPeca } from '../dados/pecas';
import { PODER, TORRE, type Poder } from '../dados/arenas';
import { ARMA_DA_FORJA, LUGAR_DAS_ARMAS, RASTROS, type IdRastro } from '../dados/missoes';
import { LAMPIOES, type IdSala } from '../dados/regioes';
import { CONVERSAS, DICA_DO_CHEFE, DICAS, TEXTOS, VITORIA } from '../dados/textos';
import { podeEvoluir, copiasParaEvoluir } from '../sistemas/armas';
import { relacoesDe } from '../sistemas/combate';
import { inimigosAqui, regiaoAtual, type Evento, type Inimigo } from '../sistemas/estado';
import { vidaMaxima } from '../sistemas/livro';
import { DURACAO_SUMIR } from '../entidades/Inimigo';
import { vetorDoControle } from '../sistemas/espaco';
import { bandeiras } from '../sistemas/mapa';
import type { Assunto } from '../sistemas/missoes';
import { formatar } from '../sistemas/numeros';
import { topoTrancado } from '../sistemas/arena';
import { abrirForja, abrirRastro } from '../ui/Missoes';
import { abrirTeste } from '../ui/Teste';
import { abrirCacada, abrirTorre, mostrarFimDaCacada, Placar } from '../ui/Arenas';
import { Barra, COR_RELACAO, criarTexto, escrever, seloDaRelacao } from '../ui/Barra';
import { abrirBolsa, type Aba } from '../ui/Bolsa';
import { BarraEspacos } from '../ui/BarraEspacos';
import { abrirConfiguracoes } from '../ui/Configuracoes';
import { RAIO_CONTROLE } from '../ui/controle';
import { abrirModal, avisar, botao, criar, formatarTempo, telas } from '../ui/dom';
import { mostrarFalas } from '../ui/Dialogo';
import { Flutuantes } from '../ui/Flutuantes';
import { iconeDoPremio, ICONE_TIPO } from '../ui/icones';
import { imagem } from '../ui/imagens';
import { Mapa } from '../ui/Mapa';
import { Painel } from '../ui/Painel';
import { manterAcesa } from '../ui/tela';
import { mudarPreferencia, preferencias } from '../preferencias';
import { tocar } from '../som/som';
import type { Jogo } from './Jogo';

const NOVA_PECA = { cabeca: 'Peça nova', corpo: 'Peça nova' } as const;
const DURACAO_BORDA = 0.35;
const MAXIMO_BANDEIRAS = 8;

const ehChefe = (inimigo: Inimigo) => INIMIGOS[inimigo.especie].comportamento === 'chefe';

/** Tudo que fica por cima do mundo, na resolução cheia da tela para os textos ficarem nítidos. */
/** O que aparece em cima do chefe da Caçada quando ele usa o poder. */
const AVISO_DO_PODER: Record<Poder, [string, string]> = {
  casca: ['Fechou a casca!', '#c8d4e8'],
  cura: ['+ vida', '#8af08f'],
  fogo: ['', '#ff9a50'],
  roubo: ['Roubou vida', '#ff8c94'],
  caras: ['Trocou de cara!', '#d8a8ff'],
  veneno: ['', '#c8f060'],
  bando: ['Chamou ajuda!', '#ffd860'],
};

export class Interface extends Phaser.Scene {
  pronta = false;
  private jogo!: Jogo;
  private barraHeroi!: Barra;
  private barras!: Barra[];
  private flutuantes!: Flutuantes;
  private controle!: Phaser.GameObjects.Graphics;
  private borda!: Phaser.GameObjects.Graphics;
  private painel!: Painel;
  private chefe: {
    indice: number;
    grupo: Phaser.GameObjects.Container;
    cheio: Phaser.GameObjects.Rectangle;
    numero: Phaser.GameObjects.Text;
  } | null = null;
  private contador: Phaser.GameObjects.Text | null = null;
  private bandeiras: { mastro: Phaser.GameObjects.Image; tempo: Phaser.GameObjects.Text }[] = [];
  private espacos!: BarraEspacos;
  private mapa!: Mapa;
  private placar!: Placar;
  private bolsa!: HTMLButtonElement;
  private ajuda!: Phaser.GameObjects.Text;
  private queda!: Phaser.GameObjects.Container;
  private dica!: Phaser.GameObjects.Text;
  private jaAndou = false;
  private avisouResistencia = false;
  private ferido = 0;

  constructor() {
    super('Interface');
  }

  create(): void {
    this.jogo = this.scene.get('Jogo') as Jogo;
    this.jaAndou = this.jogo.mundo.jogado > 0;
    this.montarBotoes();
    this.montar();
    this.pronta = true;
    this.scale.on('resize', () => this.trocarSala());
  }

  /** Refaz tudo que depende da sala ou do tamanho da tela. */
  trocarSala(): void {
    this.time.removeAllEvents();
    this.tweens.killAll();
    this.flutuantes.destruir();
    this.children.removeAll(true);
    this.montar();
  }

  /** Para eventos que nasceram fora do passo normal do jogo. */
  contar(eventos: Evento[]): void {
    this.trocarSala();
    for (const evento of eventos) this.reagir(evento);
  }

  /** Chamada pela cena Jogo depois de mover o mundo, para as barras não atrasarem um quadro. */
  sincronizar(eventos: Evento[], dt: number, tempo: number): void {
    if (eventos.some((e) => e.tipo === 'mudouSala')) this.trocarSala();
    for (const evento of eventos) this.reagir(evento);
    const { mundo, tela } = this.jogo;
    const { heroi } = mundo;
    const d = tela.densidade;

    inimigosAqui(mundo).forEach((inimigo, i) => {
      const p = this.jogo.naTela(inimigo.x, inimigo.y - INIMIGOS[inimigo.especie].altura);
      const longe = 60 * d;
      if (inimigo.estado === 'morto' || ehChefe(inimigo) || p.x < -longe || p.x > tela.largura + longe) {
        this.barras[i].esconder();
        return;
      }
      const { premio, arma, peca } = inimigo;
      this.barras[i].mostrar(
        p.x,
        p.y - 9 * d,
        inimigo.vida,
        inimigo.vidaMaxima,
        premio
          ? { icone: iconeDoPremio(premio), valor: formatar(premio.valor) }
          : arma
            ? { icone: `arma_${arma}`, valor: '' }
            : peca
              ? { icone: `peca_${peca}`, valor: '' }
              : undefined,
        COR_DA_CLASSE[inimigo.classe],
      );
    });
    this.atualizarChefe();
    this.atualizarContador();
    this.atualizarBandeiras();
    this.espacos.atualizar(heroi);
    this.mapa.atualizar(tempo);
    this.placar.atualizar(mundo);

    const caido = heroi.caido > 0;
    const p = this.jogo.naTela(heroi.x, heroi.y - 40);
    if (caido) this.barraHeroi.esconder();
    else this.barraHeroi.mostrar(p.x, p.y - (heroi.cabeca ? 19 : 9) * d, heroi.vida, vidaMaxima(heroi));

    this.painel.atualizar(mundo);
    this.queda.setVisible(caido);
    this.ajuda.setVisible(!caido);

    if (heroi.andando && !this.jaAndou) {
      this.jaAndou = true;
      this.tweens.add({ targets: this.ajuda, alpha: 0, delay: 1500, duration: 500 });
    }
    this.ferido = Math.max(0, this.ferido - dt);
    this.borda.setAlpha(this.ferido / DURACAO_BORDA);
    this.flutuantes.atualizar(dt);
    this.desenharControle();
  }

  private reagir(evento: Evento): void {
    const { heroi } = this.jogo.mundo;
    switch (evento.tipo) {
      case 'golpe': {
        // Acima da barra de vida e do prêmio, para não cobrir nenhum dos dois.
        const { especie } = inimigosAqui(this.jogo.mundo)[evento.inimigo];
        const p = this.jogo.naTela(evento.x, evento.y - INIMIGOS[especie].altura - 25);
        const texto = formatar(evento.dano) + (evento.critico ? ' ★' : '');
        this.flutuantes.soltar(
          p.x, p.y, texto, COR_RELACAO[evento.relacao], ICONE_TIPO[evento.tipoDano], evento.critico ? 21 : 16, `inimigo${evento.inimigo}`,
        );
        if (evento.relacao === 'resiste' && !this.avisouResistencia) {
          this.avisouResistencia = true;
          avisar(TEXTOS.resistiu, 6);
        }
        break;
      }
      case 'morte': {
        const { premio, arma, peca } = evento;
        if (arma) this.anunciarCopia(arma);
        if (peca) this.anunciarPeca(peca);
        if (!premio) break;
        // Espera os rastros de luz chegarem ao herói.
        this.time.delayedCall(420, () => {
          const p = this.jogo.naTela(heroi.x, heroi.y - 50);
          this.flutuantes.soltar(p.x, p.y, `+${formatar(premio.valor)}`, '#ffe48a', iconeDoPremio(premio), 18);
        });
        break;
      }
      case 'desviou': {
        const p = this.jogo.naTela(evento.x, evento.y - 36);
        this.flutuantes.soltar(p.x, p.y, 'Desvio', '#8fd0ff', null, 17);
        break;
      }
      case 'conversou':
        void this.conversar(evento.assunto);
        break;
      case 'loboVencido': {
        const { etapas, kiba } = RASTROS[evento.rastro];
        avisar(
          evento.vencidos < etapas.length
            ? `Lobo ${evento.vencidos} de ${etapas.length}. O rastro segue em outra sala.`
            : `Os quatro lobos caíram! Volte até Kiba, na sala ${kiba}.`,
          5,
        );
        this.time.delayedCall(1100, () => {
          const p = this.jogo.naTela(heroi.x, heroi.y - 50);
          this.flutuantes.soltar(p.x, p.y, `+${formatar(evento.premio.valor)}`, '#8af0ff', iconeDoPremio(evento.premio), 24);
        });
        this.jogo.salvar();
        break;
      }
      case 'topoTrancado':
        avisar('A última escada está trancada. Dona Tomo forja a lâmina que abre: sala 1-2.', 8);
        break;
      case 'bauAberto': {
        const { arma, copias, tinta } = evento;
        avisar(`Baú: +${copias} ${ARMAS[arma].nome} e +${tinta} de Tinta`, 6);
        this.espacos.redesenhar(heroi);
        break;
      }
      case 'tintaRara':
        avisar('Tinta Rara! Leve ao Corujão, na sala 1-3.', 6);
        this.jogo.salvar();
        break;
      case 'lampiaoAceso':
        avisar(
          evento.acesos < LAMPIOES.length
            ? `Lampião aceso: ${evento.acesos} de ${LAMPIOES.length}.`
            : 'Todos os lampiões acesos! Volte até Umi, na sala 6-1.',
          5,
        );
        this.jogo.salvar();
        break;
      case 'andarVencido':
        if (evento.andar < TORRE.andares && !topoTrancado(this.jogo.mundo)) avisar(`Andar ${evento.andar} vencido!`, 2);
        this.espacos.redesenhar(heroi);
        break;
      case 'cacadaFim':
        this.espacos.redesenhar(heroi);
        if (evento.metas.length) this.bolsa.classList.add('novidade');
        mostrarFimDaCacada(evento, () => this.abrirCacada(evento.dia));
        break;
      case 'chefeDaNoite':
        avisar(`${INIMIGOS[evento.especie].nome} chegou!`, 2);
        break;
      case 'etapaVencida': {
        const p = this.jogo.naTela(evento.x, evento.y - 60);
        this.flutuantes.soltar(p.x, p.y, `Etapa ${evento.etapa}!`, '#ffe48a', null, 24);
        break;
      }
      case 'poder': {
        const p = this.jogo.naTela(evento.x, evento.y - 74);
        const [texto, cor] = evento.quebrou ? ['Quebrou!', '#ffe48a'] : AVISO_DO_PODER[evento.poder];
        this.flutuantes.soltar(p.x, p.y, texto, cor, null, 17);
        if (evento.poder === 'caras') this.refazerFraquezas();
        break;
      }
      case 'veneno': {
        const p = this.jogo.naTela(heroi.x, heroi.y - 30);
        this.flutuantes.soltar(p.x, p.y, `-${formatar(evento.dano)}`, '#c8f060', null, 15);
        break;
      }
      case 'curou': {
        const p = this.jogo.naTela(heroi.x, heroi.y - 40);
        this.flutuantes.soltar(p.x, p.y, `+${formatar(evento.valor)}`, '#7dff8a', 'icone_vida', 18);
        break;
      }
      case 'heroiFerido': {
        const p = this.jogo.naTela(heroi.x, heroi.y - 24);
        this.flutuantes.soltar(p.x, p.y, evento.dano > 0 ? `-${formatar(evento.dano)}` : '0', '#ff9a8f', null, 15);
        if (evento.dano > 0) this.ferido = DURACAO_BORDA;
        break;
      }
      case 'heroiCaiu':
        this.dica.setText(
          evento.dica === 'chefe' && evento.faltou !== undefined
            ? `${this.dicaDoChefe() ?? DICAS.chefe}\nFaltou tirar ${Math.ceil(evento.faltou * 100)}% da vida.`
            : DICAS[evento.dica],
        );
        break;
      case 'chefeVencido':
        // Espera a cena em silhueta acabar.
        setTimeout(() => this.mostrarVitoria(evento.especie, evento.primeiraVez), LENTO.duracao * 1000 + 350);
        break;
      case 'portaTrancada':
        avisar(evento.motivo ?? TEXTOS.caminhoFechado);
        break;
    }
  }

  private async conversar(assunto: Assunto): Promise<void> {
    await mostrarFalas(CONVERSAS[assunto]);
    if (assunto === 'lobosPronta' || assunto === 'luzesPronta') {
      this.jogo.montarArmas();
      this.espacos.redesenhar(this.jogo.mundo.heroi);
      tocar('evoluir');
      avisar(`Espaço Arma ${this.jogo.mundo.heroi.espacos.length} aberto!`, 4);
    }
    if (assunto === 'livroRestaurado') tocar('evoluir');
    if (assunto === 'forjaPronta') {
      this.jogo.montarArmas();
      tocar('evoluir');
      this.anunciarCopia(ARMA_DA_FORJA);
    }
    this.jogo.salvar();
    const rastro = (Object.keys(RASTROS) as IdRastro[]).find((r) => assunto === `${r}Nova` || assunto === `${r}Ativa` || assunto === `${r}Pronta`);
    if (rastro) abrirRastro(this.jogo.mundo, rastro, (sala) => this.mapa.abrir(sala));
    if (assunto === 'forjaNova' || assunto === 'forjaEntrega' || assunto === 'forjaPronta' || assunto === 'tomoEscolha') this.abrirForja();
    if (assunto === 'torreTrancada') this.abrirForja();
    if (assunto === 'torreNova' || assunto === 'torre') abrirTorre(this.jogo.mundo, () => this.jogo.subirTorre());
    if (assunto === 'cacadaNova' || assunto === 'cacada') this.abrirCacada();
    if (assunto === 'livroRestaurado' || assunto === 'livroAberto') this.abrirBolsa('livro');
  }

  private abrirForja(): void {
    const { mundo } = this.jogo;
    abrirForja(mundo, (sala: IdSala) => this.mapa.abrir(sala), () => this.abrirCacada());
  }

  private abrirCacada(dia?: number): void {
    const { jogo } = this;
    abrirCacada(jogo.mundo, { cacar: (d) => jogo.cacar(d), retratar: (quem) => jogo.retratar(quem) }, dia);
  }

  /** A fraqueza mudou no meio da luta: troca os selos das barras. */
  private refazerFraquezas(): void {
    for (const barra of this.barras) barra.destruir();
    this.montarBarras();
    this.chefe?.grupo.destroy();
    this.montarBarraChefe();
  }

  private montarBarras(): void {
    const { mundo, tela } = this.jogo;
    const regiao = regiaoAtual(mundo);
    this.barras = inimigosAqui(mundo).map((i) => new Barra(this, tela.densidade, i.classe === 'elite' ? 56 : 44, 0xd9484d, true, relacoesDe(i.especie, regiao)));
    // A barra nasce fora do lugar: só aparece quando alguém a posiciona.
    for (const barra of this.barras) barra.esconder();
  }

  private anunciarPeca(peca: IdPeca): void {
    const { heroi } = this.jogo.mundo;
    this.espacos.redesenhar(heroi);
    this.bolsa.classList.add('novidade');
    const copias = heroi.pecas[peca]!;
    avisar(copias === 1 ? `${NOVA_PECA[PECAS[peca].lugar]}: ${PECAS[peca].nome}!` : `+1 cópia: ${PECAS[peca].nome} (x${copias})`);
  }

  private dicaDoChefe(): string | undefined {
    const chefe = inimigosAqui(this.jogo.mundo).find(ehChefe);
    return chefe && DICA_DO_CHEFE[chefe.especie];
  }

  private anunciarCopia(arma: IdArma): void {
    const { heroi } = this.jogo.mundo;
    this.espacos.redesenhar(heroi);
    this.bolsa.classList.add('novidade');
    const copias = heroi.armas[arma]!;
    avisar(copias === 1 ? `Arma nova: ${ARMAS[arma].nome}!` : `+1 cópia: ${ARMAS[arma].nome} (x${copias})`);
    // Só na hora em que completa: depois disso o ! da bolsa já lembra.
    if (copias === copiasParaEvoluir(arma) && podeEvoluir(heroi, arma)) avisar(`${ARMAS[arma].nome} pode evoluir! Abra a bolsa.`, 5);
  }

  private mostrarVitoria(especie: IdInimigo, primeiraVez: boolean): void {
    const { mundo } = this.jogo;
    const { nome, texto } = VITORIA[especie]!;
    const { arma, peca } = inimigosAqui(mundo).find((i) => i.especie === especie) ?? {};
    const { caixa, fechar } = abrirModal('Vitória!');
    caixa.classList.add('vitoria');
    const premios = criar('div', 'premios');
    const linha = (icone: string, texto: string) => {
      const l = criar('div');
      l.append(imagem(icone, 1.6, 64), texto);
      premios.append(l);
    };
    linha(ICONE_TIPO[INIMIGOS[especie].da ?? regiaoAtual(mundo).tipoDanoAbsorvido], `Você absorveu a força ${nome}`);
    if (arma) linha(`arma_${arma}`, `${primeiraVez ? 'Arma nova' : '+1 cópia'}: ${ARMAS[arma].nome}`);
    if (peca) linha(`peca_${peca}`, `${primeiraVez ? NOVA_PECA[PECAS[peca].lugar] : '+1 cópia'}: ${PECAS[peca].nome}`);
    if (primeiraVez && especie === 'tecela') linha('cadeado', 'Espaço Cabeça aberto');
    if (primeiraVez && especie === 'ogro') linha('cadeado', 'Espaço Corpo aberto');
    if (primeiraVez && especie === 'rubro') linha('cadeado', 'Espaço Arma 5 aberto');
    if (primeiraVez && especie === 'capitao') linha('cadeado', 'Espaço Arma 2 aberto');
    caixa.append(
      premios,
      criar('p', '', primeiraVez || especie === 'rubro' ? texto : 'O chefe volta em 10 minutos.'),
      botao('Continuar', fechar),
    );
  }

  private atualizarChefe(): void {
    if (!this.chefe) return;
    const chefe = inimigosAqui(this.jogo.mundo)[this.chefe.indice];
    const lutando = chefe.estado !== 'morto' && chefe.estado !== 'parado';
    this.chefe.grupo.setVisible(lutando);
    if (!lutando) return;
    // Com a casca fechada, a barra fica cinza e mostra a dela.
    const comCasca = chefe.casca > 0;
    this.chefe.cheio.setFillStyle(comCasca ? 0x9aa6b8 : 0xd9484d).setScale(comCasca ? Math.min(1, chefe.casca / (chefe.vidaMaxima * PODER.casca.vida)) : chefe.vida / chefe.vidaMaxima, 1);
    escrever(this.chefe.numero, (comCasca ? 'Casca ' : '') + formatar(Math.ceil(comCasca ? chefe.casca : chefe.vida)));
  }

  /** Quantas armas de chefe já estão com o Corujão. */
  private atualizarContador(): void {
    if (!this.contador) return;
    const { mundo, tela } = this.jogo;
    const { chefes } = TORRE;
    const { x, y } = LUGAR_DAS_ARMAS;
    const p = this.jogo.naTela(x + (LUGAR_DAS_ARMAS.vao * (chefes.length - 1)) / 2, y - LUGAR_DAS_ARMAS.altura);
    escrever(this.contador, `${chefes.filter((c) => mundo.chefesVencidos.includes(c)).length} de ${chefes.length}`).setPosition(p.x, p.y - 8 * tela.densidade);
  }

  private atualizarBandeiras(): void {
    const { mundo, tela } = this.jogo;
    // Espera o corpo acabar de sumir.
    const ativas = bandeiras(mundo, mundo.sala).filter((b) => b.desde > DURACAO_SUMIR);
    this.bandeiras.forEach(({ mastro, tempo }, i) => {
      const b = ativas[i];
      mastro.setVisible(b !== undefined);
      tempo.setVisible(b !== undefined);
      if (!b) return;
      const p = this.jogo.naTela(b.x, b.y);
      mastro.setPosition(p.x, p.y).setScale(tela.escala);
      escrever(tempo, formatarTempo(b.falta)).setPosition(p.x, p.y + 9 * tela.densidade);
    });
  }

  private montarBotoes(): void {
    const { jogo } = this;
    const abrir = (aba?: Aba) => this.abrirBolsa(aba);
    const testar = () => abrirTeste({ emTeste: jogo.emTeste, comecar: (ponto) => jogo.testar(ponto), sair: () => jogo.sairDoTeste() });
    if (jogo.emTeste) telas().append(botao('Modo de teste', testar, 'emTeste pequeno'));
    this.painel = new Painel();
    this.bolsa = botao('', () => abrir(), 'bolsa');
    this.bolsa.append(imagem('icone_bolsa', 1.7), criar('span', 'rotulo', 'Bolsa'));
    const configurar = botao('', () => abrirConfiguracoes({
      progresso: () => jogo.progresso(),
      trocar: (salvo) => jogo.trocarProgresso(salvo),
      recomecar: () => jogo.recomecar(),
      destravar: () => jogo.destravar(),
      testar: jogo.emTeste ? null : testar,
    }), 'configurar');
    configurar.append(imagem('icone_engrenagem', 1.4));
    configurar.setAttribute('aria-label', 'Configurações');
    telas().append(this.bolsa, configurar, this.botaoAutomatico());
    this.espacos = new BarraEspacos(abrir);
    this.espacos.redesenhar(jogo.mundo.heroi);
    this.mapa = new Mapa(() => jogo.mundo, (sala) => jogo.viajar(sala));
    this.placar = new Placar();
  }

  /** Liga e desliga a caça sozinha. Fica ligada entre uma abertura e outra do jogo. */
  private botaoAutomatico(): HTMLButtonElement {
    const mostrar = () => {
      const ligado = preferencias.automatico;
      b.classList.toggle('ligado', ligado);
      b.setAttribute('aria-pressed', String(ligado));
      manterAcesa(ligado);
    };
    const b = botao('Auto', () => {
      mudarPreferencia('automatico', !preferencias.automatico);
      mostrar();
      if (preferencias.automatico) avisar(TEXTOS.automatico, 5);
    }, 'automatico');
    b.setAttribute('aria-label', 'Modo automático');
    mostrar();
    return b;
  }

  private abrirBolsa(aba?: Aba): void {
    const { jogo } = this;
    this.bolsa.classList.remove('novidade');
    abrirBolsa(jogo.mundo, () => {
      jogo.montarArmas();
      this.espacos.redesenhar(jogo.mundo.heroi);
      jogo.salvar();
    }, aba);
  }

  private montar(): void {
    const { mundo, tela } = this.jogo;
    const d = tela.densidade;
    this.montarBarras();
    this.barraHeroi = new Barra(this, d, 54, 0x4fbf67, false);
    this.flutuantes = new Flutuantes(this, d);
    this.borda = this.add.graphics().setDepth(30).setAlpha(0);
    this.desenharBorda();
    this.controle = this.add.graphics().setDepth(31);
    this.montarBarraChefe();
    this.contador = mundo.sala === LUGAR_DAS_ARMAS.sala ? criarTexto(this, 17 * d, '#ffe7a0').setOrigin(0.5).setDepth(-1) : null;
    this.bandeiras = Array.from({ length: MAXIMO_BANDEIRAS }, () => ({
      mastro: this.add.image(0, 0, 'bandeira').setOrigin(0.5, 1).setVisible(false).setDepth(-2),
      tempo: criarTexto(this, 13 * d).setOrigin(0.5).setVisible(false).setDepth(-1),
    }));

    this.ajuda = criarTexto(this, 17 * d)
      .setText(TEXTOS.ajudaInicial)
      .setAlign('center')
      .setOrigin(0.5)
      .setPosition(tela.largura / 2, tela.altura * 0.62)
      .setDepth(32)
      .setAlpha(this.jaAndou ? 0 : 1);

    const veu = this.add.rectangle(0, 0, tela.largura, tela.altura, 0x2a2633, 0.72).setOrigin(0);
    const traco = this.add
      .image(tela.largura / 2, tela.altura * 0.385, 'ui_pincelada')
      .setScale(Math.max(1, Math.round((tela.largura * 0.86) / 180)));
    const caiu = criarTexto(this, 84 * d, '#e8353c')
      .setText(TEXTOS.caiu)
      .setFontFamily('"Kaushan Script", cursive')
      .setPadding(20 * d)
      .setStroke('#17121f', 0)
      .setOrigin(0.5)
      .setPosition(tela.largura / 2, tela.altura * 0.38);
    this.dica = criarTexto(this, 16 * d)
      .setAlign('center')
      .setOrigin(0.5)
      .setPosition(tela.largura / 2, tela.altura * 0.52);
    this.queda = this.add.container(0, 0, [veu, traco, caiu, this.dica]).setDepth(40).setVisible(false);
  }

  /** Barra grande no topo, com nome e ícones de resistência. */
  private montarBarraChefe(): void {
    const { mundo, tela } = this.jogo;
    const indice = inimigosAqui(mundo).findIndex((i) => ehChefe(i));
    this.chefe = null;
    if (indice < 0) return;
    const d = tela.densidade;
    const largura = Math.min(tela.largura - 130 * d, 300 * d);
    const x = tela.largura / 2 + 22 * d;
    const y = tela.margemTopo + (mundo.arena?.tipo === 'cacada' ? 192 : 152) * d;
    const dados = INIMIGOS[inimigosAqui(mundo)[indice].especie];
    const fundo = this.add.rectangle(x, y, largura + 6 * d, 20 * d, 0x261a30);
    const cheio = this.add.rectangle(x - largura / 2, y, largura, 14 * d, 0xd9484d).setOrigin(0, 0.5);
    const numero = criarTexto(this, 13 * d).setOrigin(0.5).setPosition(x, y);
    const relacoes = relacoesDe(inimigosAqui(mundo)[indice].especie, regiaoAtual(mundo));
    // Nome e selos centralizados juntos sobre a barra.
    const nome = criarTexto(this, 16 * d).setText(dados.nome).setOrigin(0.5).setPosition(x - relacoes.length * 17 * d, y - 20 * d);
    const icones = relacoes.map(([tipo, relacao], i) =>
      seloDaRelacao(this, tipo, relacao, 32 * d).setPosition(nome.x + nome.width / 2 + (20 + i * 34) * d, y - 27 * d),
    );
    const grupo = this.add.container(0, 0, [nome, fundo, cheio, numero, ...icones]).setDepth(12).setVisible(false);
    this.chefe = { indice, grupo, cheio, numero };
  }

  private desenharBorda(): void {
    const { largura, altura, densidade } = this.jogo.tela;
    const faixas = 7;
    const grossura = 5 * densidade;
    for (let i = 0; i < faixas; i++) {
      this.borda.lineStyle(grossura, 0xd2232a, 0.55 * (1 - i / faixas));
      const m = (i + 0.5) * grossura;
      this.borda.strokeRect(m, m, largura - 2 * m, altura - 2 * m);
    }
  }

  private desenharControle(): void {
    const { tela, controle } = this.jogo;
    this.controle.clear();
    if (!controle.toque) return;
    const { centro, dedo } = controle.toque;
    const d = tela.densidade;
    const { x, y } = vetorDoControle(dedo.x - centro.x, dedo.y - centro.y, RAIO_CONTROLE, 0);
    this.controle.fillStyle(0x261a30, 0.28).fillCircle(centro.x * d, centro.y * d, RAIO_CONTROLE * d);
    this.controle.lineStyle(2 * d, 0xffffff, 0.55).strokeCircle(centro.x * d, centro.y * d, RAIO_CONTROLE * d);
    this.controle.fillStyle(0xffffff, 0.6).fillCircle((centro.x + x * RAIO_CONTROLE) * d, (centro.y + y * RAIO_CONTROLE) * d, 20 * d);
  }
}
