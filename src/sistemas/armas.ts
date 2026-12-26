import { ARMAS, type DadosArma, type IdArma } from '../dados/armas';
import { CHANCE_CRITICO } from '../dados/balanceamento';
import { INIMIGOS } from '../dados/inimigos';
import { absorver } from './absorcao';
import { ataqueDaArma, danoCausado, dps, golpe } from './combate';
import { angulo, dentroDaLinha, dentroDoArco, distancia, type Ponto } from './espaco';
import {
  inimigosAqui,
  prenderNoChao,
  salaAtual,
  type Evento,
  type Heroi,
  type Inimigo,
  type Mundo,
  type Sorte,
} from './estado';

export function golpeDaArma(heroi: Heroi, arma: IdArma, copias = heroi.armas[arma] ?? 0): number {
  const dados = ARMAS[arma];
  return golpe(heroi.atributos.dano[dados.tipo], ataqueDaArma(copias, dados.danoPorCopia));
}

export function dpsDoHeroi(heroi: Heroi): number {
  return dps(
    heroi.espacos.flatMap(({ arma }) =>
      arma ? [{ golpe: golpeDaArma(heroi, arma), recarga: ARMAS[arma].recarga }] : [],
    ),
  );
}

/** Põe a arma no espaço. Se ela já estava em outro, os dois trocam de lugar. */
export function equipar(heroi: Heroi, arma: IdArma, espaco: number): boolean {
  const alvo = heroi.espacos[espaco];
  if (!alvo || !heroi.armas[arma] || alvo.arma === arma) return false;
  const origem = heroi.espacos.find((e) => e.arma === arma);
  if (origem) origem.arma = alvo.arma;
  alvo.arma = arma;
  // Recarga cheia: trocar de arma não vira golpe grátis.
  for (const e of [alvo, origem]) if (e?.arma) e.recarga = ARMAS[e.arma].recarga;
  return true;
}

/** Soma uma cópia. Arma nova entra sozinha se houver espaço vazio. */
export function ganharCopia(heroi: Heroi, arma: IdArma): void {
  heroi.armas[arma] = (heroi.armas[arma] ?? 0) + 1;
  if (heroi.espacos.some((e) => e.arma === arma)) return;
  const vazio = heroi.espacos.findIndex((e) => e.arma === null);
  if (vazio >= 0) equipar(heroi, arma, vazio);
}

export function atacarComHeroi(mundo: Mundo, dt: number, sorte: Sorte, eventos: Evento[]): void {
  mundo.heroi.espacos.forEach((espaco, indice) => {
    espaco.recarga = Math.max(0, espaco.recarga - dt);
    if (!espaco.arma || espaco.recarga > 0) return;
    const arma = ARMAS[espaco.arma];
    const { heroi } = mundo;

    let alvo: Inimigo | undefined;
    let menor = arma.alcance;
    for (const inimigo of inimigosAqui(mundo)) {
      if (inimigo.estado === 'morto') continue;
      const d = distancia(heroi, inimigo);
      if (d <= menor) {
        menor = d;
        alvo = inimigo;
      }
    }
    if (!alvo) return;

    espaco.recarga = arma.recarga;
    if (indice === 0 && alvo.x !== heroi.x) heroi.lado = alvo.x > heroi.x ? 1 : -1;
    const mira = angulo(heroi, alvo);
    eventos.push({ tipo: 'ataque', espaco: indice, arma: espaco.arma, x: heroi.x, y: heroi.y, angulo: mira });

    inimigosAqui(mundo).forEach((inimigo, i) => {
      if (inimigo.estado !== 'morto' && acerta(arma, heroi, mira, inimigo)) {
        ferirInimigo(mundo, inimigo, i, espaco.arma!, sorte, eventos);
      }
    });
  });
}

function acerta(arma: DadosArma, heroi: Ponto, mira: number, alvo: Ponto): boolean {
  const { forma, alcance } = arma;
  return forma.jeito === 'arco'
    ? dentroDoArco(heroi, mira, alvo, alcance, forma.meioArco)
    : dentroDaLinha(heroi, mira, alvo, alcance, forma.meiaLargura);
}

function ferirInimigo(
  mundo: Mundo,
  inimigo: Inimigo,
  indice: number,
  idArma: IdArma,
  sorte: Sorte,
  eventos: Evento[],
): void {
  const { heroi } = mundo;
  const dados = INIMIGOS[inimigo.especie];
  const { tipo } = ARMAS[idArma];
  const relacao = dados.relacoes[tipo] ?? 'normal';
  const critico = sorte() < CHANCE_CRITICO;
  const dano = danoCausado(golpeDaArma(heroi, idArma), relacao, critico);

  inimigo.vida = Math.max(0, inimigo.vida - dano);
  eventos.push({
    tipo: 'golpe', inimigo: indice, x: inimigo.x, y: inimigo.y, dano, critico, relacao, tipoDano: tipo,
  });

  if (inimigo.vida > 0) {
    if (dados.recuo > 0) {
      inimigo.x += inimigo.x >= heroi.x ? dados.recuo : -dados.recuo;
      prenderNoChao(inimigo, salaAtual(mundo));
    }
    return;
  }
  derrotar(mundo, inimigo, indice, eventos);
}

function derrotar(mundo: Mundo, inimigo: Inimigo, indice: number, eventos: Evento[]): void {
  const { heroi } = mundo;
  const dados = INIMIGOS[inimigo.especie];
  const { premio, arma } = inimigo;
  inimigo.estado = 'morto';
  inimigo.golpeChefe = null;
  inimigo.voltaEm = mundo.agora + dados.retorno;
  eventos.push({ tipo: 'morte', inimigo: indice, x: inimigo.x, y: inimigo.y, premio, arma });

  if (premio) {
    heroi.atributos = absorver(heroi.atributos, premio);
    // Vida nova já vem cheia: o ganho aparece na barra na mesma hora.
    if (premio.atributo === 'vida') heroi.vida += premio.valor;
  }
  if (dados.comportamento === 'chefe') {
    const primeiraVez = !mundo.chefesVencidos.includes(inimigo.especie);
    if (primeiraVez) {
      mundo.chefesVencidos.push(inimigo.especie);
      // O chefe da Região 1 abre o segundo espaço de arma.
      if (inimigo.especie === 'capitao') heroi.espacos.push({ arma: null, recarga: 0 });
    }
    eventos.push({ tipo: 'chefeVencido', especie: inimigo.especie, primeiraVez });
  }
  if (arma) ganharCopia(heroi, arma);
}
