import { EFEITO_HABILIDADE } from '../dados/armas';
import { DISTANCIA_SEGURA_RETORNO, HEROI } from '../dados/balanceamento';
import { CHEFE, GOLPES_DO_CHEFE, INIMIGOS, LARGURA_ESTOCADA, RAIO_PANCADA, type Jeito } from '../dados/inimigos';
import { danoRecebido, defesaTotal } from './combate';
import { distancia, distanciaDoTrecho, type Ponto } from './espaco';
import {
  acalmar,
  inimigosAqui,
  prenderNoChao,
  regiaoAtual,
  reviver,
  salaAtual,
  type Evento,
  type GolpeAvisado,
  type Inimigo,
  type Mundo,
  type Sorte,
} from './estado';

export function atualizarInimigos(mundo: Mundo, dt: number, sorte: Sorte, eventos: Evento[]): void {
  inimigosAqui(mundo).forEach((inimigo, indice) => {
    if (inimigo.estado === 'morto') {
      const longe = distancia(mundo.heroi, inimigo.casa) > DISTANCIA_SEGURA_RETORNO;
      if (mundo.agora >= inimigo.voltaEm && longe) reviver(mundo, mundo.sala, indice, sorte);
      return;
    }
    const { comportamento } = INIMIGOS[inimigo.especie];
    let passo = dt;
    if (inimigo.tonto > 0) {
      inimigo.tonto = Math.max(0, inimigo.tonto - dt);
      if (comportamento !== 'chefe') return;
      passo *= EFEITO_HABILIDADE.tremor.lentidaoDoChefe;
    }
    inimigo.tempo = Math.max(0, inimigo.tempo - passo);
    if (comportamento === 'chefe') agirChefe(mundo, inimigo, passo, sorte, eventos);
    else if (comportamento !== 'planta') agirGuerreiro(mundo, inimigo, passo, eventos);
  });
  separar(mundo);
}

/** Espadachim, lanceiro e bruto: só muda o golpe. Os dois últimos marcam o chão antes. */
function agirGuerreiro(mundo: Mundo, inimigo: Inimigo, dt: number, eventos: Evento[]): void {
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
        if (dados.comportamento === 'lanceiro') marcar(mundo, inimigo, 'estocada', dados.preparo);
        if (dados.comportamento === 'bruto') marcar(mundo, inimigo, 'pancada', dados.preparo);
      } else {
        andarAte(inimigo, heroi, dados.velocidade * dt);
      }
      break;

    case 'preparar':
      if (inimigo.tempo === 0) {
        inimigo.estado = 'golpear';
        inimigo.tempo = dados.duracaoGolpe;
        const { golpeAvisado } = inimigo;
        if (golpeAvisado) {
          const { jeito, ate } = golpeAvisado;
          eventos.push({ tipo: 'inimigoGolpeou', jeito, x: ate.x, y: ate.y });
        }
        if (golpeAvisado ? acertaHeroi(mundo, golpeAvisado) : d <= dados.alcanceGolpe) ferirHeroi(mundo, inimigo, eventos);
      }
      break;

    case 'golpear':
      if (inimigo.tempo === 0) {
        inimigo.estado = 'descansar';
        inimigo.tempo = dados.descanso;
        inimigo.golpeAvisado = null;
      }
      break;

    case 'descansar':
      if (inimigo.tempo === 0) inimigo.estado = 'perseguir';
      else if (dados.comportamento === 'lanceiro' && heroiNaArea && d < dados.distanciaAtaque * 0.7) recuar(mundo, inimigo, dt);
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

/** O lanceiro se afasta de costas para manter a distância da lança. */
function recuar(mundo: Mundo, inimigo: Inimigo, dt: number): void {
  const { heroi } = mundo;
  const d = Math.hypot(inimigo.x - heroi.x, inimigo.y - heroi.y) || 1;
  const passo = INIMIGOS[inimigo.especie].velocidade * 0.6 * dt;
  olharPara(inimigo, heroi);
  inimigo.x += ((inimigo.x - heroi.x) / d) * passo;
  inimigo.y += ((inimigo.y - heroi.y) / d) * passo;
  prenderNoChao(inimigo, salaAtual(mundo));
}

/** Todo golpe do chefe aparece antes no chão: em volta, em linha ou onde ele vai cair. */
function agirChefe(mundo: Mundo, chefe: Inimigo, dt: number, sorte: Sorte, eventos: Evento[]): void {
  const { heroi } = mundo;
  const dados = INIMIGOS[chefe.especie];
  // Herói caiu: o chefe recupera a vida e espera no lugar dele.
  if (heroi.caido > 0) {
    if (andarAte(chefe, chefe.casa, dados.velocidade * dt)) acalmar(chefe);
    else {
      chefe.estado = 'voltar';
      chefe.golpeAvisado = null;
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
        const golpes = GOLPES_DO_CHEFE[chefe.especie]!;
        const opcoes = perto ? golpes.perto : golpes.longe;
        const sorteado = opcoes.length > 1 ? sorte() : 0;
        marcar(mundo, chefe, opcoes.find(([, ate]) => sorteado < ate)![0], dados.preparo * ritmo);
        chefe.estado = 'preparar';
        chefe.tempo = dados.preparo * ritmo;
      } else {
        andarAte(chefe, heroi, (dados.velocidade / ritmo) * dt);
      }
      break;
    }

    case 'preparar':
      if (chefe.tempo > 0) break;
      chefe.estado = 'golpear';
      chefe.tempo = dados.duracaoGolpe;
      // No salto, o golpe é a queda.
      if (chefe.golpeAvisado!.jeito !== 'salto') golpearComChefe(mundo, chefe, eventos);
      break;

    case 'golpear': {
      const g = chefe.golpeAvisado!;
      if (g.jeito === 'investida' || g.jeito === 'salto') {
        const t = 1 - chefe.tempo / dados.duracaoGolpe;
        chefe.x = g.de.x + (g.ate.x - g.de.x) * t;
        chefe.y = g.de.y + (g.ate.y - g.de.y) * t;
      }
      if (chefe.tempo === 0) {
        if (g.jeito === 'salto') golpearComChefe(mundo, chefe, eventos);
        chefe.golpeAvisado = null;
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

function golpearComChefe(mundo: Mundo, chefe: Inimigo, eventos: Evento[]): void {
  const g = chefe.golpeAvisado!;
  eventos.push({ tipo: 'chefeGolpeou', jeito: g.jeito });
  if (acertaHeroi(mundo, g)) ferirHeroi(mundo, chefe, eventos);
}

/** Escolhe a área que vai ficar vermelha no chão. */
function marcar(mundo: Mundo, inimigo: Inimigo, jeito: Jeito, preparo: number): void {
  const { heroi } = mundo;
  const { alcanceGolpe } = INIMIGOS[inimigo.especie];
  olharPara(inimigo, heroi);
  const de = { x: inimigo.x, y: inimigo.y };
  /** Ponto na direção do herói, a esta distância. */
  const adiante = (longe: number): Ponto => {
    const d = distancia(inimigo, heroi) || 1;
    return { x: de.x + ((heroi.x - de.x) / d) * longe, y: de.y + ((heroi.y - de.y) / d) * longe };
  };
  const areas: Record<Jeito, () => { ate: Ponto; raio: number }> = {
    giro: () => ({ ate: { ...de }, raio: alcanceGolpe }),
    investida: () => ({ ate: adiante(CHEFE.investida), raio: CHEFE.investidaLargura }),
    salto: () => ({ ate: { x: heroi.x, y: heroi.y }, raio: CHEFE.salto }),
    estocada: () => ({ ate: adiante(alcanceGolpe), raio: LARGURA_ESTOCADA }),
    pancada: () => ({ ate: adiante(Math.min(distancia(inimigo, heroi), alcanceGolpe - 20)), raio: RAIO_PANCADA }),
  };
  const { ate, raio } = areas[jeito]();
  if (jeito !== 'giro') prenderNoChao(ate, salaAtual(mundo));
  inimigo.golpeAvisado = { jeito, de, ate, raio, preparo };
}

export const emLinha = (jeito: Jeito): boolean => jeito === 'investida' || jeito === 'estocada';

function acertaHeroi({ heroi }: Mundo, { jeito, de, ate, raio }: GolpeAvisado): boolean {
  return emLinha(jeito) ? distanciaDoTrecho(heroi, de, ate) <= raio : distancia(ate, heroi) <= raio;
}

function ferirHeroi(mundo: Mundo, inimigo: Inimigo, eventos: Evento[]): void {
  const { heroi } = mundo;
  if (heroi.caido > 0) return;
  const defesa = defesaTotal(heroi.atributos.defesa[regiaoAtual(mundo).inimigosUsam], []);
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
  // Bater quase sempre em quem resiste explica a derrota melhor que qualquer outra coisa.
  const tipoErrado = heroi.golpesResistidos > 0 && heroi.golpesResistidos * 2 >= heroi.golpesDados;
  eventos.push({ tipo: 'heroiCaiu', dica: tipoErrado ? 'tipo' : doChefe ? 'chefe' : parado ? 'parado' : 'fraco' });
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
