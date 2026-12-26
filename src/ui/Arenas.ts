/** Portas da Torre e da Caçada, e o placar embaixo do minimapa. */
import { andarDaTorre, CACADA, REGRAS, TORRE } from '../dados/arenas';
import { ARMAS } from '../dados/armas';
import { INIMIGOS } from '../dados/inimigos';
import type { TipoDano } from '../dados/tipos';
import { REGIOES } from '../dados/regioes';
import { diaDaCacada, premioDaCacada, regiaoDaCacada, torreVencida } from '../sistemas/arena';
import type { Evento, Mundo } from '../sistemas/estado';
import { abrirModal, botao, criar, formatarTempo, telas } from './dom';
import { ICONE_TIPO } from './icones';
import { imagem } from './imagens';

const pontuar = (n: number) => `${n} ${n === 1 ? 'ponto' : 'pontos'}`;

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

export function abrirCacada(mundo: Mundo, cacar: (dia: number) => void): void {
  const dia = diaDaCacada(mundo);
  const regra = REGRAS[dia];
  const { caixa, fechar } = abrirModal('Caçada Sombria');
  const painel = criar('div', 'premios');
  painel.append(criar('strong', '', `Hoje: ${regra.nome}`), criar('p', '', regra.texto));
  const { arma } = premioDaCacada(mundo, 0);
  linha(painel, `arma_${arma}`, `Uma cópia a cada ${CACADA.pontosPorCopia} pontos, até ${CACADA.maximoDeCopias}`);
  const recorde = mundo.recordes[dia];
  painel.append(criar('p', '', recorde ? `Seu recorde neste dia: ${pontuar(recorde)}` : 'Você ainda não caçou neste dia da semana.'));
  caixa.append(
    painel,
    criar('p', '', `Três minutos para derrubar o máximo que puder. Eles têm a força da região ${REGIOES[regiaoDaCacada(mundo)].nome} e apertam com o tempo.`),
    botao('Caçar', () => {
      fechar();
      cacar(dia);
    }),
  );
}

export function mostrarFimDaCacada(e: Extract<Evento, { tipo: 'cacadaFim' }>, denovo: () => void): void {
  const { caixa, fechar } = abrirModal('Fim da caçada');
  caixa.classList.add('vitoria');
  const painel = criar('div', 'premios');
  painel.append(criar('strong', 'pontos', pontuar(e.pontos)));
  if (e.recorde) painel.append(criar('p', '', 'Novo recorde!'));
  if (e.copias) linha(painel, `arma_${e.arma}`, `+${e.copias} ${e.copias === 1 ? 'cópia' : 'cópias'}: ${ARMAS[e.arma].nome}`);
  else painel.append(criar('p', '', `Faltaram ${pontuar(CACADA.pontosPorCopia - e.pontos)} para a primeira cópia.`));
  caixa.append(
    painel,
    botao('Caçar de novo', () => {
      fechar();
      denovo();
    }),
    botao('Continuar', fechar, 'fraco'),
  );
}

/** "2:31 · 12 pontos". O andar da Torre aparece no minimapa. */
export class Placar {
  private readonly caixa = criar('div', 'placar');

  constructor() {
    telas().append(this.caixa);
  }

  atualizar({ arena }: Mundo): void {
    const texto = arena?.tipo === 'cacada' ? `${formatarTempo(Math.max(0, arena.resta))} · ${pontuar(arena.pontos)}` : '';
    if (this.caixa.textContent !== texto) this.caixa.textContent = texto;
    this.caixa.classList.toggle('acabando', arena?.tipo === 'cacada' && arena.resta < 15);
  }
}
