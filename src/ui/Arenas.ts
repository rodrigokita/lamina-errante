/** Portas da Torre e da Caçada, e o placar embaixo do minimapa. */
import { andarDaTorre, ARMA_DA_CACADA, CACADA, METAS, NOITES, TORRE } from '../dados/arenas';
import { ARMAS } from '../dados/armas';
import { INIMIGOS, type IdInimigo } from '../dados/inimigos';
import type { TipoDano } from '../dados/tipos';
import { armaDaCacada, diaDaCacada, miticaLiberada, noiteAberta, regiaoDaCacada, torreVencida } from '../sistemas/arena';
import type { Evento, Mundo } from '../sistemas/estado';
import { abrirModal, botao, criar, formatarTempo, telas } from './dom';
import { ICONE_TIPO } from './icones';
import { imagem } from './imagens';

const contarEtapas = (n: number) => `${n} ${n === 1 ? 'etapa' : 'etapas'}`;

export function linha(painel: HTMLElement, icone: string, texto: string): void {
  const l = criar('div');
  l.append(imagem(icone, 1.6, 64), texto);
  painel.append(l);
}

export function abrirTorre(mundo: Mundo, subir: () => void): void {
  if (torreVencida(mundo)) return;
  const andar = mundo.torre.andar + 1;
  const { regiao, lugares } = andarDaTorre(andar);
  const { caixa, fechar } = abrirModal('Torre');
  const painel = criar('div', 'premios');
  painel.append(criar('strong', '', `Andar ${andar} de ${TORRE.andares}`));
  const tipos: [string, TipoDano][] = [['Inimigos usam', regiao.inimigosUsam], ['Fraqueza', regiao.fraqueza!]];
  for (const [texto, tipo] of tipos) linha(painel, ICONE_TIPO[tipo], texto);
  const [{ arma, especie }] = lugares;
  if (arma) linha(painel, `arma_${arma}`, `${INIMIGOS[especie].nome} guarda: ${ARMAS[arma].nome}`);
  caixa.append(
    painel,
    criar('p', '', 'Uma luta por andar, sem espera. Se cair, você volta para cá e continua do mesmo andar.'),
    botao('Subir', () => {
      fechar();
      subir();
    }),
  );
}

interface AcoesDaCacada {
  cacar: (dia: number) => void;
  /** Desenha o retrato de cada chefe antes de a janela pedir a imagem. */
  retratar: (especies: IdInimigo[]) => void;
}

/** Os sete chefes em cima; embaixo, o escolhido, as metas dele e o prêmio. */
export function abrirCacada(mundo: Mundo, { cacar, retratar }: AcoesDaCacada, escolhido = diaDaCacada(mundo)): void {
  retratar(NOITES.map((n) => n.chefe));
  const hoje = diaDaCacada(mundo);
  const { caixa, fechar } = abrirModal('Caçada Sombria');
  const fila = criar('div', 'noites');
  const ficha = criar('div', 'premios rolavel');
  const entrar = botao('Caçar', () => {
    fechar();
    cacar(escolhido);
  });
  const retratos = NOITES.map((noite, dia) => {
    const b = botao('', () => mostrar(dia), 'noite');
    b.append(imagem(`retrato_${noite.chefe}`, 1, 38), criar('span', '', noite.dia.slice(0, 3)));
    b.setAttribute('aria-label', noite.dia);
    b.classList.toggle('fechada', !noiteAberta(mundo, dia));
    b.classList.toggle('hoje', dia === hoje);
    fila.append(b);
    return b;
  });
  function mostrar(dia: number): void {
    escolhido = dia;
    retratos.forEach((b, i) => b.setAttribute('aria-pressed', String(i === dia)));
    const noite = NOITES[dia];
    const aberta = noiteAberta(mundo, dia);
    entrar.disabled = !aberta;
    if (!aberta) {
      ficha.replaceChildren(
        criar('strong', '', 'Ainda não apareceu'),
        criar('p', '', `Este chefe vem no dia: ${noite.dia.toLowerCase()}. Depois de vencer uma vez, você caça quando quiser.`),
      );
      return;
    }
    const recorde = mundo.recordes[dia];
    ficha.replaceChildren(
      criar('strong', '', INIMIGOS[noite.chefe].nome + (dia === hoje ? ' (hoje)' : '')),
      criar('p', '', noite.sobre),
      criar('p', 'regra', noite.regra),
      criar('p', '', recorde ? `Seu recorde: ${contarEtapas(recorde)}` : 'Você ainda não venceu este chefe.'),
      criar('strong', '', 'Metas'),
      ...METAS.map((meta, i) => linhaDaMeta(mundo, dia, meta, mundo.metas[dia] > i)),
      criar('strong', '', 'Em toda caçada'),
    );
    linha(ficha, `arma_${armaDaCacada(mundo, dia)}`, `1 cópia a cada ${CACADA.etapasPorCopia} etapas, até ${CACADA.maximoDeCopias}`);
    ficha.append(criar('p', '', 'Três minutos. Cada etapa: um bando e depois o chefe, sempre mais fortes. Se cair, o que venceu continua valendo.'));
    ficha.scrollTop = 0;
  }
  mostrar(escolhido);
  caixa.append(
    fila,
    ficha,
    entrar,
  );
}

function linhaDaMeta(mundo: Mundo, dia: number, meta: (typeof METAS)[number], paga: boolean): HTMLElement {
  const l = criar('div', paga ? 'meta paga' : 'meta');
  const arma = 'mitica' in meta ? NOITES[dia].mitica : ARMA_DA_CACADA[regiaoDaCacada(mundo)]!;
  const premio = 'tinta' in meta ? `+${meta.tinta} de Tinta` : `${ARMAS[arma].nome}${'copias' in meta ? ` x${meta.copias}` : ' (mítica)'}`;
  const trancada = 'mitica' in meta && !paga && !miticaLiberada(mundo);
  l.append(
    criar('b', '', paga ? '✓' : String(meta.etapa)),
    imagem('tinta' in meta ? 'icone_tinta' : `arma_${arma}`, 1.4, 54),
    criar('span', '', trancada ? `${premio}. Só paga depois dos seis chefes do mapa` : premio),
  );
  return l;
}

export function mostrarFimDaCacada(e: Extract<Evento, { tipo: 'cacadaFim' }>, denovo: () => void): void {
  const { caixa, fechar } = abrirModal(e.caiu ? 'Você caiu na caçada' : 'Fim da caçada');
  caixa.classList.add('vitoria');
  const painel = criar('div', 'premios');
  painel.append(criar('strong', 'pontos', e.etapas === 1 ? '1 etapa vencida' : `${e.etapas} etapas vencidas`));
  if (e.recorde) painel.append(criar('p', '', 'Novo recorde contra este chefe!'));
  if (e.copias) linha(painel, `arma_${e.arma}`, `+${e.copias} ${e.copias === 1 ? 'cópia' : 'cópias'}: ${ARMAS[e.arma].nome}`);
  else painel.append(criar('p', '', `Vença ${CACADA.etapasPorCopia} etapas para ganhar a primeira cópia.`));
  for (const premio of e.metas) {
    if ('tinta' in premio) linha(painel, 'icone_tinta', `Meta: +${premio.tinta} de Tinta`);
    else linha(painel, `arma_${premio.arma}`, `Meta: ${ARMAS[premio.arma].nome} x${premio.copias}`);
  }
  caixa.append(
    painel,
    botao('Caçar de novo', () => {
      fechar();
      denovo();
    }),
    botao('Continuar', fechar, 'fraco'),
  );
}

/** "2:31 · Etapa 3" e, embaixo, "faltam 4". O andar da Torre aparece no minimapa. */
export class Placar {
  private readonly caixa = criar('div', 'placar');

  constructor() {
    telas().append(this.caixa);
  }

  atualizar({ arena, inimigos }: Mundo): void {
    const daCacada = arena?.tipo === 'cacada';
    let texto = '';
    if (daCacada) {
      const vivos = inimigos.cacada.slice(1).filter((i) => i.estado !== 'morto').length;
      const falta = arena.chefe ? 'chefe!' : vivos > 0 ? `${vivos === 1 ? 'falta' : 'faltam'} ${vivos}` : '...';
      texto = `${formatarTempo(Math.max(0, arena.resta))} · Etapa ${arena.etapas + 1}\n${falta}`;
    }
    if (this.caixa.textContent !== texto) this.caixa.textContent = texto;
    this.caixa.classList.toggle('acabando', daCacada && arena.resta < 15);
  }
}
