/**
 * Robô que joga a Região 1 com as mesmas regras do jogo, sem tela.
 * Serve para acertar os números: `npm run simular`.
 */
import { CHEFE, INIMIGOS } from '../src/dados/inimigos';
import type { IdSala } from '../src/dados/regioes';
import { golpeDaArma } from '../src/sistemas/armas';
import { distancia, distanciaDoTrecho, type Ponto } from '../src/sistemas/espaco';
import { criarMundo, inimigosAqui, salaAtual, type Inimigo, type Mundo } from '../src/sistemas/estado';
import { atualizar } from '../src/sistemas/mundo';

export interface Jogador {
  /** Chance de sair a tempo de um golpe avisado. */
  desvio: number;
  /** Quantas vezes atravessa a região antes de tentar o chefe. */
  voltas: number;
}

export interface Resultado {
  minutos: number;
  quedas: number;
  tentativas: number;
  minutosPrimeiraTentativa: number;
  copias: number;
  golpe: number;
  vida: number;
  defesa: number;
  venceu: boolean;
}

const PASSO = 1 / 30;
const PARADO: Ponto = { x: 0, y: 0 };

export function sorteFixa(semente: number): () => number {
  let s = semente;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function ir(de: Ponto, para: Ponto): Ponto {
  const d = Math.hypot(para.x - de.x, para.y - de.y);
  return d < 1 ? PARADO : { x: (para.x - de.x) / d, y: (para.y - de.y) / d };
}

function fugir(mundo: Mundo, inimigo: Inimigo): Ponto {
  const { heroi } = mundo;
  const g = inimigo.golpeChefe;
  if (g?.jeito === 'investida') {
    if (distanciaDoTrecho(heroi, g.de, g.ate) > CHEFE.investidaLargura + 6) return PARADO;
    const v = ir(g.de, g.ate);
    const sala = salaAtual(mundo);
    const lado = heroi.y + v.x * 40 > sala.chaoBase || heroi.y + v.x * 40 < sala.chaoTopo ? -1 : 1;
    return { x: -v.y * lado, y: v.x * lado };
  }
  if (distancia(heroi, inimigo) > INIMIGOS[inimigo.especie].alcanceGolpe + 6) return PARADO;
  return ir(inimigo, heroi);
}

export function jogarRegiao1(jogador: Jogador, semente: number, limiteMinutos = 60): Resultado {
  const sorte = sorteFixa(semente);
  const mundo = criarMundo(0, sorte);
  let quedas = 0;
  let tentativas = 0;
  let primeira = 0;
  let voltas = 0;
  let venceu = false;
  let indoAoChefe = false;
  let sentido: 1 | -1 = 1;
  const desvia = new Map<Inimigo, boolean>();

  while (mundo.jogado < limiteMinutos * 60 && !venceu) {
    const { heroi } = mundo;
    const aqui = inimigosAqui(mundo);
    for (const i of aqui) {
      if (i.estado !== 'preparar') desvia.delete(i);
      else if (!desvia.has(i)) desvia.set(i, sorte() < jogador.desvio);
    }
    const perigo = aqui.find((i) => desvia.get(i));
    const alvo = aqui
      .filter((i) => i.estado !== 'morto')
      .sort((a, b) => distancia(heroi, a) - distancia(heroi, b))[0];

    let direcao: Ponto;
    if (perigo) {
      direcao = fugir(mundo, perigo);
    } else if (alvo) {
      direcao = distancia(heroi, alvo) > 30 ? ir(heroi, alvo) : PARADO;
    } else {
      const sala: IdSala = mundo.sala;
      // Uma volta é atravessar da 1-1 à 1-3, em qualquer sentido.
      if (sala === '1-1' && sentido === -1) {
        voltas++;
        sentido = 1;
      }
      if (sala === '1-3' && sentido === 1 && !indoAoChefe) {
        voltas++;
        if (voltas >= jogador.voltas) indoAoChefe = true;
        else sentido = -1;
      }
      const { passagens } = salaAtual(mundo);
      direcao = ir(heroi, sentido === 1 ? passagens[passagens.length - 1] : passagens[0]);
    }

    for (const e of atualizar(mundo, direcao, PASSO, sorte)) {
      if (e.tipo === 'heroiCaiu') {
        quedas++;
        // Caiu no chefe: junta mais força antes de tentar de novo.
        if (e.dica === 'chefe') voltas = jogador.voltas - 3;
        indoAoChefe = false;
        sentido = 1;
      }
      if (e.tipo === 'mudouSala' && e.sala === '1-4') {
        tentativas++;
        primeira ||= mundo.jogado / 60;
      }
      if (e.tipo === 'chefeVencido') venceu = true;
    }
  }
  const { heroi } = mundo;
  return {
    minutos: mundo.jogado / 60,
    quedas,
    tentativas,
    minutosPrimeiraTentativa: primeira,
    copias: heroi.armas.laminaCurvaComum ?? 0,
    golpe: golpeDaArma(heroi, 'laminaCurvaComum'),
    vida: heroi.atributos.vida,
    defesa: heroi.atributos.defesa.corte,
    venceu,
  };
}
