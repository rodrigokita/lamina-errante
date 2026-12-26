import { ARMAS, EFEITO_HABILIDADE, EVOLUCAO, RARIDADES, type DadosArma, type IdArma, type IdHabilidade } from '../dados/armas';
import { CHANCE_CRITICO } from '../dados/balanceamento';
import { INIMIGOS } from '../dados/inimigos';
import { absorver } from './absorcao';
import { ataqueDaArma, danoCausado, danoComEstrelas, dps, golpe, relacaoCom } from './combate';
import { angulo, dentroDaLinha, dentroDoArco, distancia, type Ponto } from './espaco';
import {
  espacoCom,
  inimigosAqui,
  prenderNoChao,
  regiaoAtual,
  salaAtual,
  type EspacoArma,
  type Evento,
  type Heroi,
  type Inimigo,
  type Mundo,
  type Sorte,
} from './estado';

/** Quanto vale cada cópia, já com as estrelas. */
export function danoPorCopia(heroi: Heroi, arma: IdArma): number {
  return danoComEstrelas(ARMAS[arma].danoPorCopia, heroi.estrelas[arma] ?? 0);
}

export function golpeDaArma(heroi: Heroi, arma: IdArma, copias = heroi.armas[arma] ?? 0): number {
  return golpe(heroi.atributos.dano[ARMAS[arma].tipo], ataqueDaArma(copias, danoPorCopia(heroi, arma)));
}

export function dpsDoHeroi(heroi: Heroi): number {
  return dps(
    heroi.espacos.flatMap(({ arma }) =>
      arma ? [{ golpe: golpeDaArma(heroi, arma), recarga: ARMAS[arma].recarga }] : [],
    ),
  );
}

/** A habilidade abre na primeira estrela. */
export function habilidadeAtiva(heroi: Heroi, arma: IdArma): IdHabilidade | null {
  return heroi.estrelas[arma] ? ARMAS[arma].habilidade : null;
}

export function copiasParaEvoluir(arma: IdArma): number {
  return RARIDADES[ARMAS[arma].raridade].copias;
}

export function podeEvoluir(heroi: Heroi, arma: IdArma): boolean {
  return (heroi.armas[arma] ?? 0) >= copiasParaEvoluir(arma) && (heroi.estrelas[arma] ?? 0) < EVOLUCAO.maximo;
}

/** Cópias que sobram depois da estrela. */
export function copiasDepoisDeEvoluir(heroi: Heroi, arma: IdArma): number {
  return (heroi.armas[arma] ?? 0) - Math.floor(copiasParaEvoluir(arma) * EVOLUCAO.parteGasta);
}

export function evoluir(heroi: Heroi, arma: IdArma): boolean {
  if (!podeEvoluir(heroi, arma)) return false;
  heroi.armas[arma] = copiasDepoisDeEvoluir(heroi, arma);
  heroi.estrelas[arma] = (heroi.estrelas[arma] ?? 0) + 1;
  return true;
}

/** Dano por segundo da arma contra quem importa agora: o chefe da sala ou os inimigos da região. */
export function forcaAqui(mundo: Mundo, arma: IdArma): number {
  const { tipo, recarga } = ARMAS[arma];
  const regiao = regiaoAtual(mundo);
  const chefe = inimigosAqui(mundo).find(
    (i) => i.estado !== 'morto' && INIMIGOS[i.especie].comportamento === 'chefe',
  );
  const relacao = chefe ? relacaoCom(chefe.especie, tipo, regiao) : regiao.fraqueza === tipo ? 'fraco' : 'normal';
  const bonus = relacao === 'fraco' && habilidadeAtiva(mundo.heroi, arma) === 'olhoClinico'
    ? 1 + EFEITO_HABILIDADE.olhoClinico.bonus
    : 1;
  return (danoCausado(golpeDaArma(mundo.heroi, arma), relacao, false) * bonus) / recarga;
}

/** Equipa as armas mais fortes para o lugar, sem mexer nos espaços presos. Diz se algo mudou. */
export function melhorCombinacao(mundo: Mundo): boolean {
  const { heroi } = mundo;
  const livres = heroi.espacos.map((_, i) => i).filter((i) => !heroi.espacos[i].fixo);
  const presas = heroi.espacos.filter((e) => e.fixo).map((e) => e.arma);
  const melhores = (Object.keys(heroi.armas) as IdArma[])
    .filter((id) => !presas.includes(id))
    .sort((a, b) => forcaAqui(mundo, b) - forcaAqui(mundo, a));
  let mudou = false;
  livres.forEach((espaco, i) => {
    if (melhores[i] && equipar(heroi, melhores[i], espaco)) mudou = true;
  });
  return mudou;
}

/** Põe a arma no espaço. Se ela já estava em outro, os dois trocam de lugar. */
export function equipar(heroi: Heroi, arma: IdArma, espaco: number): boolean {
  const alvo = heroi.espacos[espaco];
  if (!alvo || !heroi.armas[arma] || alvo.arma === arma) return false;
  const origem = heroi.espacos.find((e) => e.arma === arma);
  if (origem) origem.arma = alvo.arma;
  alvo.arma = arma;
  // A arma escolhida à mão entra no lugar da presa: o espaço fica solto.
  for (const e of [alvo, origem]) if (e) Object.assign(e, { fixo: false, ritmo: { vezes: 0, resta: 0 } });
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
    contarRitmo(espaco, dt);
    if (!espaco.arma || espaco.recarga > 0) return;
    const idArma = espaco.arma;
    const arma = ARMAS[idArma];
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

    const habilidade = habilidadeAtiva(heroi, idArma);
    espaco.recarga = arma.recarga / (1 + espaco.ritmo.vezes * EFEITO_HABILIDADE.ritmo.porAtaque);
    if (habilidade === 'ritmo') {
      const { maximo, duracao } = EFEITO_HABILIDADE.ritmo;
      espaco.ritmo = { vezes: Math.min(maximo, espaco.ritmo.vezes + 1), resta: duracao };
    }
    if (indice === 0 && alvo.x !== heroi.x) heroi.lado = alvo.x > heroi.x ? 1 : -1;
    const mira = angulo(heroi, alvo);
    const centro = { x: alvo.x, y: alvo.y };
    eventos.push({ tipo: 'ataque', espaco: indice, arma: idArma, x: heroi.x, y: heroi.y, angulo: mira, alvo: centro });

    const atingidos = inimigosAqui(mundo)
      .map((inimigo, i) => ({ inimigo, i }))
      .filter(({ inimigo }) => inimigo.estado !== 'morto' && acerta(arma, heroi, mira, centro, inimigo));
    for (const { inimigo, i } of atingidos) ferirInimigo(mundo, inimigo, i, idArma, 1, sorte, eventos);
    if (habilidade === 'eco' && sorte() < EFEITO_HABILIDADE.eco.chance) {
      for (const { inimigo, i } of atingidos) {
        if (inimigo.vida > 0) ferirInimigo(mundo, inimigo, i, idArma, EFEITO_HABILIDADE.eco.dano, sorte, eventos);
      }
    }
  });
}

function contarRitmo({ ritmo }: EspacoArma, dt: number): void {
  if (ritmo.vezes === 0) return;
  ritmo.resta -= dt;
  if (ritmo.resta <= 0) ritmo.vezes = 0;
}

function acerta({ forma, alcance }: DadosArma, heroi: Ponto, mira: number, centro: Ponto, alvo: Ponto): boolean {
  switch (forma.jeito) {
    case 'arco':
      return dentroDoArco(heroi, mira, alvo, alcance, forma.meioArco);
    case 'linha':
      return dentroDaLinha(heroi, mira, alvo, alcance, forma.meiaLargura);
    case 'queda':
      return distancia(centro, alvo) <= forma.raio;
  }
}

function ferirInimigo(
  mundo: Mundo,
  inimigo: Inimigo,
  indice: number,
  idArma: IdArma,
  /** Parte do dano: o eco bate com metade. */
  parte: number,
  sorte: Sorte,
  eventos: Evento[],
): void {
  const { heroi } = mundo;
  const dados = INIMIGOS[inimigo.especie];
  const { tipo } = ARMAS[idArma];
  const relacao = relacaoCom(inimigo.especie, tipo, regiaoAtual(mundo));
  const critico = sorte() < CHANCE_CRITICO;
  const habilidade = habilidadeAtiva(heroi, idArma);
  const bonus = habilidade === 'olhoClinico' && relacao === 'fraco' ? 1 + EFEITO_HABILIDADE.olhoClinico.bonus : 1;
  const dano = danoCausado(golpeDaArma(heroi, idArma), relacao, critico) * bonus * parte;
  heroi.golpesDados++;
  if (relacao === 'resiste') heroi.golpesResistidos++;
  if (habilidade === 'sede' && critico && sorte() < EFEITO_HABILIDADE.sede.chance) {
    const antes = heroi.vida;
    heroi.vida = Math.min(heroi.atributos.vida, antes + heroi.atributos.vida * EFEITO_HABILIDADE.sede.cura);
    if (heroi.vida > antes) eventos.push({ tipo: 'curou', valor: heroi.vida - antes });
  }
  if (habilidade === 'tremor') inimigo.tonto = EFEITO_HABILIDADE.tremor.duracao;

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
  inimigo.golpeAvisado = null;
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
      if (inimigo.especie === 'capitao') heroi.espacos.push(espacoCom(null));
    }
    eventos.push({ tipo: 'chefeVencido', especie: inimigo.especie, primeiraVez });
  }
  if (arma) ganharCopia(heroi, arma);
}
