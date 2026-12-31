/**
 * Robô que joga uma região com as mesmas regras do jogo, sem tela.
 * Serve para acertar os números: `npm run simular`.
 */
import { ARMAS, type IdArma } from '../src/dados/armas';
import { LAMPIOES, ORDEM_SALAS, SALAS, type IdRegiao, type IdSala } from '../src/dados/regioes';
import { entrarNaCacada, entrarNaTorre, torreVencida } from '../src/sistemas/arena';
import { evoluir, golpeDaArma, melhorCombinacao } from '../src/sistemas/armas';
import { distancia, distanciaDoTrecho, type Ponto } from '../src/sistemas/espaco';
import { criarMundo, inimigosAqui, salaAtual, type Inimigo, type Mundo } from '../src/sistemas/estado';
import { emLinha } from '../src/sistemas/inimigos';
import { aprender } from '../src/sistemas/livro';
import { entrarNaSala } from '../src/sistemas/mapa';
import { temNovidade, usarForja } from '../src/sistemas/missoes';
import { atualizar } from '../src/sistemas/mundo';

export interface Jogador {
  /** Chance de sair a tempo de um golpe avisado. */
  desvio: number;
  /** Quantas vezes atravessa a região antes de tentar o chefe. */
  voltas: number;
  /** Insiste só nas lâminas de corte, para medir quanto o tipo certo importa. */
  teimoso?: boolean;
}

export interface Resultado {
  minutos: number;
  quedas: number;
  tentativas: number;
  minutosPrimeiraTentativa: number;
  copias: number;
  estrelas: number;
  golpe: number;
  perfuracao: number;
  vida: number;
  defesa: number;
  venceu: boolean;
  tinta: number;
  tecnicas: number;
  lobos: number;
  sombras: number;
  luzes: number;
  /** Segundos da luta em que o chefe caiu. */
  lutaFinal: number;
}

const PASSO = 1 / 30;
/** Minutos em uma região até o robô desistir. */
const LIMITE = 300;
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
  const g = inimigo.golpeAvisado;
  if (g && emLinha(g.jeito)) {
    if (distanciaDoTrecho(heroi, g.de, g.ate) > g.raio + 6) return PARADO;
    const v = ir(g.de, g.ate);
    const sala = salaAtual(mundo);
    const lado = heroi.y + v.x * 40 > sala.chaoBase || heroi.y + v.x * 40 < sala.chaoTopo ? -1 : 1;
    return { x: -v.y * lado, y: v.x * lado };
  }
  if (g) {
    const centros = [g.ate, ...g.outros];
    if (centros.every((c) => distancia(heroi, c) > g.raio + 6)) return PARADO;
    // Com três áreas lado a lado, a saída é para cima ou para baixo.
    if (g.outros.length > 0) return { x: 0, y: heroi.y > 300 ? -1 : 1 };
    // Bem no meio do círculo qualquer lado serve: foge para o centro da sala.
    const centro = heroi.x < salaAtual(mundo).largura / 2 ? 1 : -1;
    return Math.abs(heroi.x - g.ate.x) + Math.abs(heroi.y - g.ate.y) < 2 ? { x: centro, y: 0 } : ir(g.ate, heroi);
  }
  return PARADO;
}

/** Joga tudo até esta região, sempre com o tipo certo. O tempo devolvido é só o da última. */
export function jogarAte(regiao: IdRegiao, jogador: Jogador, semente: number, limiteMinutos = LIMITE): Resultado {
  const sorte = sorteFixa(semente);
  const mundo = criarMundo(0, sorte);
  for (let r = 1; r < regiao; r++) {
    jogar(mundo, r as IdRegiao, { ...jogador, teimoso: false }, sorte, LIMITE);
    Object.assign(mundo.heroi, { x: 62, y: 300, vida: mundo.heroi.atributos.vida, caido: 0 });
    entrarNaSala(mundo, `${r + 1}-1` as IdSala, sorte, []);
  }
  return jogar(mundo, regiao, jogador, sorte, limiteMinutos);
}

/** Vai até o Corujão pela viagem rápida: leva cerca de um minuto. */
function usarLivro(mundo: Mundo): void {
  if (mundo.tintaRara && mundo.livro !== 'restaurado') {
    mundo.livro = 'restaurado';
    mundo.jogado += 60;
  }
  if (mundo.forja.estado !== 'feita' && usarForja(mundo)) mundo.jogado += 60;
  for (const caminho of ['lamina', 'sangue', 'vento'] as const) aprender(mundo, caminho);
}

/** Arruma as armas como um jogador atento faria a cada cópia nova. */
function arrumarArmas(mundo: Mundo, jogador: Jogador): void {
  const { heroi } = mundo;
  for (const id of Object.keys(heroi.armas) as IdArma[]) evoluir(heroi, id);
  if (!jogador.teimoso) {
    melhorCombinacao(mundo);
    return;
  }
  const cortes = (Object.keys(heroi.armas) as IdArma[])
    .filter((id) => ARMAS[id].tipo === 'corte')
    .sort((a, b) => golpeDaArma(heroi, b) - golpeDaArma(heroi, a));
  heroi.espacos.forEach((e, i) => (e.arma = cortes[i] ?? null));
}

/** Um passo de quem só pensa em lutar e desviar. */
function lutar(mundo: Mundo, jogador: Jogador, sorte: () => number, desvia: Map<Inimigo, boolean>) {
  const aqui = inimigosAqui(mundo);
  for (const i of aqui) {
    if (i.estado !== 'preparar' || !i.golpeAvisado) desvia.delete(i);
    else if (!desvia.has(i)) desvia.set(i, sorte() < jogador.desvio);
  }
  const perigo = aqui.find((i) => desvia.get(i));
  const { heroi } = mundo;
  const alvo = aqui.filter((i) => i.estado !== 'morto').sort((a, b) => distancia(heroi, a) - distancia(heroi, b))[0];
  return atualizar(mundo, perigo ? fugir(mundo, perigo) : alvo && distancia(heroi, alvo) > 30 ? ir(heroi, alvo) : PARADO, PASSO, sorte);
}

/** Joga o jogo inteiro e devolve o mundo com a Torre aberta. */
export function jogarTudo(jogador: Jogador, semente: number, aoVencer?: (regiao: number, mundo: Mundo, resultado: Resultado) => void, ate = 6): Mundo {
  const sorte = sorteFixa(semente);
  const mundo = criarMundo(0, sorte);
  for (let r = 1; r <= ate; r++) {
    const resultado = jogar(mundo, r as IdRegiao, jogador, sorte, LIMITE);
    aoVencer?.(r, mundo, resultado);
    if (r < ate) {
      Object.assign(mundo.heroi, { x: 62, y: 300, vida: mundo.heroi.atributos.vida, caido: 0 });
      entrarNaSala(mundo, `${r + 1}-1` as IdSala, sorte, []);
    }
  }
  return mundo;
}

export function cacar(mundo: Mundo, dia: number, jogador: Jogador, semente: number): { etapas: number; caiu: boolean } {
  // O robô não espera o dia certo da semana.
  mundo.recordes[dia] ||= 1;
  const sorte = sorteFixa(semente);
  const desvia = new Map<Inimigo, boolean>();
  entrarNaCacada(mundo, dia, sorte, []);
  arrumarArmas(mundo, jogador);
  let caiu = false;
  for (;;) {
    for (const e of lutar(mundo, jogador, sorte, desvia)) {
      if (e.tipo === 'heroiCaiu') caiu = true;
      if (e.tipo === 'cacadaFim') return { etapas: e.etapas, caiu };
    }
  }
}

/** Sobe até o topo; ao cair duas vezes seguidas no mesmo andar, faz uma caçada para ficar mais forte. */
export function subirTorre(mundo: Mundo, jogador: Jogador, semente: number, limiteMinutos = 240): { minutos: number; quedas: number; cacadas: number; andar: number } {
  const sorte = sorteFixa(semente);
  const desvia = new Map<Inimigo, boolean>();
  const inicio = mundo.jogado;
  let quedas = 0;
  let seguidas = 0;
  let cacadas = 0;
  while (!torreVencida(mundo) && mundo.jogado - inicio < limiteMinutos * 60) {
    if (!mundo.arena) {
      if (mundo.heroi.caido > 0) {
        lutar(mundo, jogador, sorte, desvia);
        continue;
      }
      if (seguidas >= 2) {
        cacar(mundo, cacadas % 7, jogador, semente + cacadas);
        cacadas++;
        seguidas = 0;
        continue;
      }
      entrarNaTorre(mundo, sorte, []);
      arrumarArmas(mundo, jogador);
    }
    for (const e of lutar(mundo, jogador, sorte, desvia)) {
      if (e.tipo === 'heroiCaiu') {
        quedas++;
        seguidas++;
      }
      if (e.tipo === 'andarVencido') seguidas = 0;
      if (e.tipo === 'mudouSala') arrumarArmas(mundo, jogador);
    }
    usarLivro(mundo);
  }
  return { minutos: (mundo.jogado - inicio) / 60, quedas, cacadas, andar: mundo.torre.andar };
}

function jogar(mundo: Mundo, regiao: IdRegiao, jogador: Jogador, sorte: () => number, limiteMinutos: number): Resultado {
  const inicio = mundo.jogado;
  const [primeiraSala, , ultimaSala, salaDoChefe] = ORDEM_SALAS.filter((id) => SALAS[id].regiao === regiao);
  let quedas = 0;
  let tentativas = 0;
  let primeira = 0;
  let voltas = 0;
  let venceu = false;
  let indoAoChefe = false;
  let chegou = 0;
  let lutaFinal = 0;
  let sentido: 1 | -1 = 1;
  const desvia = new Map<Inimigo, boolean>();

  arrumarArmas(mundo, jogador);
  while (mundo.jogado - inicio < limiteMinutos * 60 && !venceu) {
    const { heroi } = mundo;
    const aqui = inimigosAqui(mundo);
    for (const i of aqui) {
      if (i.estado !== 'preparar' || !i.golpeAvisado) desvia.delete(i);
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
      if (sala === primeiraSala && sentido === -1) {
        voltas++;
        sentido = 1;
      }
      if (sala === ultimaSala && sentido === 1 && !indoAoChefe) {
        voltas++;
        // Ninguém abandona uma caçada no meio: ela também vale para a forja.
        const cacando = [mundo.lobos, mundo.sombras].some((c) => c.estado === 'ativa' || c.estado === 'pronta');
        if (voltas >= jogador.voltas && !cacando) indoAoChefe = true;
        else sentido = -1;
      }
      const { passagens, pessoas } = salaAtual(mundo);
      const pessoa = pessoas?.find((p) => p.id !== 'corujao' && p.id !== 'tomo' && temNovidade(mundo, p.id));
      const { estado, acesos } = mundo.luzes;
      const lampiao = estado === 'ativa' && LAMPIOES.find((l, i) => l.sala === sala && !acesos.includes(i));
      if (pessoa) direcao = ir(heroi, pessoa);
      else if (lampiao) direcao = ir(heroi, lampiao);
      else {
        // Só o caminho principal, que vai pelos lados.
        const lados = passagens.filter((p) => !p.vertical);
        // Se um desvio o jogou num ramal, volta para o caminho.
        const volta = SALAS[sala].noMapa && (passagens.find((p) => p.para && !SALAS[p.para.sala].noMapa) ?? passagens[0]);
        direcao = ir(heroi, volta || (sentido === 1 ? lados[lados.length - 1] : lados[0]));
      }
    }

    const eventos = atualizar(mundo, direcao, PASSO, sorte);
    // Medido antes de contar o tempo das idas ao Corujão e à forja.
    const { jogado } = mundo;
    for (const e of eventos) {
      if (e.tipo === 'heroiCaiu') {
        quedas++;
        // Caiu no chefe: junta mais força antes de tentar de novo.
        if (mundo.sala === salaDoChefe) voltas = jogador.voltas - 6;
        indoAoChefe = false;
        sentido = 1;
      }
      if (e.tipo === 'mudouSala' && e.sala === salaDoChefe) {
        tentativas++;
        chegou = mundo.jogado;
        primeira ||= (mundo.jogado - inicio) / 60;
      }
      if (e.tipo === 'chefeVencido') {
        venceu = true;
        lutaFinal = jogado - chegou;
      }
      if (e.tipo === 'mudouSala' || (e.tipo === 'morte' && e.arma)) {
        arrumarArmas(mundo, jogador);
        usarLivro(mundo);
      }
    }
  }
  const { heroi } = mundo;
  return {
    minutos: (mundo.jogado - inicio) / 60,
    quedas,
    tentativas,
    minutosPrimeiraTentativa: primeira,
    copias: Object.values(heroi.armas).reduce((soma, n) => soma + n, 0),
    estrelas: Object.values(heroi.estrelas).reduce((soma, n) => soma + n, 0),
    golpe: Math.max(...heroi.espacos.map((e) => (e.arma ? golpeDaArma(heroi, e.arma) : 0))),
    perfuracao: heroi.atributos.dano.perfuracao,
    vida: heroi.atributos.vida,
    defesa: heroi.atributos.defesa.corte,
    venceu,
    tinta: mundo.tinta,
    tecnicas: Object.values(heroi.tecnicas).reduce((soma, n) => soma + n, 0),
    lobos: mundo.lobos.vencidos,
    sombras: mundo.sombras.vencidos,
    luzes: mundo.luzes.acesos.length,
    lutaFinal,
  };
}

/**
 * Luta com o chefe desta região sem treinar nela, evitando todo especial.
 * Correndo em volta da sala o tempo todo, mede se dá para vencer só fugindo.
 */
export function enfrentarSemTreino(de: Mundo, regiao: IdRegiao, correndo: boolean, semente: number): { venceu: boolean; segundos: number; faltou: number } {
  const mundo = structuredClone(de);
  const sorte = sorteFixa(semente);
  const jogador: Jogador = { desvio: 1, voltas: 0 };
  const desvia = new Map<Inimigo, boolean>();
  mundo.chefesVencidos = mundo.chefesVencidos.slice(0, regiao - 1);
  Object.assign(mundo.heroi, { x: 180, y: 300, vida: mundo.heroi.atributos.vida, caido: 0 });
  entrarNaSala(mundo, `${regiao}-4` as IdSala, sorte, []);
  arrumarArmas(mundo, jogador);
  const chefe = inimigosAqui(mundo).find((i) => i.classe === 'chefe')!;
  const inicio = mundo.jogado;
  while (mundo.jogado - inicio < 600) {
    const angulo = mundo.jogado * 1.6;
    const roda = { x: salaAtual(mundo).largura / 2 + Math.cos(angulo) * 130, y: 300 + Math.sin(angulo) * 80 };
    const { vida } = chefe;
    const eventos = correndo && !chefe.golpeAvisado ? atualizar(mundo, ir(mundo.heroi, roda), PASSO, sorte) : lutar(mundo, jogador, sorte, desvia);
    const segundos = mundo.jogado - inicio;
    if (eventos.some((e) => e.tipo === 'chefeVencido')) return { venceu: true, segundos, faltou: 0 };
    if (eventos.some((e) => e.tipo === 'heroiCaiu')) return { venceu: false, segundos, faltou: vida / chefe.vidaMaxima };
  }
  return { venceu: false, segundos: 600, faltou: chefe.vida / chefe.vidaMaxima };
}
