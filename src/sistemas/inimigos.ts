import { DISTANCIA_SEGURA_RETORNO, HEROI } from '../dados/balanceamento';
import { CHEFE, INIMIGOS } from '../dados/inimigos';
import { ORDEM_SALAS } from '../dados/regioes';
import { danoRecebido, defesaTotal } from './combate';
import { distancia, distanciaDoTrecho, type Ponto } from './espaco';
import {
  acalmar,
  inimigosAqui,
  prenderNoChao,
  reviver,
  salaAtual,
  type Evento,
  type Inimigo,
  type Mundo,
  type Sorte,
} from './estado';

export function atualizarInimigos(mundo: Mundo, dt: number, sorte: Sorte, eventos: Evento[]): void {
  inimigosAqui(mundo).forEach((inimigo, indice) => {
    inimigo.tempo = Math.max(0, inimigo.tempo - dt);
    if (inimigo.estado === 'morto') {
      const longe = distancia(mundo.heroi, inimigo.casa) > DISTANCIA_SEGURA_RETORNO;
      if (mundo.agora >= inimigo.voltaEm && longe) reviver(mundo, mundo.sala, indice, sorte);
      return;
    }
    const { comportamento } = INIMIGOS[inimigo.especie];
    if (comportamento === 'espadachim') agirEspadachim(mundo, inimigo, dt, eventos);
    if (comportamento === 'chefe') agirChefe(mundo, inimigo, dt, sorte, eventos);
  });
  separar(mundo);
}

function agirEspadachim(mundo: Mundo, inimigo: Inimigo, dt: number, eventos: Evento[]): void {
  const { heroi } = mundo;
  const dados = INIMIGOS[inimigo.especie];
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
        if (d <= dados.alcanceGolpe) ferirHeroi(mundo, inimigo, eventos);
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
        acalmar(inimigo);
      }
      break;
  }
}

const chefeMorto = (i: Inimigo) => i.estado === 'morto' && INIMIGOS[i.especie].comportamento === 'chefe';

export function temChefeMorto(mundo: Mundo): boolean {
  return Object.values(mundo.inimigos).flat().some(chefeMorto);
}

/** Traz os chefes de volta sem esperar. Se o herói está em cima do lugar, volta quando ele se afastar. */
export function chamarChefes(mundo: Mundo, sorte: Sorte): void {
  for (const sala of ORDEM_SALAS) {
    mundo.inimigos[sala].forEach((inimigo, indice) => {
      if (!chefeMorto(inimigo)) return;
      inimigo.voltaEm = mundo.agora;
      const longe = distancia(mundo.heroi, inimigo.casa) > DISTANCIA_SEGURA_RETORNO;
      if (sala !== mundo.sala || longe) reviver(mundo, sala, indice, sorte);
    });
  }
}

/** Dois ataques com aviso no chão: giro (em volta) e investida (em linha). */
function agirChefe(mundo: Mundo, chefe: Inimigo, dt: number, sorte: Sorte, eventos: Evento[]): void {
  const { heroi } = mundo;
  const dados = INIMIGOS[chefe.especie];
  // Herói caiu: o chefe recupera a vida e espera no lugar dele.
  if (heroi.caido > 0) {
    if (andarAte(chefe, chefe.casa, dados.velocidade * dt)) acalmar(chefe);
    else {
      chefe.estado = 'voltar';
      chefe.golpeChefe = null;
    }
    return;
  }

  const d = distancia(chefe, heroi);
  const ritmo = emFuria(chefe) ? CHEFE.ritmoFuria : 1;

  switch (chefe.estado) {
    case 'parado':
    case 'voltar':
      // Também acorda se levar um golpe de longe.
      if (d <= dados.visao || chefe.vida < chefe.vidaMaxima) {
        chefe.estado = 'perseguir';
        chefe.tempo = CHEFE.esperaLonge;
      }
      break;

    case 'perseguir': {
      const perto = d <= dados.distanciaAtaque;
      const longeDemais = chefe.tempo === 0;
      if (perto || longeDemais) {
        const investir = !perto || sorte() < CHEFE.chanceInvestida;
        prepararGolpe(mundo, chefe, investir ? 'investida' : 'giro', dados.preparo * ritmo);
      } else {
        andarAte(chefe, heroi, (dados.velocidade / ritmo) * dt);
      }
      break;
    }

    case 'preparar':
      if (chefe.tempo > 0) break;
      chefe.estado = 'golpear';
      chefe.tempo = dados.duracaoGolpe;
      eventos.push({ tipo: 'chefeGolpeou', jeito: chefe.golpeChefe!.jeito });
      if (acertaHeroi(mundo, chefe)) {
        chefe.golpeChefe!.jaFeriu = true;
        ferirHeroi(mundo, chefe, eventos);
      }
      break;

    case 'golpear': {
      const g = chefe.golpeChefe!;
      if (g.jeito === 'investida') {
        const t = 1 - chefe.tempo / dados.duracaoGolpe;
        chefe.x = g.de.x + (g.ate.x - g.de.x) * t;
        chefe.y = g.de.y + (g.ate.y - g.de.y) * t;
      }
      if (chefe.tempo === 0) {
        chefe.golpeChefe = null;
        chefe.estado = 'descansar';
        chefe.tempo = dados.descanso * ritmo;
      }
      break;
    }

    case 'descansar':
      if (chefe.tempo === 0) {
        chefe.estado = 'perseguir';
        chefe.tempo = CHEFE.esperaLonge * ritmo;
      }
      break;
  }
}

export function emFuria(chefe: Inimigo): boolean {
  return chefe.vida <= chefe.vidaMaxima * CHEFE.furia;
}

function prepararGolpe(mundo: Mundo, chefe: Inimigo, jeito: 'giro' | 'investida', preparo: number): void {
  const { heroi } = mundo;
  olharPara(chefe, heroi);
  const de = { x: chefe.x, y: chefe.y };
  const ate = { ...de };
  if (jeito === 'investida') {
    const d = distancia(chefe, heroi) || 1;
    ate.x += ((heroi.x - chefe.x) / d) * CHEFE.investida;
    ate.y += ((heroi.y - chefe.y) / d) * CHEFE.investida;
    prenderNoChao(ate, salaAtual(mundo));
  }
  chefe.golpeChefe = { jeito, de, ate, preparo, jaFeriu: false };
  chefe.estado = 'preparar';
  chefe.tempo = preparo;
}

function acertaHeroi(mundo: Mundo, chefe: Inimigo): boolean {
  const g = chefe.golpeChefe!;
  return g.jeito === 'giro'
    ? distancia(chefe, mundo.heroi) <= INIMIGOS[chefe.especie].alcanceGolpe
    : distanciaDoTrecho(mundo.heroi, g.de, g.ate) <= CHEFE.investidaLargura;
}

function ferirHeroi(mundo: Mundo, inimigo: Inimigo, eventos: Evento[]): void {
  const { heroi, regiao } = mundo;
  if (heroi.caido > 0) return;
  const defesa = defesaTotal(heroi.atributos.defesa[regiao.inimigosUsam], []);
  const dano = danoRecebido(inimigo.ataque, defesa);
  heroi.vida = Math.max(0, heroi.vida - dano);
  if (heroi.andando) heroi.golpesAndando++;
  else heroi.golpesParado++;
  eventos.push({ tipo: 'heroiFerido', dano });
  if (heroi.vida > 0) return;

  heroi.caido = HEROI.tempoCaido;
  heroi.andando = false;
  const doChefe = INIMIGOS[inimigo.especie].comportamento === 'chefe';
  const parado = heroi.golpesParado >= heroi.golpesAndando;
  eventos.push({ tipo: 'heroiCaiu', dica: doChefe ? 'chefe' : parado ? 'parado' : 'fraco' });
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
function separar(mundo: Mundo): void {
  const ESPACO = 18;
  const sala = salaAtual(mundo);
  const ativos = inimigosAqui(mundo).filter((i) => i.estado === 'perseguir');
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
