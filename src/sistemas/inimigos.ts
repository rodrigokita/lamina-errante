import { EFEITO_HABILIDADE } from '../dados/armas';
import { DISTANCIA_SEGURA_RETORNO, HEROI } from '../dados/balanceamento';
import { CHEFE, ESPECIAL, INIMIGOS, PRESSA, type Jeito } from '../dados/inimigos';
import { aoFerirNaCacada } from './arena';
import { danoRecebido } from './combate';
import { distancia, distanciaDoTrecho, type Ponto } from './espaco';
import { bonus, defesaDoHeroi } from './livro';
import {
  acalmar,
  emLuta,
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
    const { classe } = INIMIGOS[inimigo.especie];
    let passo = dt;
    if (inimigo.tonto > 0) {
      inimigo.tonto = Math.max(0, inimigo.tonto - dt);
      if (classe !== 'chefe') return;
      passo *= EFEITO_HABILIDADE.tremor.lentidaoDoChefe;
    }
    inimigo.tempo = Math.max(0, inimigo.tempo - passo);
    if (classe !== 'planta') agir(mundo, inimigo, passo, sorte, eventos);
  });
  separar(mundo);
}

/**
 * Troca direta de golpes: chega perto e bate no próprio ritmo, e o golpe sempre pega.
 * O chefe faz igual e, de tempos em tempos, solta o especial avisado no chão.
 */
function agir(mundo: Mundo, inimigo: Inimigo, dt: number, sorte: Sorte, eventos: Evento[]): void {
  const { heroi } = mundo;
  const dados = INIMIGOS[inimigo.especie];
  const d = distancia(inimigo, heroi);
  const heroiNaArea = heroi.caido === 0 && distancia(inimigo.casa, heroi) <= dados.coleira;
  const ritmo = emFuria(inimigo) ? CHEFE.ritmoFuria : 1;
  // Também acorda se levar um golpe de longe.
  const percebe = heroiNaArea && (d <= dados.visao || inimigo.vida < inimigo.vidaMaxima);
  const lutando = emLuta(inimigo);
  if (lutando) inimigo.especial = Math.max(0, inimigo.especial - dt);

  // Herói caiu ou foi longe demais: desiste, e em casa recupera a vida.
  if (lutando && !heroiNaArea) {
    inimigo.estado = 'voltar';
    inimigo.golpeAvisado = null;
  }

  switch (inimigo.estado) {
    case 'parado':
    case 'voltar':
      if (percebe) {
        inimigo.estado = 'perseguir';
        inimigo.atras = 0;
      } else if (inimigo.estado === 'voltar' && andarAte(inimigo, inimigo.casa, dados.velocidade * dt)) acalmar(inimigo);
      break;

    case 'perseguir': {
      const jeito = ESPECIAL[inimigo.especie];
      if (jeito && inimigo.especial === 0 && (jeito !== 'giro' || d <= CHEFE.giro)) {
        marcar(mundo, inimigo, jeito, dados.aviso! * ritmo);
        inimigo.estado = 'preparar';
        inimigo.tempo = dados.aviso! * ritmo;
        inimigo.especial = CHEFE.espera * ritmo;
      } else if (d <= dados.distanciaAtaque) {
        olharPara(inimigo, heroi);
        inimigo.atras = 0;
        inimigo.estado = 'preparar';
        inimigo.tempo = dados.preparo;
      } else {
        inimigo.atras += dt;
        const pressa = Math.min(PRESSA.maxima, 1 + inimigo.atras * PRESSA.porSegundo);
        andarAte(inimigo, heroi, (dados.velocidade / ritmo) * pressa * dt);
      }
      break;
    }

    case 'preparar': {
      const g = inimigo.golpeAvisado;
      // Quem dá um passo para trás leva a lâmina junto.
      if (!g && d > dados.distanciaAtaque) andarAte(inimigo, heroi, HEROI.velocidade * dt);
      if (inimigo.tempo > 0) break;
      inimigo.estado = 'golpear';
      inimigo.tempo = dados.duracaoGolpe;
      if (!g) {
        olharPara(inimigo, heroi);
        inimigo.mira = { x: heroi.x, y: heroi.y };
        eventos.push({ tipo: 'inimigoGolpeou', especie: inimigo.especie, de: { x: inimigo.x, y: inimigo.y }, ate: inimigo.mira });
        ferirHeroi(mundo, inimigo, inimigo.ataque, sorte, eventos);
      } else if (g.jeito !== 'salto') {
        // No salto, o golpe é a queda.
        soltarEspecial(mundo, inimigo, g, sorte, eventos);
      }
      break;
    }

    case 'golpear': {
      const g = inimigo.golpeAvisado;
      if (g?.jeito === 'investida' || g?.jeito === 'salto') avancar(inimigo, g);
      if (inimigo.tempo > 0) break;
      if (g?.jeito === 'salto') soltarEspecial(mundo, inimigo, g, sorte, eventos);
      inimigo.golpeAvisado = null;
      inimigo.estado = 'descansar';
      inimigo.tempo = dados.descanso * ritmo;
      break;
    }

    case 'descansar':
      if (inimigo.tempo === 0) inimigo.estado = 'perseguir';
      break;
  }
}

/** Leva o chefe pelo caminho marcado, conforme o tempo do golpe. */
function avancar(chefe: Inimigo, { de, ate }: GolpeAvisado): void {
  const t = 1 - chefe.tempo / INIMIGOS[chefe.especie].duracaoGolpe;
  chefe.x = de.x + (ate.x - de.x) * t;
  chefe.y = de.y + (ate.y - de.y) * t;
}

export function emFuria(inimigo: Inimigo): boolean {
  // Três Brasas já nasce furioso.
  if (inimigo.especie === 'tresBrasas') return true;
  return INIMIGOS[inimigo.especie].classe === 'chefe' && inimigo.vida <= inimigo.vidaMaxima * CHEFE.furia;
}

function soltarEspecial(mundo: Mundo, chefe: Inimigo, g: GolpeAvisado, sorte: Sorte, eventos: Evento[]): void {
  eventos.push({ tipo: 'chefeGolpeou', jeito: g.jeito, especie: chefe.especie, lugares: [g.ate, ...g.outros] });
  if (acertaHeroi(mundo, g)) ferirHeroi(mundo, chefe, chefe.ataque * CHEFE.forca, sorte, eventos);
}

/** Escolhe a área que vai ficar vermelha no chão. */
function marcar(mundo: Mundo, chefe: Inimigo, jeito: Jeito, preparo: number): void {
  const { heroi } = mundo;
  olharPara(chefe, heroi);
  const de = { x: chefe.x, y: chefe.y };
  const noHeroi = (dx: number): Ponto => ({ x: heroi.x + dx, y: heroi.y });
  const naFrente = (): Ponto => {
    const d = distancia(chefe, heroi) || 1;
    return { x: de.x + ((heroi.x - de.x) / d) * CHEFE.investida, y: de.y + ((heroi.y - de.y) / d) * CHEFE.investida };
  };
  const areas: Record<Jeito, () => { ate: Ponto; raio: number; outros?: Ponto[] }> = {
    giro: () => ({ ate: { ...de }, raio: CHEFE.giro }),
    investida: () => ({ ate: naFrente(), raio: CHEFE.investidaLargura }),
    salto: () => ({ ate: noHeroi(0), raio: CHEFE.salto }),
    raio: () => ({
      ate: noHeroi(0),
      raio: CHEFE.raio,
      outros: emFuria(chefe) ? [noHeroi(-CHEFE.raioEspaco), noHeroi(CHEFE.raioEspaco)] : [],
    }),
  };
  const { ate, raio, outros = [] } = areas[jeito]();
  if (jeito !== 'giro') prenderNoChao(ate, salaAtual(mundo));
  chefe.golpeAvisado = { jeito, de, ate, outros, raio, preparo };
}

export const emLinha = (jeito: Jeito): boolean => jeito === 'investida';

function acertaHeroi({ heroi }: Mundo, { jeito, de, ate, outros, raio }: GolpeAvisado): boolean {
  if (emLinha(jeito)) return distanciaDoTrecho(heroi, de, ate) <= raio;
  return [ate, ...outros].some((lugar) => distancia(lugar, heroi) <= raio);
}

function ferirHeroi(mundo: Mundo, inimigo: Inimigo, ataque: number, sorte: Sorte, eventos: Evento[]): void {
  const { heroi } = mundo;
  if (heroi.caido > 0) return;
  const desvio = bonus(heroi, 'desvio');
  if (desvio > 0 && sorte() < desvio) {
    eventos.push({ tipo: 'desviou', quem: 'heroi', x: heroi.x, y: heroi.y });
    return;
  }
  const defesa = defesaDoHeroi(heroi, regiaoAtual(mundo).inimigosUsam);
  const dano = danoRecebido(ataque, defesa);
  heroi.vida = Math.max(0, heroi.vida - dano);
  eventos.push({ tipo: 'heroiFerido', dano });
  aoFerirNaCacada(mundo, inimigo, dano, eventos);
  if (heroi.vida > 0) return;

  heroi.caido = HEROI.tempoCaido;
  heroi.andando = false;
  const doChefe = INIMIGOS[inimigo.especie].classe === 'chefe';
  // Bater quase sempre em quem resiste explica a derrota melhor que qualquer outra coisa.
  const tipoErrado = heroi.golpesResistidos > 0 && heroi.golpesResistidos * 2 >= heroi.golpesDados;
  // Só vale depois da Região 2, quando os inimigos mudam de tipo.
  const semDefesa = salaAtual(mundo).regiao > 2 && defesa * 10 < inimigo.ataque;
  const dica = tipoErrado ? 'tipo' : doChefe ? 'chefe' : semDefesa ? 'defesa' : 'fraco';
  eventos.push({ tipo: 'heroiCaiu', dica, ...(doChefe ? { faltou: inimigo.vida / inimigo.vidaMaxima } : {}) });
}

function olharPara(inimigo: Inimigo, alvo: Ponto): void {
  // Quase na mesma linha, ele ficaria virando sem parar.
  if (Math.abs(alvo.x - inimigo.x) > 2) inimigo.lado = alvo.x > inimigo.x ? 1 : -1;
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
