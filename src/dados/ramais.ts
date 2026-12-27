/** Salas fora do caminho principal: atalhos, desvios e becos com baú. */
import type { IdArma } from './armas';
import type { IdInimigo } from './inimigos';
import type { DadosSala, IdSala, LugarInimigo, Passagem } from './regioes';

type Regiao = 1 | 2 | 3 | 4 | 5 | 6;
type IdRamal = `${Regiao}-${5 | 6}`;

/** Quem mora nos ramais de cada região. `forte` guarda o baú. */
const GENTE: Record<Regiao, { planta: IdInimigo; perto: IdInimigo; outro: IdInimigo; armado: IdInimigo; arma: IdArma; forte: IdInimigo }> = {
  1: { planta: 'planta', perto: 'espadachim', outro: 'espadachim', armado: 'armado', arma: 'laminaCurvaComum', forte: 'elite' },
  2: { planta: 'junco', perto: 'ceifeiro', outro: 'lanceiro', armado: 'batedor', arma: 'espadaRetaIncomum', forte: 'couracado' },
  3: { planta: 'cardo', perto: 'sentinela', outro: 'arqueiro', armado: 'sentinelaArmada', arma: 'espadaLargaIncomum', forte: 'monge' },
  4: { planta: 'cogumelo', perto: 'maceiro', outro: 'vulto', armado: 'vultoArmado', arma: 'laminaCurvaRara', forte: 'guardaLua' },
  5: { planta: 'brasa', perto: 'foguista', outro: 'cinzento', armado: 'foguistaArmado', arma: 'espadaRetaRara', forte: 'caldeireiro' },
  6: { planta: 'lotus', perto: 'pescador', outro: 'zarabatana', armado: 'pescadorArmado', arma: 'laminaCurvaEpica', forte: 'afogado' },
};

const LARGURA_DO_ATALHO = 700;
const LARGURA_DO_BECO = 580;

interface Ramal {
  tipo: 'atalho' | 'beco';
  /** No mapa fica em cima (-1) ou embaixo (1) desta sala do caminho principal. */
  linha: -1 | 1;
  junto: IdSala;
  /** Vira a sala do avesso, da direita para a esquerda. */
  avesso?: boolean;
  bau?: { arma: IdArma; copias: number };
}

const RAMAIS: Record<IdRamal, Ramal> = {
  '1-5': { tipo: 'atalho', linha: -1, junto: '1-2' },
  '1-6': { tipo: 'beco', linha: 1, junto: '1-2', bau: { arma: 'laminaCurvaComum', copias: 5 } },
  '2-5': { tipo: 'atalho', linha: 1, junto: '2-2' },
  '2-6': { tipo: 'beco', linha: -1, junto: '2-3', bau: { arma: 'laminaCurvaIncomum', copias: 4 } },
  '3-5': { tipo: 'atalho', linha: -1, junto: '3-2' },
  '3-6': { tipo: 'beco', linha: -1, junto: '3-3', bau: { arma: 'espadaLargaIncomum', copias: 6 } },
  '4-5': { tipo: 'atalho', linha: -1, junto: '4-2' },
  '4-6': { tipo: 'beco', linha: 1, junto: '4-2', bau: { arma: 'laminaCurvaRara', copias: 4 } },
  '5-5': { tipo: 'atalho', linha: 1, junto: '5-2' },
  '5-6': { tipo: 'beco', linha: 1, junto: '5-1', avesso: true, bau: { arma: 'espadaRetaEpica', copias: 2 } },
  '6-5': { tipo: 'atalho', linha: 1, junto: '6-2' },
  '6-6': { tipo: 'beco', linha: -1, junto: '6-2', bau: { arma: 'laminaCurvaEpica', copias: 4 } },
};
/** Tinta que vem em todo baú. */
export const TINTA_DO_BAU = 40;

type Lado = 'norte' | 'sul' | 'leste' | 'oeste';
type Porta = [sala: IdSala, lado: Lado, x?: number];
/** Caminhos que não são da esquerda para a direita. Todos têm volta. */
const LIGACOES: [Porta, Porta][] = [
  [['1-1', 'norte', 540], ['1-5', 'sul', 120]],
  [['1-5', 'leste'], ['1-3', 'norte', 370]],
  [['1-2', 'sul', 110], ['1-6', 'norte', 90]],

  [['2-1', 'sul', 240], ['2-5', 'norte', 120]],
  [['2-5', 'leste'], ['2-3', 'sul', 620]],
  [['2-3', 'norte', 130], ['2-6', 'sul', 90]],

  [['3-2', 'norte', 140], ['3-5', 'sul', 120]],
  [['3-5', 'leste'], ['3-6', 'oeste']],
  [['3-6', 'sul', 480], ['3-3', 'norte', 130]],

  [['4-1', 'norte', 300], ['4-5', 'sul', 120]],
  [['4-5', 'leste'], ['4-3', 'norte', 140]],
  [['4-1', 'sul', 240], ['4-6', 'norte', 90]],
  [['4-6', 'norte', 490], ['4-2', 'sul', 690]],

  [['5-2', 'sul', 150], ['5-5', 'norte', 120]],
  [['5-5', 'oeste'], ['5-6', 'leste']],
  [['5-5', 'norte', 610], ['5-3', 'sul', 150]],

  [['6-1', 'sul', 260], ['6-5', 'norte', 120]],
  [['6-5', 'norte', 610], ['6-2', 'sul', 700]],
  [['6-5', 'leste'], ['6-3', 'sul', 150]],
  [['6-2', 'norte', 130], ['6-6', 'sul', 90]],
];

type Chao = Pick<DadosSala, 'altura' | 'chaoTopo' | 'chaoBase'>;

function gente(regiao: Regiao, tipo: Ramal['tipo']): LugarInimigo[] {
  const { planta, perto, outro, armado, arma, forte } = GENTE[regiao];
  if (tipo === 'beco') {
    return [
      { especie: planta, x: 150, y: 390 },
      { especie: planta, x: 185, y: 215 },
      { especie: planta, x: 330, y: 385 },
      { especie: perto, x: 265, y: 250, grupo: 'a' },
      { especie: outro, x: 275, y: 340, grupo: 'a' },
      { especie: forte, x: 385, y: 285, arma },
    ];
  }
  return [
    { especie: planta, x: 200, y: 215 },
    { especie: planta, x: 215, y: 390 },
    { especie: planta, x: 345, y: 205 },
    { especie: planta, x: 440, y: 395 },
    { especie: planta, x: 520, y: 390 },
    { especie: perto, x: 260, y: 285, grupo: 'a' },
    { especie: outro, x: 310, y: 355, grupo: 'a' },
    { especie: armado, x: 385, y: 270, arma },
    { especie: outro, x: 470, y: 330, grupo: 'b' },
    { especie: perto, x: 480, y: 235, grupo: 'b' },
  ];
}

/** As salas dos ramais, ainda sem passagens. */
export function salasDosRamais(chao: Chao): Record<IdRamal, DadosSala> {
  const salas = {} as Record<IdRamal, DadosSala>;
  for (const id of Object.keys(RAMAIS) as IdRamal[]) {
    const { tipo, linha, junto, avesso, bau } = RAMAIS[id];
    const regiao = Number(id[0]) as Regiao;
    const largura = tipo === 'atalho' ? LARGURA_DO_ATALHO : LARGURA_DO_BECO;
    const virar = (x: number) => (avesso ? largura - x : x);
    salas[id] = {
      ...chao,
      regiao,
      largura,
      passagens: [],
      inimigos: gente(regiao, tipo).map((i) => ({ ...i, x: virar(i.x) })),
      noMapa: { linha, junto },
      ...(bau ? { bau: { x: virar(450), y: 270, ...bau } } : {}),
    };
  }
  return salas;
}

/** Quanto a porta e o ponto de chegada ficam para dentro da sala. */
const BORDA = 20;
const CHEGADA = 62;

/** Põe em cada sala as passagens das ligações, sempre depois das do caminho principal. */
export function ligar(salas: Record<IdSala, DadosSala>): void {
  const porta = ([sala, lado, x = 0]: Porta): { onde: Omit<Passagem, 'para'>; chegada: { sala: IdSala; x: number; y: number } } => {
    const { largura, chaoTopo, chaoBase } = salas[sala];
    if (lado === 'norte') return { onde: { x, y: chaoTopo + 5, vertical: 'sobe' }, chegada: { sala, x, y: chaoTopo + 42 } };
    if (lado === 'sul') return { onde: { x, y: chaoBase - 4, vertical: 'desce' }, chegada: { sala, x, y: chaoBase - 42 } };
    const dentro = (d: number) => (lado === 'oeste' ? d : largura - d);
    return { onde: { x: dentro(BORDA), y: 300 }, chegada: { sala, x: dentro(CHEGADA), y: 300 } };
  };
  for (const [a, b] of LIGACOES) {
    const [de, para] = [porta(a), porta(b)];
    salas[a[0]].passagens.push({ ...de.onde, para: para.chegada });
    salas[b[0]].passagens.push({ ...para.onde, para: de.chegada });
  }
}
