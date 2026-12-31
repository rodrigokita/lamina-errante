import { ALCANCE_FLUTUANTE, ARMAS, BATIDA, EFEITO_HABILIDADE, EVOLUCAO, PESO_DO_GOLPE, RARIDADES, REVEZAMENTO, type DadosArma, type IdArma, type IdHabilidade } from '../dados/armas';
import { CHANCE_CRITICO, MULT_CRITICO } from '../dados/balanceamento';
import { ehDaCacada, ehLobo, INIMIGOS, TINTA, TINTA_DA_CACADA, TINTA_DO_LOBO } from '../dados/inimigos';
import { PECAS, type IdPeca, type LugarPeca } from '../dados/pecas';
import { absorver } from './absorcao';
import { ataqueDaArma, danoCausado, danoComEstrelas, dps, golpe, relacaoCom } from './combate';
import { angulo, dentroDaLinha, dentroDoArco, distancia, type Ponto } from './espaco';
import { bonus, vidaMaxima } from './livro';
import { loboVencido } from './missoes';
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
  const base = golpe(heroi.atributos.dano[ARMAS[arma].tipo], ataqueDaArma(copias, danoPorCopia(heroi, arma)));
  return base * PESO_DO_GOLPE * (1 + bonus(heroi, 'dano'));
}

export function recargaDaArma(heroi: Heroi, arma: IdArma): number {
  return ARMAS[arma].recarga / (1 + bonus(heroi, 'velocidade'));
}

export function dpsDoHeroi(heroi: Heroi): number {
  return dps(
    heroi.espacos.flatMap(({ arma }) =>
      arma ? [{ golpe: golpeDaArma(heroi, arma), recarga: recargaDaArma(heroi, arma) }] : [],
    ),
  );
}

/** Até Raro, a habilidade abre na primeira estrela. De Épico para cima ela já vem, e a estrela abre a segunda. */
export function habilidadeAberta(heroi: Heroi, arma: IdArma, qual: IdHabilidade): boolean {
  const { habilidade, segunda } = ARMAS[arma];
  if (qual === habilidade && segunda) return true;
  return (qual === habilidade || qual === segunda) && (heroi.estrelas[arma] ?? 0) > 0;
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
  const bonus = relacao === 'fraco' && habilidadeAberta(mundo.heroi, arma, 'olhoClinico')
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
  return vestirMelhores(mundo) || mudou;
}

/** Em cada lugar, a peça que mais defende do que os inimigos daqui usam. */
function vestirMelhores(mundo: Mundo): boolean {
  const { heroi } = mundo;
  const { inimigosUsam } = regiaoAtual(mundo);
  const valor = (id: IdPeca) => PECAS[id].defesaPorCopia * heroi.pecas[id]!;
  let mudou = false;
  for (const lugar of ['cabeca', 'corpo'] as const) {
    const servem = (Object.keys(heroi.pecas) as IdPeca[]).filter((id) => PECAS[id].tipo === inimigosUsam && PECAS[id].lugar === lugar);
    const melhor = servem.sort((a, b) => valor(b) - valor(a))[0];
    if (melhor && vestir(heroi, melhor)) mudou = true;
  }
  return mudou;
}

export function lugarAberto(heroi: Heroi, lugar: LugarPeca): boolean {
  return lugar === 'cabeca' ? heroi.cabecaAberta : heroi.corpoAberto;
}

export function vestir(heroi: Heroi, peca: IdPeca): boolean {
  const { lugar } = PECAS[peca];
  if (!lugarAberto(heroi, lugar) || !heroi.pecas[peca] || heroi[lugar] === peca) return false;
  heroi[lugar] = peca;
  return true;
}

/** Abre mais um espaço e já põe nele a melhor arma que estava guardada. */
export function abrirEspaco(mundo: Mundo): void {
  const { heroi } = mundo;
  heroi.espacos.push(espacoCom(null));
  const guardadas = (Object.keys(heroi.armas) as IdArma[])
    .filter((id) => !heroi.espacos.some((e) => e.arma === id))
    .sort((a, b) => forcaAqui(mundo, b) - forcaAqui(mundo, a));
  if (guardadas[0]) equipar(heroi, guardadas[0], heroi.espacos.length - 1);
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
  const { heroi } = mundo;
  const pressa = mundo.arena?.noite?.armas ?? 1;
  const alvos = heroi.espacos.map((espaco, i) => {
    espaco.recarga = Math.max(0, espaco.recarga - dt * pressa);
    contarRitmo(espaco, dt);
    return espaco.arma ? maisPerto(mundo, i === 0 ? ARMAS[espaco.arma].alcance : Math.max(ALCANCE_FLUTUANTE, ARMAS[espaco.arma].alcance)) : undefined;
  });
  const { luta } = mundo;
  for (const g of luta.golpes) g.falta -= dt;
  const chegaram = luta.golpes.filter((g) => g.falta <= 0);
  luta.golpes = luta.golpes.filter((g) => g.falta > 0);
  for (const { arma, alvo } of chegaram) bater(mundo, arma, alvo, sorte, eventos);
  luta.vazia = alvos.some(Boolean) ? 0 : luta.vazia + dt;
  if (luta.vazia >= REVEZAMENTO.descanso) luta.aberta = false;

  luta.espera = !luta.aberta && alvos.some(Boolean) ? luta.espera + dt : 0;
  // Quem abre é a espada da mão; sem nenhuma na mão, a primeira que houver.
  const abre = heroi.espacos.findIndex((e) => e.arma);
  const prontos = heroi.espacos.flatMap((espaco, i) => {
    const pronto = espaco.arma && espaco.recarga <= 0 && alvos[i] && (luta.aberta || i === abre || luta.espera > REVEZAMENTO.paciencia);
    espaco.fila = pronto ? espaco.fila + dt : 0;
    return pronto ? [i] : [];
  });
  // Várias podem voar juntas, mas as lâminas nunca chegam no mesmo instante. Quem espera há mais tempo vai primeiro.
  const folga = folgaEntreGolpes(heroi, pressa);
  const cabe = (i: number) => luta.golpes.every((g) => Math.abs(g.falta - batidaDe(heroi, i)) >= folga);
  const vez = prontos.sort((a, b) => heroi.espacos[b].fila - heroi.espacos[a].fila || a - b).find(cabe);
  if (vez === undefined) return;
  const esperou = heroi.espacos[vez].fila - dt;
  heroi.espacos[vez].fila = 0;
  luta.aberta = true;
  golpear(mundo, vez, alvos[vez]!, eventos);
  // Quem ficou na fila recarrega antes: esperar a vez não custa dano.
  const espaco = heroi.espacos[vez];
  espaco.recarga -= Math.min(esperou, espaco.recarga * 0.4);
}

/** Segundos até a lâmina deste espaço chegar no inimigo. */
function batidaDe({ espacos }: Heroi, i: number): number {
  return BATIDA[i === 0 ? 'mao' : 'flutuante'][ARMAS[espacos[i].arma!].forma.jeito];
}

function folgaEntreGolpes(heroi: Heroi, pressa: number): number {
  const golpesPorSegundo = heroi.espacos.reduce(
    (soma, { arma, ritmo }) => soma + (arma ? (pressa * acelerada(ritmo.vezes)) / recargaDaArma(heroi, arma) : 0),
    0,
  );
  return Math.min(REVEZAMENTO.folga, REVEZAMENTO.ocupacao / golpesPorSegundo);
}

/** Quanto a habilidade Ritmo acelera a espada. */
const acelerada = (vezes: number): number => 1 + vezes * EFEITO_HABILIDADE.ritmo.porAtaque;

function maisPerto(mundo: Mundo, alcance: number): Inimigo | undefined {
  let alvo: Inimigo | undefined;
  let menor = alcance;
  for (const inimigo of inimigosAqui(mundo)) {
    if (inimigo.estado === 'morto') continue;
    const d = distancia(mundo.heroi, inimigo);
    if (d <= menor) {
      menor = d;
      alvo = inimigo;
    }
  }
  return alvo;
}

/** Segundos do fim do golpe, depois que a lâmina chega. */
const DEPOIS_DA_BATIDA = 0.2;

/** O inimigo para quem Ren deve olhar mesmo correndo para outro lado: senão a espada cortaria o vazio. */
export function encarado(mundo: Mundo, dt: number): Inimigo | null {
  const { heroi, luta } = mundo;
  if (!luta.mira) return null;
  luta.mira.resta -= dt;
  const { alvo, resta } = luta.mira;
  const [{ arma }] = heroi.espacos;
  // Enquanto o alvo está vivo e ao alcance vem outro golpe logo: virar no meio faria Ren piscar de um lado para o outro.
  if (resta > 0 || (arma && alvo.estado !== 'morto' && distancia(heroi, alvo) <= ARMAS[arma].alcance)) return alvo;
  luta.mira = null;
  return null;
}

function golpear(mundo: Mundo, indice: number, alvo: Inimigo, eventos: Evento[]): void {
  const { heroi } = mundo;
  const espaco = heroi.espacos[indice];
  const idArma = espaco.arma!;

  const tem = (qual: IdHabilidade) => habilidadeAberta(heroi, idArma, qual);
  espaco.recarga = recargaDaArma(heroi, idArma) / acelerada(espaco.ritmo.vezes);
  if (tem('ritmo')) {
    const { maximo, duracao } = EFEITO_HABILIDADE.ritmo;
    espaco.ritmo = { vezes: Math.min(maximo, espaco.ritmo.vezes + 1), resta: duracao };
  }
  const batida = batidaDe(heroi, indice);
  if (indice === 0) {
    if (alvo.x !== heroi.x) heroi.lado = alvo.x > heroi.x ? 1 : -1;
    mundo.luta.mira = { alvo, resta: batida + DEPOIS_DA_BATIDA };
  }
  mundo.luta.golpes.push({ arma: idArma, alvo, falta: batida });
  eventos.push({ tipo: 'ataque', espaco: indice, arma: idArma, x: heroi.x, y: heroi.y, angulo: angulo(heroi, alvo), alvo, batida });
}

/** A lâmina chegou: fere o alvo, onde ele estiver, e quem estiver no caminho. */
function bater(mundo: Mundo, idArma: IdArma, alvo: Inimigo, sorte: Sorte, eventos: Evento[]): void {
  const { heroi } = mundo;
  const arma = ARMAS[idArma];
  const mira = angulo(heroi, alvo);
  const atingidos = inimigosAqui(mundo)
    .map((inimigo, i) => ({ inimigo, i }))
    .filter(({ inimigo }) => inimigo.estado !== 'morto' && (inimigo === alvo || acerta(arma, heroi, mira, alvo, inimigo)));
  for (const { inimigo, i } of atingidos) ferirInimigo(mundo, inimigo, i, idArma, 1, sorte, eventos);
  if (habilidadeAberta(heroi, idArma, 'eco') && sorte() < EFEITO_HABILIDADE.eco.chance) {
    for (const { inimigo, i } of atingidos) {
      if (inimigo.vida > 0) ferirInimigo(mundo, inimigo, i, idArma, EFEITO_HABILIDADE.eco.dano, sorte, eventos);
    }
  }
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
  if (dados.desvio && sorte() < dados.desvio) {
    eventos.push({ tipo: 'desviou', quem: 'inimigo', x: inimigo.x, y: inimigo.y });
    return;
  }
  const relacao = relacaoCom(inimigo.especie, tipo, regiaoAtual(mundo));
  const critico = sorte() < CHANCE_CRITICO + bonus(heroi, 'critico') + (mundo.arena?.noite?.critico ?? 0);
  const tem = (qual: IdHabilidade) => habilidadeAberta(heroi, idArma, qual);
  const clinico = tem('olhoClinico') && relacao === 'fraco' ? 1 + EFEITO_HABILIDADE.olhoClinico.bonus : 1;
  const multCritico = MULT_CRITICO * (1 + bonus(heroi, 'danoCritico'));
  const dano = danoCausado(golpeDaArma(heroi, idArma), relacao, critico, multCritico) * clinico * parte;
  heroi.golpesDados++;
  if (relacao === 'resiste') heroi.golpesResistidos++;
  if (tem('sede') && critico && sorte() < EFEITO_HABILIDADE.sede.chance) {
    curar(heroi, EFEITO_HABILIDADE.sede.cura, eventos);
  }
  if (tem('tremor')) inimigo.tonto = EFEITO_HABILIDADE.tremor.duracao;

  // A casca segura tudo até quebrar; o que sobra do golpe se perde com ela.
  if (inimigo.casca > 0) {
    inimigo.casca = Math.max(0, inimigo.casca - dano);
    if (inimigo.casca === 0) eventos.push({ tipo: 'poder', poder: 'casca', quebrou: true, x: inimigo.x, y: inimigo.y });
  } else inimigo.vida = Math.max(0, inimigo.vida - dano);
  eventos.push({
    tipo: 'golpe', arma: idArma, inimigo: indice, x: inimigo.x, y: inimigo.y, dano, critico, relacao, tipoDano: tipo,
  });

  if (inimigo.vida > 0) {
    // O empurrão nunca tira o inimigo do alcance da espada da mão.
    const [mao] = heroi.espacos;
    const cabe = !mao.arma || distancia(heroi, inimigo) + dados.recuo < ARMAS[mao.arma].alcance;
    if (dados.recuo > 0 && cabe) {
      inimigo.x += inimigo.x >= heroi.x ? dados.recuo : -dados.recuo;
      prenderNoChao(inimigo, salaAtual(mundo));
    }
    return;
  }
  derrotar(mundo, inimigo, indice, sorte, eventos);
}

/** `parte` é a fração da vida máxima. */
export function curar(heroi: Heroi, parte: number, eventos: Evento[]): void {
  const antes = heroi.vida;
  heroi.vida = Math.min(vidaMaxima(heroi), antes + vidaMaxima(heroi) * parte);
  if (heroi.vida > antes) eventos.push({ tipo: 'curou', valor: heroi.vida - antes });
}

function derrotar(mundo: Mundo, inimigo: Inimigo, indice: number, sorte: Sorte, eventos: Evento[]): void {
  const { heroi } = mundo;
  const dados = INIMIGOS[inimigo.especie];
  const { premio, arma, peca } = inimigo;
  inimigo.estado = 'morto';
  inimigo.golpeAvisado = null;
  inimigo.voltaEm = mundo.agora + dados.retorno;
  eventos.push({ tipo: 'morte', inimigo: indice, x: inimigo.x, y: inimigo.y, premio, arma, peca });
  mundo.tinta += ehLobo(inimigo.especie) ? TINTA_DO_LOBO : ehDaCacada(inimigo.especie) ? TINTA_DA_CACADA : TINTA[inimigo.classe];

  if (premio) {
    heroi.atributos = absorver(heroi.atributos, premio);
    // Vida nova já vem cheia: o ganho aparece na barra na mesma hora.
    if (premio.atributo === 'vida') heroi.vida += premio.valor;
  }
  const cura = bonus(heroi, 'curaAoVencer');
  if (cura > 0 && dados.comportamento !== 'planta') curar(heroi, cura, eventos);
  if (inimigo.especie === 'guardaLua' && !mundo.tintaRara) {
    mundo.tintaRara = true;
    eventos.push({ tipo: 'tintaRara' });
  }
  if (ehLobo(inimigo.especie)) loboVencido(mundo, sorte, eventos);
  // Na Torre, só o do topo é uma vitória nova; os outros são velhos conhecidos.
  if (dados.comportamento === 'chefe' && (!mundo.arena || inimigo.especie === 'rubro')) {
    const primeiraVez = !mundo.chefesVencidos.includes(inimigo.especie);
    if (primeiraVez) {
      mundo.chefesVencidos.push(inimigo.especie);
      // O chefe da Região 1 abre o segundo espaço de arma.
      if (inimigo.especie === 'capitao') heroi.espacos.push(espacoCom(null));
      if (inimigo.especie === 'tecela') heroi.cabecaAberta = true;
      if (inimigo.especie === 'ogro') heroi.corpoAberto = true;
    }
    eventos.push({ tipo: 'chefeVencido', especie: inimigo.especie, primeiraVez });
  }
  if (arma) ganharCopia(heroi, arma);
  if (peca) {
    heroi.pecas[peca] = (heroi.pecas[peca] ?? 0) + 1;
    // O primeiro é o que protege aqui; sem um desses, o que acabou de chegar.
    if (!heroi[PECAS[peca].lugar]) {
      vestirMelhores(mundo);
      if (!heroi[PECAS[peca].lugar]) vestir(heroi, peca);
    }
  }
}
