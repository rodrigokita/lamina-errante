/** Pessoas do mundo, a caçada aos lobos, as luzes do mangue e o conserto do Livro das Técnicas. */
import { TORRE } from '../dados/arenas';
import { INIMIGOS } from '../dados/inimigos';
import { LAMPIOES, SALAS_DOS_LOBOS, TOTAL_DE_LOBOS, type IdPessoa, type IdSala } from '../dados/regioes';
import { cacadaAberta, torreAberta, torreVencida } from './arena';
import { abrirEspaco } from './armas';
import { distancia } from './espaco';
import { criarInimigo, inimigosAqui, regiaoDaSala, salaAtual, type Evento, type Mundo, type Sorte } from './estado';

const ALCANCE_DA_CONVERSA = 50;
const ALCANCE_DO_LAMPIAO = 44;
/** Com inimigo mais perto que isto do lampião, não dá para acender. */
const CERCO_DO_LAMPIAO = 125;

/** Conversa ao chegar perto; só repete depois de se afastar. */
export function verPessoas(mundo: Mundo, sorte: Sorte, eventos: Evento[]): void {
  const pessoa = salaAtual(mundo).pessoas?.find((p) => distancia(mundo.heroi, p) <= ALCANCE_DA_CONVERSA);
  if (mundo.pertoDe === (pessoa?.id ?? null)) return;
  mundo.pertoDe = pessoa?.id ?? null;
  if (pessoa) eventos.push({ tipo: 'conversou', assunto: conversar(mundo, pessoa.id, sorte) });
}

export type Assunto =
  | 'lobosNova' | 'lobosAtiva' | 'lobosPronta' | 'lobosFeita'
  | 'livroNovo' | 'livroApagado' | 'livroRestaurado' | 'livroAberto'
  | 'torreNova' | 'torre' | 'torreVencida'
  | 'tomoNova' | 'tomoConselho' | 'cacadaNova' | 'cacada'
  | 'luzesNova' | 'luzesAtiva' | 'luzesPronta' | 'luzesFeita';

function conversar(mundo: Mundo, quem: IdPessoa, sorte: Sorte): Assunto {
  const { lobos } = mundo;
  if (quem === 'kiba') {
    switch (lobos.estado) {
      case 'nova':
        lobos.estado = 'ativa';
        soltarLobo(mundo, sorte);
        return 'lobosNova';
      case 'ativa':
        return 'lobosAtiva';
      case 'pronta':
        lobos.estado = 'feita';
        abrirEspaco(mundo);
        return 'lobosPronta';
      case 'feita':
        return 'lobosFeita';
    }
  }
  if (quem === 'tomo') return falarComTomo(mundo);
  if (quem === 'umi') return falarComUmi(mundo);
  if (mundo.tintaRara && mundo.livro !== 'restaurado') {
    mundo.livro = 'restaurado';
    return 'livroRestaurado';
  }
  if (torreAberta(mundo) && mundo.livro !== 'desconhecido') {
    if (torreVencida(mundo)) return 'torreVencida';
    const { vista } = mundo.torre;
    mundo.torre.vista = true;
    return vista ? 'torre' : 'torreNova';
  }
  if (mundo.livro === 'restaurado') return 'livroAberto';
  const novo = mundo.livro === 'desconhecido';
  mundo.livro = 'apagado';
  return novo ? 'livroNovo' : 'livroApagado';
}

function falarComTomo(mundo: Mundo): Assunto {
  const antes = mundo.tomo;
  if (cacadaAberta(mundo)) {
    mundo.tomo = 'cacada';
    return antes === 'cacada' ? 'cacada' : 'cacadaNova';
  }
  mundo.tomo = 'ensinou';
  return antes === 'nova' ? 'tomoNova' : 'tomoConselho';
}

function falarComUmi(mundo: Mundo): Assunto {
  const { luzes } = mundo;
  switch (luzes.estado) {
    case 'nova':
      luzes.estado = 'ativa';
      return 'luzesNova';
    case 'ativa':
      return 'luzesAtiva';
    case 'pronta':
      luzes.estado = 'feita';
      abrirEspaco(mundo);
      return 'luzesPronta';
    case 'feita':
      return 'luzesFeita';
  }
}

/** Encostar no lampião acende, se não houver ninguém por perto para apagar. */
export function verLampioes(mundo: Mundo, eventos: Evento[]): void {
  const { luzes, heroi, sala } = mundo;
  if (luzes.estado !== 'ativa') return;
  LAMPIOES.forEach((lampiao, qual) => {
    if (lampiao.sala !== sala || luzes.acesos.includes(qual) || distancia(heroi, lampiao) > ALCANCE_DO_LAMPIAO) return;
    const cercado = inimigosAqui(mundo).some(
      (i) => i.estado !== 'morto' && INIMIGOS[i.especie].comportamento !== 'planta' && distancia(i, lampiao) < CERCO_DO_LAMPIAO,
    );
    if (cercado) return;
    luzes.acesos.push(qual);
    if (luzes.acesos.length === LAMPIOES.length) luzes.estado = 'pronta';
    eventos.push({ tipo: 'lampiaoAceso', qual, acesos: luzes.acesos.length });
  });
}

/** O próximo lobo aparece em outra sala, nunca na frente do herói. */
function soltarLobo(mundo: Mundo, sorte: Sorte): void {
  const opcoes = SALAS_DOS_LOBOS.filter((s) => s !== mundo.sala);
  mundo.lobos.sala = opcoes[Math.floor(sorte() * opcoes.length)];
  porLobo(mundo, sorte);
}

/** Também usada ao abrir um progresso com a caçada no meio. */
export function porLobo(mundo: Mundo, sorte: Sorte): void {
  const { sala, vencidos } = mundo.lobos;
  if (!sala) return;
  const lugar = { especie: 'lobo' as const, x: Math.round(mundo.salas[sala].largura * 0.56), y: 300 };
  mundo.inimigos[sala] = mundo.inimigos[sala].filter((i) => i.especie !== 'lobo');
  mundo.inimigos[sala].push(criarInimigo(`lobo${vencidos}`, lugar, regiaoDaSala(mundo, sala), sorte));
}

export function loboVencido(mundo: Mundo, sorte: Sorte, eventos: Evento[]): void {
  const { lobos } = mundo;
  lobos.vencidos++;
  if (lobos.vencidos < TOTAL_DE_LOBOS) {
    soltarLobo(mundo, sorte);
  } else {
    lobos.sala = null;
    lobos.estado = 'pronta';
  }
  eventos.push({ tipo: 'loboVencido', vencidos: lobos.vencidos });
}

export interface Objetivo {
  texto: string;
  sala: IdSala;
}

/** O que aparece embaixo do minimapa. */
export function objetivos(mundo: Mundo): Objetivo[] {
  const { lobos, livro, tintaRara, luzes, torre } = mundo;
  const lista: Objetivo[] = [];
  if (lobos.sala) lista.push({ texto: `Lobo ${lobos.vencidos + 1} de ${TOTAL_DE_LOBOS}: ${lobos.sala}`, sala: lobos.sala });
  if (lobos.estado === 'pronta') lista.push({ texto: 'Fale com Kiba: 3-1', sala: '3-1' });
  if (tintaRara && livro !== 'restaurado') lista.push({ texto: 'Leve a Tinta Rara: 1-3', sala: '1-3' });
  if (luzes.estado === 'ativa') {
    const falta = LAMPIOES.findIndex((_, i) => !luzes.acesos.includes(i));
    lista.push({ texto: `Lampiões ${luzes.acesos.length} de ${LAMPIOES.length}: ${LAMPIOES[falta].sala}`, sala: LAMPIOES[falta].sala });
  }
  if (luzes.estado === 'pronta') lista.push({ texto: 'Fale com Umi: 6-1', sala: '6-1' });
  if (torreAberta(mundo) && !torreVencida(mundo)) lista.push({ texto: `Torre ${torre.andar} de ${TORRE.andares}: 1-3`, sala: '1-3' });
  return lista;
}

/** A pessoa tem novidade: mostra o "!" sobre ela. */
export function temNovidade(mundo: Mundo, quem: IdPessoa): boolean {
  if (quem === 'kiba') return mundo.lobos.estado === 'nova' || mundo.lobos.estado === 'pronta';
  if (quem === 'tomo') return mundo.tomo === 'nova' || (cacadaAberta(mundo) && mundo.tomo !== 'cacada');
  if (quem === 'umi') return mundo.luzes.estado === 'nova' || mundo.luzes.estado === 'pronta';
  if (torreAberta(mundo) && !mundo.torre.vista) return true;
  return mundo.livro === 'desconhecido' || (mundo.tintaRara && mundo.livro !== 'restaurado');
}
