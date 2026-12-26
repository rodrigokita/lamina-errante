/** Pessoas do mundo, as caçadas aos lobos, a forja, as luzes do mangue e o conserto do Livro das Técnicas. */
import { TORRE } from '../dados/arenas';
import { ehLobo, INIMIGOS } from '../dados/inimigos';
import { ARMA_DA_FORJA, IDS_DOS_RASTROS, MATERIAIS, RASTROS, type IdMaterial, type IdRastro } from '../dados/missoes';
import { LAMPIOES, type IdPessoa, type IdSala } from '../dados/regioes';
import { absorver } from './absorcao';
import { cacadaAberta, topoTrancado, torreAberta, torreVencida } from './arena';
import { abrirEspaco, ganharCopia } from './armas';
import { distancia } from './espaco';
import { criarInimigo, inimigosAqui, regiaoDaSala, salaAtual, type Evento, type Heroi, type Mundo, type Sorte } from './estado';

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
  | 'sombrasAntes' | 'sombrasNova' | 'sombrasAtiva' | 'sombrasPronta' | 'sombrasFeita'
  | 'forjaNova' | 'forjaEntrega' | 'forjaPronta' | 'tomoEscolha'
  | 'livroNovo' | 'livroApagado' | 'livroRestaurado' | 'livroAberto'
  | 'torreNova' | 'torre' | 'torreTrancada' | 'torreVencida'
  | 'tomoNova' | 'tomoConselho' | 'cacadaNova' | 'cacada'
  | 'luzesNova' | 'luzesAtiva' | 'luzesPronta' | 'luzesFeita';

function conversar(mundo: Mundo, quem: IdPessoa, sorte: Sorte): Assunto {
  if (quem === 'kiba') return falarComKiba(mundo, sorte);
  if (quem === 'tomo') return falarComTomo(mundo);
  if (quem === 'umi') return falarComUmi(mundo);
  if (mundo.tintaRara && mundo.livro !== 'restaurado') {
    mundo.livro = 'restaurado';
    return 'livroRestaurado';
  }
  if (torreAberta(mundo) && mundo.livro !== 'desconhecido') {
    if (torreVencida(mundo)) return 'torreVencida';
    if (topoTrancado(mundo)) return 'torreTrancada';
    const { vista } = mundo.torre;
    mundo.torre.vista = true;
    return vista ? 'torre' : 'torreNova';
  }
  if (mundo.livro === 'restaurado') return 'livroAberto';
  const novo = mundo.livro === 'desconhecido';
  mundo.livro = 'apagado';
  return novo ? 'livroNovo' : 'livroApagado';
}

function falarComKiba(mundo: Mundo, sorte: Sorte): Assunto {
  const rastro = rastroDaqui(mundo);
  const caca = mundo[rastro];
  // A caçada da sombra só começa depois da outra.
  if (rastro === 'sombras' && mundo.lobos.estado !== 'feita') return 'sombrasAntes';
  switch (caca.estado) {
    case 'nova':
      caca.estado = 'ativa';
      soltarLobo(mundo, rastro, sorte);
      return `${rastro}Nova`;
    case 'ativa':
      return `${rastro}Ativa`;
    case 'pronta':
      caca.estado = 'feita';
      if (rastro === 'lobos') abrirEspaco(mundo);
      return `${rastro}Pronta`;
    case 'feita':
      return `${rastro}Feita`;
  }
}

function falarComTomo(mundo: Mundo): Assunto {
  const antes = mundo.tomo;
  if (cacadaAberta(mundo)) {
    mundo.tomo = 'cacada';
    if (antes !== 'cacada') return 'cacadaNova';
    return usarForja(mundo) ?? (mundo.forja.estado === 'feita' ? 'cacada' : 'tomoEscolha');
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
function soltarLobo(mundo: Mundo, rastro: IdRastro, sorte: Sorte): void {
  const opcoes = RASTROS[rastro].salas.filter((s) => s !== mundo.sala);
  mundo[rastro].sala = opcoes[Math.floor(sorte() * opcoes.length)];
  porLobo(mundo, rastro, sorte);
}

/** Também usada ao abrir um progresso com a caçada no meio. */
export function porLobo(mundo: Mundo, rastro: IdRastro, sorte: Sorte): void {
  const { sala, vencidos } = mundo[rastro];
  if (!sala) return;
  const { especie } = RASTROS[rastro].etapas[vencidos];
  const lugar = { especie, x: Math.round(mundo.salas[sala].largura * 0.56), y: 300 };
  mundo.inimigos[sala] = mundo.inimigos[sala].filter((i) => !ehLobo(i.especie));
  mundo.inimigos[sala].push(criarInimigo(`${rastro}${vencidos}`, lugar, regiaoDaSala(mundo, sala), sorte));
}

/** O lobo caiu na sala em que o herói está. */
export function loboVencido(mundo: Mundo, sorte: Sorte, eventos: Evento[]): void {
  const rastro = rastroDaqui(mundo);
  const caca = mundo[rastro];
  const { etapas } = RASTROS[rastro];
  const { premio } = etapas[caca.vencidos];
  const { heroi } = mundo;
  heroi.atributos = absorver(heroi.atributos, premio);
  if (premio.atributo === 'vida') heroi.vida += premio.valor;
  caca.vencidos++;
  if (caca.vencidos < etapas.length) {
    soltarLobo(mundo, rastro, sorte);
  } else {
    caca.sala = null;
    caca.estado = 'pronta';
  }
  eventos.push({ tipo: 'loboVencido', rastro, vencidos: caca.vencidos, premio });
}

function rastroDaqui(mundo: Mundo): IdRastro {
  return mundo.salas[mundo.sala].regiao === RASTROS.sombras.regiao ? 'sombras' : 'lobos';
}

export function temMaterial(mundo: Mundo, id: IdMaterial): boolean {
  switch (id) {
    case 'casca':
      return mundo.chefesVencidos.includes('brejeiro');
    case 'dente':
      return mundo.lobos.estado === 'feita';
    case 'presa':
      return mundo.sombras.estado === 'feita';
    case 'carvao':
      return mundo.chefesVencidos.includes('ogro');
    case 'oleo':
      return mundo.luzes.estado === 'feita';
  }
}

/** Sala em que se consegue o material agora, ou nulo se a região ainda não abriu. */
export function ondeEstaMaterial(mundo: Mundo, id: IdMaterial): IdSala | null {
  const { regiao } = MATERIAIS.find((m) => m.id === id)!;
  if (!mundo.salasVisitadas.some((s) => mundo.salas[s].regiao === regiao)) return null;
  if (id === 'dente') return mundo.lobos.sala ?? RASTROS.lobos.kiba;
  if (id === 'presa') return mundo.sombras.sala ?? RASTROS.sombras.kiba;
  if (id === 'oleo') return lampiaoQueFalta(mundo) ?? '6-1';
  return id === 'casca' ? '2-4' : '5-4';
}

function lampiaoQueFalta({ luzes }: Mundo): IdSala | null {
  if (luzes.estado !== 'ativa') return null;
  return LAMPIOES.find((_, i) => !luzes.acesos.includes(i))?.sala ?? null;
}

const paraEntregar = (mundo: Mundo) =>
  MATERIAIS.map((m) => m.id).filter((id) => temMaterial(mundo, id) && !mundo.forja.entregues.includes(id));

/** A lâmina nova já vai para as costas, no lugar da última que não estiver presa. */
export function empunharAlvorada(heroi: Heroi): void {
  ganharCopia(heroi, ARMA_DA_FORJA);
  if (heroi.espacos.some((e) => e.arma === ARMA_DA_FORJA)) return;
  const lugar = heroi.espacos.filter((e) => !e.fixo).at(-1);
  if (lugar) lugar.arma = ARMA_DA_FORJA;
}

/** Entrega tudo que já conseguiu. Com os cinco, a lâmina sai na hora: aqui ninguém espera duas horas. */
export function usarForja(mundo: Mundo): 'forjaNova' | 'forjaEntrega' | 'forjaPronta' | null {
  const { forja } = mundo;
  if (forja.estado === 'feita') return null;
  const nova = forja.estado === 'nova';
  const novos = paraEntregar(mundo);
  forja.estado = 'ativa';
  forja.entregues.push(...novos);
  if (forja.entregues.length === MATERIAIS.length) {
    forja.estado = 'feita';
    empunharAlvorada(mundo.heroi);
    return 'forjaPronta';
  }
  return nova ? 'forjaNova' : novos.length ? 'forjaEntrega' : null;
}

export interface Objetivo {
  texto: string;
  sala: IdSala;
}

/** O que aparece embaixo do minimapa. */
export function objetivos(mundo: Mundo): Objetivo[] {
  const { livro, tintaRara, luzes, torre } = mundo;
  const lista: Objetivo[] = [];
  for (const rastro of IDS_DOS_RASTROS) {
    const { estado, vencidos, sala } = mundo[rastro];
    const { kiba, etapas } = RASTROS[rastro];
    if (sala) lista.push({ texto: `Lobo ${vencidos + 1} de ${etapas.length}: ${sala}`, sala });
    if (estado === 'pronta') lista.push({ texto: `Fale com Kiba: ${kiba}`, sala: kiba });
  }
  if (tintaRara && livro !== 'restaurado') lista.push({ texto: 'Leve a Tinta Rara: 1-3', sala: '1-3' });
  if (luzes.estado === 'ativa') {
    const falta = LAMPIOES.findIndex((_, i) => !luzes.acesos.includes(i));
    lista.push({ texto: `Lampiões ${luzes.acesos.length} de ${LAMPIOES.length}: ${LAMPIOES[falta].sala}`, sala: LAMPIOES[falta].sala });
  }
  if (luzes.estado === 'pronta') lista.push({ texto: 'Fale com Umi: 6-1', sala: '6-1' });
  if (cacadaAberta(mundo) && temNovidade(mundo, 'tomo')) {
    const levar = mundo.forja.estado === 'ativa';
    lista.push({ texto: `${levar ? 'Leve à' : 'Fale com'} Dona Tomo: 1-2`, sala: '1-2' });
  }
  if (torreAberta(mundo) && topoTrancado(mundo)) {
    const falta = MATERIAIS.map((m) => m.id).filter((id) => !temMaterial(mundo, id));
    const sala = falta.length ? ondeEstaMaterial(mundo, falta[0]) : null;
    if (sala) lista.push({ texto: `Forja: ${falta.length === 1 ? 'falta 1' : `faltam ${falta.length}`}`, sala });
  }
  if (torreAberta(mundo) && !torreVencida(mundo) && !topoTrancado(mundo)) lista.push({ texto: `Torre ${torre.andar} de ${TORRE.andares}: 1-3`, sala: '1-3' });
  return lista;
}

/** A pessoa tem novidade: mostra o "!" sobre ela. */
export function temNovidade(mundo: Mundo, quem: IdPessoa): boolean {
  if (quem === 'kiba') {
    const rastro = rastroDaqui(mundo);
    if (rastro === 'sombras' && mundo.lobos.estado !== 'feita') return false;
    return mundo[rastro].estado === 'nova' || mundo[rastro].estado === 'pronta';
  }
  if (quem === 'tomo') {
    if (!cacadaAberta(mundo)) return mundo.tomo === 'nova';
    return mundo.tomo !== 'cacada' || mundo.forja.estado === 'nova' || paraEntregar(mundo).length > 0;
  }
  if (quem === 'umi') return mundo.luzes.estado === 'nova' || mundo.luzes.estado === 'pronta';
  if (torreAberta(mundo) && !mundo.torre.vista) return true;
  return mundo.livro === 'desconhecido' || (mundo.tintaRara && mundo.livro !== 'restaurado');
}
