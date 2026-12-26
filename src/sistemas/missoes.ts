/** Pessoas do mundo, a caçada aos lobos e o conserto do Livro das Técnicas. */
import { SALAS_DOS_LOBOS, TOTAL_DE_LOBOS, type IdPessoa, type IdSala } from '../dados/regioes';
import { abrirEspaco } from './armas';
import { distancia } from './espaco';
import { criarInimigo, regiaoDaSala, salaAtual, type Evento, type Mundo, type Sorte } from './estado';

const ALCANCE_DA_CONVERSA = 50;

/** Conversa ao chegar perto; só repete depois de se afastar. */
export function verPessoas(mundo: Mundo, sorte: Sorte, eventos: Evento[]): void {
  const pessoa = salaAtual(mundo).pessoas?.find((p) => distancia(mundo.heroi, p) <= ALCANCE_DA_CONVERSA);
  if (mundo.pertoDe === (pessoa?.id ?? null)) return;
  mundo.pertoDe = pessoa?.id ?? null;
  if (pessoa) eventos.push({ tipo: 'conversou', assunto: conversar(mundo, pessoa.id, sorte) });
}

export type Assunto =
  | 'lobosNova' | 'lobosAtiva' | 'lobosPronta' | 'lobosFeita'
  | 'livroNovo' | 'livroApagado' | 'livroRestaurado' | 'livroAberto';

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
  if (mundo.livro === 'restaurado') return 'livroAberto';
  if (mundo.tintaRara) {
    mundo.livro = 'restaurado';
    return 'livroRestaurado';
  }
  const novo = mundo.livro === 'desconhecido';
  mundo.livro = 'apagado';
  return novo ? 'livroNovo' : 'livroApagado';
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
export function objetivos({ lobos, livro, tintaRara }: Mundo): Objetivo[] {
  const lista: Objetivo[] = [];
  if (lobos.sala) lista.push({ texto: `Lobo ${lobos.vencidos + 1} de ${TOTAL_DE_LOBOS}: ${lobos.sala}`, sala: lobos.sala });
  if (lobos.estado === 'pronta') lista.push({ texto: 'Fale com Kiba: 3-1', sala: '3-1' });
  if (tintaRara && livro !== 'restaurado') lista.push({ texto: 'Leve a Tinta Rara: 1-3', sala: '1-3' });
  return lista;
}

/** A pessoa tem novidade: mostra o "!" sobre ela. */
export function temNovidade(mundo: Mundo, quem: IdPessoa): boolean {
  if (quem === 'kiba') return mundo.lobos.estado === 'nova' || mundo.lobos.estado === 'pronta';
  return mundo.livro === 'desconhecido' || (mundo.tintaRara && mundo.livro !== 'restaurado');
}
