/** Modo automático: Ren caça sozinho na sala em que está. Chefes e lobos de missão ficam para o jogador. */
import { MULT_TIPO, DISTANCIA_SEGURA_RETORNO } from '../dados/balanceamento';
import { ARMAS } from '../dados/armas';
import { ehLobo, INIMIGOS } from '../dados/inimigos';
import { golpeDaArma, recargaDaArma } from './armas';
import { danoRecebido, relacaoCom } from './combate';
import { distancia, limitar, type Ponto } from './espaco';
import { emLuta, inimigosAqui, regiaoAtual, salaAtual, type Inimigo, type Mundo } from './estado';
import { defesaDoHeroi, vidaMaxima } from './livro';

const PARADO: Ponto = { x: 0, y: 0 };
/** Perto assim, toda espada alcança. */
const PERTO = 30;
/** Fora de luta, descansa até ter esta parte da vida. */
const DESCANSADO = 0.7;
/** Só puxa briga que custe menos que esta parte da vida cheia. */
const RISCO = 0.6;
/** Espera a esta distância de onde o próximo vai voltar: mais perto, ele não volta. */
const ESPERA = { minima: DISTANCIA_SEGURA_RETORNO + 12, maxima: DISTANCIA_SEGURA_RETORNO + 45 };
/** Não encosta nas portas. */
const MARGEM = 50;

const ehMissao = ({ especie }: Inimigo): boolean => INIMIGOS[especie].classe === 'chefe' || ehLobo(especie);

/** Dá para vencer sem cair, pelas contas de vida e de dano dos dois. */
export function daConta(mundo: Mundo, inimigo: Inimigo): boolean {
  const { heroi } = mundo;
  const dados = INIMIGOS[inimigo.especie];
  if (dados.classe === 'planta') return true;
  const regiao = regiaoAtual(mundo);
  const porSegundo = heroi.espacos.reduce(
    (soma, { arma }) => soma + (arma ? (golpeDaArma(heroi, arma) * MULT_TIPO[relacaoCom(inimigo.especie, ARMAS[arma].tipo, regiao)]) / recargaDaArma(heroi, arma) : 0),
    0,
  ) * (1 - (dados.desvio ?? 0));
  const segundos = inimigo.vidaMaxima / porSegundo;
  const golpes = 1 + segundos / (dados.preparo + dados.duracaoGolpe + dados.descanso);
  return golpes * danoRecebido(inimigo.ataque, defesaDoHeroi(heroi, regiao.inimigosUsam)) < vidaMaxima(heroi) * RISCO;
}

/** Para onde andar agora, com tamanho de 0 a 1. */
export function rumoSozinho(mundo: Mundo): Ponto {
  const { heroi } = mundo;
  const aqui = inimigosAqui(mundo);
  if (heroi.caido > 0 || aqui.some((i) => INIMIGOS[i.especie].classe === 'chefe' && i.estado !== 'morto')) return PARADO;

  const vivos = aqui.filter((i) => i.estado !== 'morto');
  const brigando = maisPerto(heroi, vivos.filter(emLuta));
  if (brigando) return chegar(heroi, brigando, PERTO);
  if (heroi.vida < vidaMaxima(heroi) * DESCANSADO) return PARADO;

  const fortes = vivos.filter((i) => ehMissao(i) || !daConta(mundo, i));
  const seguro = (p: Ponto) => fortes.every((f) => distancia(p, f) > INIMIGOS[f.especie].visao + 10);
  const alvo = maisPerto(heroi, vivos.filter((i) => !fortes.includes(i) && seguro(i)));
  if (alvo) return chegar(heroi, alvo, PERTO);

  const volta = aqui
    .filter((i) => i.estado === 'morto' && Number.isFinite(i.voltaEm) && !ehMissao(i) && seguro(i.casa))
    .sort((a, b) => a.voltaEm - b.voltaEm)[0];
  return volta ? esperar(mundo, volta.casa) : PARADO;
}

function maisPerto(de: Ponto, lista: Inimigo[]): Inimigo | undefined {
  return [...lista].sort((a, b) => distancia(de, a) - distancia(de, b))[0];
}

function chegar(de: Ponto, para: Ponto, ate: number): Ponto {
  return distancia(de, para) <= ate ? PARADO : reto(de, para);
}

function reto(de: Ponto, para: Ponto): Ponto {
  const d = Math.hypot(para.x - de.x, para.y - de.y);
  return d < 2 ? PARADO : { x: (para.x - de.x) / d, y: (para.y - de.y) / d };
}

/** Fica por perto, do lado em que já está, ou do outro se faltar chão. */
function esperar(mundo: Mundo, casa: Ponto): Ponto {
  const { heroi } = mundo;
  const d = distancia(heroi, casa);
  if (d >= ESPERA.minima && d <= ESPERA.maxima) return PARADO;
  const { largura, chaoTopo, chaoBase } = salaAtual(mundo);
  const longe = (ESPERA.minima + ESPERA.maxima) / 2;
  const cabe = (x: number) => x >= MARGEM && x <= largura - MARGEM;
  const lado = heroi.x < casa.x ? -1 : 1;
  const x = cabe(casa.x + lado * longe) ? casa.x + lado * longe : casa.x - lado * longe;
  return reto(heroi, { x: limitar(x, MARGEM, largura - MARGEM), y: limitar(casa.y, chaoTopo + 20, chaoBase - 20) });
}
