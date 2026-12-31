/** Partidas prontas do modo de teste: cada uma começa em um ponto do jogo, com um herói forte. */
import { ARMAS, type IdArma } from '../dados/armas';
import { ATRIBUTOS_INICIAIS } from '../dados/balanceamento';
import { TORRE } from '../dados/arenas';
import { MARCOS } from '../dados/marcos';
import { MATERIAIS, RASTROS } from '../dados/missoes';
import { PECAS, type IdPeca } from '../dados/pecas';
import { LAMPIOES, ORDEM_SALAS, REGIOES, SALAS, type IdRegiao, type IdSala } from '../dados/regioes';
import type { Atributos } from '../dados/tipos';
import { melhorCombinacao } from './armas';
import { criarMundo, espacoCom } from './estado';
import { vidaMaxima } from './livro';
import { empunharAlvorada, temMaterial } from './missoes';
import { guardar, type Salvamento } from './salvar';

export type PontoDeTeste =
  | { onde: 'regiao' | 'chefe'; regiao: 1 | 2 | 3 | 4 | 5 | 6 }
  | { onde: 'espadas' | 'forja' | 'torre' | 'escada' | 'rubro' | 'cacada' };

const NUMEROS = [1, 2, 3, 4, 5, 6] as const;

export const PONTOS_DE_TESTE: Record<string, [string, PontoDeTeste][]> = {
  'Espadas e armaduras': [['Todas as espadas e armaduras', { onde: 'espadas' }]],
  'Fim do jogo': [
    ['Forja: falta entregar', { onde: 'forja' }],
    ['Torre: primeiro andar', { onde: 'torre' }],
    ['Torre: escada trancada', { onde: 'escada' }],
    ['Rubro, no topo', { onde: 'rubro' }],
  ],
  Caçadas: [
    ['Caçada Sombria: todos os chefes', { onde: 'cacada' }],
    [`Kiba: ${RASTROS.lobos.titulo}`, { onde: 'regiao', regiao: 3 }],
    [`Kiba: ${RASTROS.sombras.titulo}`, { onde: 'regiao', regiao: 4 }],
  ],
  Regiões: NUMEROS.map((regiao) => [`${regiao}. ${REGIOES[regiao].nome}`, { onde: 'regiao', regiao }]),
  Chefes: NUMEROS.map((regiao) => [`Chefe da Região ${regiao}`, { onde: 'chefe', regiao }]),
};

/** Aguenta mais que o normal, mas bate igual: assim o ritmo da luta é o de verdade. */
const FOLGA = 2;

/** Armas que se juntam em cada região. */
const ARMAS_DA_REGIAO: Partial<Record<IdArma, number>>[] = [
  { laminaCurvaComum: 11, espadaRetaComum: 1 },
  { espadaRetaComum: 8, laminaCurvaIncomum: 4, espadaRetaIncomum: 12, espadaLargaIncomum: 1 },
  { laminaCurvaIncomum: 7, espadaLargaIncomum: 26, laminaCurvaRara: 1 },
  { espadaRetaIncomum: 7, laminaCurvaRara: 28, espadaRetaRara: 8 },
  { espadaRetaRara: 29, espadaRetaEpica: 9, laminaCurvaEpica: 1 },
  { laminaCurvaEpica: 33, espadaLargaEpica: 1 },
];
const PECAS_DA_REGIAO: Partial<Record<IdPeca, number>>[] = [
  {}, {}, {}, { chapeuPalha: 1 }, { chapeuPalha: 10, elmoSeda: 9, coleteCouro: 1 }, { coleteCouro: 14, elmoMare: 14, couracaBrasa: 14, couracaCasco: 1 },
];

function atributosDe(nivel: number): Atributos {
  const { vida, regeneracao, dano, defesa } = MARCOS[nivel];
  return {
    vida: vida * FOLGA,
    regeneracao: regeneracao * FOLGA,
    dano: { ...dano },
    defesa: { corte: defesa.corte * FOLGA, perfuracao: defesa.perfuracao * FOLGA, impacto: defesa.impacto * FOLGA },
  };
}

/** Entre a força de quem chega à região e a de quem sai dela. */
function noCaminho(regiao: IdRegiao): Atributos {
  if (regiao === 1) return structuredClone(ATRIBUTOS_INICIAIS);
  const [antes, depois] = [atributosDe(regiao - 2), atributosDe(regiao - 1)];
  const meio = (a: number, b: number) => Math.round(Math.sqrt(Math.max(1, a) * Math.max(1, b)));
  const porTipo = (qual: 'dano' | 'defesa') => ({
    corte: meio(antes[qual].corte, depois[qual].corte),
    perfuracao: meio(antes[qual].perfuracao, depois[qual].perfuracao),
    impacto: meio(antes[qual].impacto, depois[qual].impacto),
  });
  return {
    vida: meio(antes.vida, depois.vida),
    regeneracao: meio(antes.regeneracao, depois.regeneracao),
    dano: porTipo('dano'),
    defesa: porTipo('defesa'),
  };
}

export function criarTeste(ponto: PontoDeTeste, agora: number): Salvamento {
  const mundo = criarMundo(agora, Math.random);
  const { heroi } = mundo;
  const noFim = !('regiao' in ponto);
  const regiao: IdRegiao = noFim ? 6 : ponto.regiao;
  const vencidas = noFim ? 6 : regiao - 1;
  const noTopo = ponto.onde === 'escada' || ponto.onde === 'rubro';

  mundo.jogado = 1;
  mundo.chefesVencidos = TORRE.chefes.slice(0, vencidas);
  mundo.salasVisitadas = ORDEM_SALAS.filter((s) => SALAS[s].regiao < regiao || (SALAS[s].regiao === regiao && (ponto.onde !== 'regiao' || s.endsWith('-1'))));
  heroi.atributos = ponto.onde === 'regiao' ? noCaminho(regiao) : atributosDe(noTopo ? 6 : regiao - 1);
  // As míticas já derrubam tudo sozinhas: sem a força absorvida dá tempo de ver cada uma bater.
  if (ponto.onde === 'espadas') heroi.atributos.dano = { corte: 0, perfuracao: 0, impacto: 0 };

  for (const lote of ARMAS_DA_REGIAO.slice(0, Math.max(1, vencidas))) {
    for (const [id, n] of Object.entries(lote) as [IdArma, number][]) heroi.armas[id] = (heroi.armas[id] ?? 0) + n;
  }
  for (const lote of PECAS_DA_REGIAO.slice(0, vencidas)) {
    for (const [id, n] of Object.entries(lote) as [IdPeca, number][]) heroi.pecas[id] = (heroi.pecas[id] ?? 0) + n;
  }
  heroi.cabecaAberta = vencidas >= 4;
  heroi.corpoAberto = vencidas >= 5;

  if (vencidas >= 1) mundo.tomo = 'cacada';
  if (vencidas >= 4) Object.assign(mundo, { livro: 'restaurado', tintaRara: true });
  mundo.tinta = 150 * vencidas;
  if (vencidas >= 3) mundo.lobos = { estado: 'feita', vencidos: RASTROS.lobos.etapas.length, sala: null };
  if (vencidas >= 4) mundo.sombras = { estado: 'feita', vencidos: RASTROS.sombras.etapas.length, sala: null };
  if (vencidas >= 6) mundo.luzes = { estado: 'feita', acesos: LAMPIOES.map((_, i) => i) };

  const todas = ponto.onde === 'espadas';
  if (todas) {
    for (const id of Object.keys(ARMAS) as IdArma[]) heroi.armas[id] ??= 1;
    for (const id of Object.keys(PECAS) as IdPeca[]) heroi.pecas[id] ??= 1;
  }
  const espacos = 1 + [vencidas >= 1, vencidas >= 3, vencidas >= 6, todas].filter(Boolean).length;
  heroi.espacos = Array.from({ length: espacos }, () => espacoCom(null));

  const conseguidos = MATERIAIS.map((m) => m.id).filter((id) => temMaterial(mundo, id));
  if (vencidas >= 1) mundo.forja = { estado: 'ativa', entregues: conseguidos };
  // Na forja, os dois últimos ainda estão na mochila; na escada trancada, só o último.
  if (ponto.onde === 'forja') mundo.forja.entregues = conseguidos.slice(0, 3);
  if (ponto.onde === 'escada') mundo.forja.entregues = conseguidos.slice(0, 4);
  if (ponto.onde === 'cacada') mundo.recordes.fill(1);
  if (ponto.onde === 'rubro' || ponto.onde === 'torre' || ponto.onde === 'cacada') {
    mundo.forja.estado = 'feita';
  }
  if (noTopo) {
    mundo.torre = { andar: TORRE.andares - 1, vista: true };
    heroi.pecas.elmoLua = 1;
    Object.assign(heroi.armas, { espadaLargaEpica: 80, espadaLargaLendaria: 2, espadaRetaLendaria: 2, laminaCurvaLendaria: 1 });
    heroi.tecnicas = { lamina: 5, sangue: 5, vento: 5 };
  }

  const [sala, x, y] = lugarDe(ponto);
  Object.assign(mundo, { sala });
  Object.assign(heroi, { x, y });
  melhorCombinacao(mundo);
  if (mundo.forja.estado === 'feita') empunharAlvorada(heroi);
  heroi.vida = vidaMaxima(heroi);
  return guardar(mundo, true);
}

function lugarDe(ponto: PontoDeTeste): [IdSala, number, number] {
  if (ponto.onde === 'regiao') return [`${ponto.regiao}-1`, 90, 310];
  if (ponto.onde === 'espadas') return ['6-1', 90, 310];
  if (ponto.onde === 'chefe') {
    const sala: IdSala = `${ponto.regiao}-3`;
    return [sala, SALAS[sala].largura - 80, 300];
  }
  return ponto.onde === 'forja' || ponto.onde === 'cacada' ? ['1-2', 190, 300] : ['1-3', 190, 300];
}
