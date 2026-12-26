/**
 * Regras do jogo sem nada de desenho: recebe o estado e o tempo que passou,
 * muda o estado e devolve o que aconteceu. A tela só mostra o resultado.
 */
import { ARMAS, type IdArma } from '../dados/armas';
import {
  ATRIBUTOS_INICIAIS,
  CHANCE_CRITICO,
  DISTANCIA_SEGURA_RETORNO,
  HEROI,
  INTERVALO_REGENERACAO,
  RETORNO,
} from '../dados/balanceamento';
import { INIMIGOS, type IdInimigo } from '../dados/inimigos';
import type { DadosRegiao, DadosSala } from '../dados/regioes';
import type { Atributos, Premio, Relacao, TipoDano } from '../dados/tipos';
import { absorver, sortearPremio } from './absorcao';
import { ataqueDaArma, danoCausado, danoRecebido, defesaTotal, golpe } from './combate';
import { angulo, dentroDoArco, distancia, limitar, type Ponto } from './espaco';

export type EstadoInimigo =
  | 'parado'
  | 'perseguir'
  | 'preparar'
  | 'golpear'
  | 'descansar'
  | 'voltar'
  | 'morto';

export interface Inimigo {
  id: number;
  especie: IdInimigo;
  x: number;
  y: number;
  casa: Ponto;
  /** 1 olha para a direita, -1 para a esquerda. */
  lado: 1 | -1;
  vida: number;
  vidaMaxima: number;
  ataque: number;
  premio: Premio;
  relacoes: Partial<Record<TipoDano, Relacao>>;
  estado: EstadoInimigo;
  /** Segundos que faltam para o estado atual acabar. */
  tempo: number;
}

export interface Heroi {
  x: number;
  y: number;
  lado: 1 | -1;
  andando: boolean;
  vida: number;
  atributos: Atributos;
  arma: { id: IdArma; copias: number; recarga: number };
  tempoRegeneracao: number;
  /** Segundos que faltam para renascer; 0 quando está de pé. */
  caido: number;
  /** Golpes levados nesta vida, para escolher a dica. */
  golpesParado: number;
  golpesAndando: number;
}

export interface Mundo {
  regiao: DadosRegiao;
  sala: DadosSala;
  heroi: Heroi;
  inimigos: Inimigo[];
}

export type Dica = 'parado' | 'fraco';

export type Evento =
  | { tipo: 'ataque'; x: number; y: number; angulo: number }
  | { tipo: 'golpe'; inimigo: number; x: number; y: number; dano: number; critico: boolean; relacao: Relacao; tipoDano: TipoDano }
  | { tipo: 'morte'; inimigo: number; x: number; y: number; premio: Premio }
  | { tipo: 'heroiFerido'; dano: number }
  | { tipo: 'heroiCaiu'; dica: Dica }
  | { tipo: 'heroiRenasceu' };

export type Sorte = () => number;

export function criarMundo(regiao: DadosRegiao, sala: DadosSala, sorte: Sorte): Mundo {
  return {
    regiao,
    sala,
    heroi: {
      ...sala.santuario,
      lado: 1,
      andando: false,
      vida: ATRIBUTOS_INICIAIS.vida,
      atributos: structuredClone(ATRIBUTOS_INICIAIS),
      arma: { id: 'laminaCurvaComum', copias: 1, recarga: 0 },
      tempoRegeneracao: 0,
      caido: 0,
      golpesParado: 0,
      golpesAndando: 0,
    },
    inimigos: sala.inimigos.map((lugar, id) => criarInimigo(id, lugar.especie, lugar, regiao, sorte)),
  };
}

function criarInimigo(
  id: number,
  especie: IdInimigo,
  casa: Ponto,
  regiao: DadosRegiao,
  sorte: Sorte,
): Inimigo {
  const dados = INIMIGOS[especie];
  const vida = regiao.vida * dados.fatorVida;
  return {
    id,
    especie,
    x: casa.x,
    y: casa.y,
    casa: { x: casa.x, y: casa.y },
    lado: -1,
    vida,
    vidaMaxima: vida,
    ataque: regiao.ataque * dados.fatorAtaque,
    premio: sortearPremio(regiao, dados.fatorAbsorcao, sorte()),
    relacoes: {},
    estado: 'parado',
    tempo: 0,
  };
}

/** `direcao` tem tamanho de 0 a 1. */
export function atualizar(mundo: Mundo, direcao: Ponto, dt: number, sorte: Sorte): Evento[] {
  const eventos: Evento[] = [];
  const { heroi } = mundo;

  if (heroi.caido > 0) {
    heroi.caido -= dt;
    if (heroi.caido <= 0) renascer(mundo, eventos);
  } else {
    moverHeroi(mundo, direcao, dt);
    regenerar(heroi, dt);
    atacarComHeroi(mundo, dt, sorte, eventos);
  }

  for (const inimigo of mundo.inimigos) atualizarInimigo(mundo, inimigo, dt, sorte, eventos);
  separarInimigos(mundo);
  return eventos;
}

function renascer(mundo: Mundo, eventos: Evento[]): void {
  const { heroi, sala } = mundo;
  heroi.x = sala.santuario.x;
  heroi.y = sala.santuario.y;
  heroi.lado = 1;
  heroi.vida = heroi.atributos.vida;
  heroi.caido = 0;
  heroi.arma.recarga = 0;
  heroi.golpesParado = 0;
  heroi.golpesAndando = 0;
  eventos.push({ tipo: 'heroiRenasceu' });
}

function moverHeroi({ heroi, sala }: Mundo, direcao: Ponto, dt: number): void {
  heroi.andando = direcao.x !== 0 || direcao.y !== 0;
  if (!heroi.andando) return;
  heroi.x += direcao.x * HEROI.velocidade * dt;
  heroi.y += direcao.y * HEROI.velocidade * dt;
  prenderNoChao(heroi, sala);
  if (Math.abs(direcao.x) > 0.1) heroi.lado = direcao.x > 0 ? 1 : -1;
}

function prenderNoChao(quem: Ponto, sala: DadosSala): void {
  quem.x = limitar(quem.x, 14, sala.largura - 14);
  quem.y = limitar(quem.y, sala.chaoTopo, sala.chaoBase);
}

function regenerar(heroi: Heroi, dt: number): void {
  heroi.tempoRegeneracao += dt;
  while (heroi.tempoRegeneracao >= INTERVALO_REGENERACAO) {
    heroi.tempoRegeneracao -= INTERVALO_REGENERACAO;
    heroi.vida = Math.min(heroi.atributos.vida, heroi.vida + heroi.atributos.regeneracao);
  }
}

function atacarComHeroi(mundo: Mundo, dt: number, sorte: Sorte, eventos: Evento[]): void {
  const { heroi } = mundo;
  const arma = ARMAS[heroi.arma.id];
  heroi.arma.recarga = Math.max(0, heroi.arma.recarga - dt);
  if (heroi.arma.recarga > 0) return;

  let alvo: Inimigo | undefined;
  let menor: number = arma.alcance;
  for (const inimigo of mundo.inimigos) {
    if (inimigo.estado === 'morto') continue;
    const d = distancia(heroi, inimigo);
    if (d <= menor) {
      menor = d;
      alvo = inimigo;
    }
  }
  if (!alvo) return;

  heroi.arma.recarga = arma.recarga;
  if (alvo.x !== heroi.x) heroi.lado = alvo.x > heroi.x ? 1 : -1;
  const mira = angulo(heroi, alvo);
  eventos.push({ tipo: 'ataque', x: heroi.x, y: heroi.y, angulo: mira });

  for (const inimigo of mundo.inimigos) {
    if (inimigo.estado === 'morto') continue;
    if (!dentroDoArco(heroi, mira, inimigo, arma.alcance, arma.meioArco)) continue;
    ferirInimigo(mundo, inimigo, sorte, eventos);
  }
}

function ferirInimigo(mundo: Mundo, inimigo: Inimigo, sorte: Sorte, eventos: Evento[]): void {
  const { heroi, sala } = mundo;
  const arma = ARMAS[heroi.arma.id];
  const relacao = inimigo.relacoes[arma.tipo] ?? 'normal';
  const critico = sorte() < CHANCE_CRITICO;
  const forca = golpe(heroi.atributos.dano[arma.tipo], ataqueDaArma(heroi.arma.copias, arma.danoPorCopia));
  const dano = danoCausado(forca, relacao, critico);

  inimigo.vida = Math.max(0, inimigo.vida - dano);
  eventos.push({
    tipo: 'golpe',
    inimigo: inimigo.id,
    x: inimigo.x,
    y: inimigo.y,
    dano,
    critico,
    relacao,
    tipoDano: arma.tipo,
  });

  if (inimigo.vida > 0) {
    const recuo = INIMIGOS[inimigo.especie].recuo;
    if (recuo > 0) {
      inimigo.x += inimigo.x >= heroi.x ? recuo : -recuo;
      prenderNoChao(inimigo, sala);
    }
    return;
  }

  inimigo.estado = 'morto';
  inimigo.tempo = RETORNO.comum;
  eventos.push({ tipo: 'morte', inimigo: inimigo.id, x: inimigo.x, y: inimigo.y, premio: inimigo.premio });
  heroi.atributos = absorver(heroi.atributos, inimigo.premio);
  // Vida nova já vem cheia: o ganho aparece na barra na mesma hora.
  if (inimigo.premio.atributo === 'vida') heroi.vida += inimigo.premio.valor;
}

function atualizarInimigo(
  mundo: Mundo,
  inimigo: Inimigo,
  dt: number,
  sorte: Sorte,
  eventos: Evento[],
): void {
  const { heroi, regiao } = mundo;
  const dados = INIMIGOS[inimigo.especie];
  inimigo.tempo = Math.max(0, inimigo.tempo - dt);

  if (inimigo.estado === 'morto') {
    if (inimigo.tempo === 0 && distancia(heroi, inimigo.casa) > DISTANCIA_SEGURA_RETORNO) {
      Object.assign(inimigo, criarInimigo(inimigo.id, inimigo.especie, inimigo.casa, regiao, sorte));
    }
    return;
  }
  if (dados.comportamento === 'planta') return;

  const d = distancia(inimigo, heroi);
  const heroiNaArea = heroi.caido === 0 && distancia(inimigo.casa, heroi) <= dados.coleira;

  switch (inimigo.estado) {
    case 'parado':
      if (heroiNaArea && d <= dados.visao) inimigo.estado = 'perseguir';
      break;

    case 'perseguir':
      if (!heroiNaArea) {
        inimigo.estado = 'voltar';
      } else if (d <= dados.distanciaAtaque) {
        olharPara(inimigo, heroi);
        inimigo.estado = 'preparar';
        inimigo.tempo = dados.preparo;
      } else {
        andarAte(inimigo, heroi, dados.velocidade * dt);
      }
      break;

    case 'preparar':
      if (inimigo.tempo === 0) {
        inimigo.estado = 'golpear';
        inimigo.tempo = dados.duracaoGolpe;
        if (d <= dados.alcanceGolpe && heroi.caido === 0) ferirHeroi(mundo, inimigo, eventos);
      }
      break;

    case 'golpear':
      if (inimigo.tempo === 0) {
        inimigo.estado = 'descansar';
        inimigo.tempo = dados.descanso;
      }
      break;

    case 'descansar':
      if (inimigo.tempo === 0) inimigo.estado = 'perseguir';
      break;

    case 'voltar':
      if (heroiNaArea && d <= dados.visao) {
        inimigo.estado = 'perseguir';
      } else if (andarAte(inimigo, inimigo.casa, dados.velocidade * dt)) {
        inimigo.vida = inimigo.vidaMaxima;
        inimigo.estado = 'parado';
      }
      break;
  }
}

function ferirHeroi(mundo: Mundo, inimigo: Inimigo, eventos: Evento[]): void {
  const { heroi, regiao } = mundo;
  const defesa = defesaTotal(heroi.atributos.defesa[regiao.inimigosUsam], []);
  const dano = danoRecebido(inimigo.ataque, defesa);
  heroi.vida = Math.max(0, heroi.vida - dano);
  if (heroi.andando) heroi.golpesAndando++;
  else heroi.golpesParado++;
  eventos.push({ tipo: 'heroiFerido', dano });

  if (heroi.vida === 0) {
    heroi.caido = HEROI.tempoCaido;
    heroi.andando = false;
    eventos.push({
      tipo: 'heroiCaiu',
      dica: heroi.golpesParado >= heroi.golpesAndando ? 'parado' : 'fraco',
    });
  }
}

function olharPara(inimigo: Inimigo, alvo: Ponto): void {
  if (alvo.x !== inimigo.x) inimigo.lado = alvo.x > inimigo.x ? 1 : -1;
}

/** Devolve verdadeiro quando chega. */
function andarAte(inimigo: Inimigo, destino: Ponto, passo: number): boolean {
  const dx = destino.x - inimigo.x;
  const dy = destino.y - inimigo.y;
  const falta = Math.hypot(dx, dy);
  if (falta <= passo) {
    inimigo.x = destino.x;
    inimigo.y = destino.y;
    return true;
  }
  olharPara(inimigo, destino);
  inimigo.x += (dx / falta) * passo;
  inimigo.y += (dy / falta) * passo;
  return false;
}

/** Evita que vários perseguidores fiquem empilhados no mesmo ponto. */
function separarInimigos({ inimigos, sala }: Mundo): void {
  const ESPACO = 18;
  const ativos = inimigos.filter((i) => i.estado === 'perseguir');
  for (let a = 0; a < ativos.length; a++) {
    for (let b = a + 1; b < ativos.length; b++) {
      const um = ativos[a];
      const outro = ativos[b];
      const dx = outro.x - um.x;
      const dy = outro.y - um.y;
      const d = Math.hypot(dx, dy);
      if (d >= ESPACO) continue;
      const empurrao = (ESPACO - d) / 4;
      const nx = d > 0 ? dx / d : 0;
      const ny = d > 0 ? dy / d : 1;
      um.x -= nx * empurrao;
      um.y -= ny * empurrao;
      outro.x += nx * empurrao;
      outro.y += ny * empurrao;
      prenderNoChao(um, sala);
      prenderNoChao(outro, sala);
    }
  }
}
