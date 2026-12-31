/**
 * Um passo do jogo: recebe o estado e o tempo que passou, muda o estado
 * e devolve o que aconteceu. A tela só mostra o resultado.
 */
import { DESCANSO, HEROI, INTERVALO_REGENERACAO } from '../dados/balanceamento';
import { santuarioDe } from '../dados/regioes';
import { atualizarArena } from './arena';
import { atacarComHeroi, encarado } from './armas';
import type { Ponto } from './espaco';
import { prenderNoChao, salaAtual, emLuta, inimigosAqui, type Evento, type Mundo, type Sorte, semLuta } from './estado';
import { atualizarInimigos } from './inimigos';
import { bonus, vidaMaxima } from './livro';
import { entrarNaSala, verBau, verPassagens } from './mapa';
import { verLampioes, verPessoas } from './missoes';
import { rumoSozinho } from './piloto';

/** `dedo` é a direção pedida, com tamanho de 0 a 1. Nulo: ninguém está no controle, e Ren caça sozinho sem trocar de sala nem puxar conversa. */
export function atualizar(mundo: Mundo, dedo: Ponto | null, dt: number, sorte: Sorte): Evento[] {
  const direcao = dedo ?? rumoSozinho(mundo);
  const eventos: Evento[] = [];
  const { heroi } = mundo;
  mundo.agora += dt;
  mundo.jogado += dt;

  if (heroi.caido > 0) {
    heroi.caido -= dt;
    if (heroi.caido <= 0) {
      renascer(mundo, sorte, eventos);
      eventos.push({ tipo: 'heroiRenasceu' });
    }
  } else {
    moverHeroi(mundo, direcao, dt);
    regenerar(mundo, dt);
    atacarComHeroi(mundo, dt, sorte, eventos);
    verBau(mundo, eventos);
    if (dedo) {
      verPassagens(mundo, direcao, sorte, eventos);
      verPessoas(mundo, sorte, eventos);
    }
    verLampioes(mundo, eventos);
  }
  atualizarInimigos(mundo, dt * (mundo.arena?.noite?.pressa ?? 1), sorte, eventos);
  atualizarArena(mundo, dt, sorte, eventos);
  return eventos;
}

/** Também serve para destravar o personagem. */
export function renascer(mundo: Mundo, sorte: Sorte, eventos: Evento[]): void {
  const { heroi } = mundo;
  const santuario = santuarioDe(mundo.sala);
  heroi.x = santuario.x;
  heroi.y = santuario.y;
  heroi.lado = 1;
  heroi.vida = vidaMaxima(heroi);
  heroi.caido = 0;
  for (const espaco of heroi.espacos) espaco.recarga = espaco.fila = 0;
  mundo.luta = semLuta();
  heroi.golpesDados = 0;
  heroi.golpesResistidos = 0;
  entrarNaSala(mundo, santuario.sala, sorte, eventos);
}

/** Parte do movimento que precisa ser para o lado para Ren se virar: uns 20 graus. */
const VIRADA = 0.35;

function moverHeroi(mundo: Mundo, direcao: Ponto, dt: number): void {
  const { heroi } = mundo;
  const alvo = encarado(mundo, dt);
  heroi.andando = direcao.x !== 0 || direcao.y !== 0;
  if (!heroi.andando) return;
  const tempo = (1 + bonus(heroi, 'andar')) * dt;
  heroi.x += direcao.x * HEROI.velocidade * tempo;
  heroi.y += direcao.y * HEROI.velocidadeVertical * tempo;
  prenderNoChao(heroi, salaAtual(mundo));
  if (alvo) {
    if (Math.abs(alvo.x - heroi.x) > 2) heroi.lado = alvo.x > heroi.x ? 1 : -1;
    // Subindo ou descendo, o dedo nunca vai bem reto: só vira quem anda mesmo para o lado.
  } else if (Math.abs(direcao.x) > VIRADA * Math.hypot(direcao.x, direcao.y)) heroi.lado = direcao.x > 0 ? 1 : -1;
}

function regenerar(mundo: Mundo, dt: number): void {
  const { heroi } = mundo;
  if (!inimigosAqui(mundo).some(emLuta)) heroi.vida = Math.min(vidaMaxima(heroi), heroi.vida + vidaMaxima(heroi) * DESCANSO * dt);
  heroi.tempoRegeneracao += dt;
  while (heroi.tempoRegeneracao >= INTERVALO_REGENERACAO) {
    heroi.tempoRegeneracao -= INTERVALO_REGENERACAO;
    heroi.vida = Math.min(vidaMaxima(heroi), heroi.vida + heroi.atributos.regeneracao * (1 + bonus(heroi, 'regeneracao')));
  }
}
