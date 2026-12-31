/** Ren e os espadachins: corpo articulado, desenhado pose por pose. */
import type Phaser from 'phaser';
import type { Ponto } from '../sistemas/espaco';
import { cabecaDeElmo, ELMO_LUA } from './elmos';
import { elmo, TRAJES, type IdCouraca, type IdElmo } from './armaduras';
import { RARIDADES } from '../dados/armas';
import { PECAS, type IdPeca } from '../dados/pecas';
import { ehLobo, type IdInimigo } from '../dados/inimigos';
import { lobo, QUADROS_DO_GALOPE } from './lobo';
import { entre } from './curva';
import { CHAO_POR_DESENHO, DESENHOS_DA_CORRIDA, passadaEm } from './passada';
import { CORTE_DE_ESPADACHIM } from './pegadas';
import { Folha, type Tons } from './pincel';

const L = 52;
const A = 48;
const CHAO = A - 2;
const MEIO = L / 2;

export const QUADROS = { parado: 8, andar: DESENHOS_DA_CORRIDA, atacar: 5, dano: 2, cair: 5 } as const;
/** Desenhos por segundo de quem respira parado. */
export const RITMO_PARADO = 7.5;

/** Corte dos inimigos: quanto dura cada pose e o ângulo da lâmina nela. */
const TEMPOS = [0.02, 0.035, 0.065, 0.14, 0.075];
export const GOLPE = CORTE_DE_ESPADACHIM.map(({ giro }, i) => ({ giro, tempo: TEMPOS[i] }));
export type Movimento = keyof typeof QUADROS;

export interface Pose {
  quadril: Ponto;
  pescoco: Ponto;
  /** Quanto a cabeça desce além do pescoço: ela chega um desenho depois do corpo. */
  cabeca: number;
  peTras: Ponto;
  peFrente: Ponto;
  /** Para onde a ponta do pé vira, em graus: 0 é para a frente, 90 para o chão. */
  giroTras: number;
  giroFrente: number;
  maoTras: Ponto;
  maoFrente: Ponto;
  /** 0 = pano caído; 1 = esticado para trás. */
  vento: number;
  onda: number;
  /** Pontas soltas do cachecol, do nó para fora. Sem isto o pano só segue o vento. */
  caudas?: Ponto[][];
}

interface Figurino {
  /** Desenho em letras ou, nos maiores, função que parte do pescoço. */
  cabeca: readonly string[] | ((f: Folha, x: number, y: number) => void);
  cores: Record<string, string>;
  /** Canto da cabeça em relação ao pescoço. */
  cabecaEm: Ponto;
  casaco: Tons;
  manga: Tons;
  gola: string;
  faixa: Tons;
  calca: Tons;
  canela: Tons;
  sapato: Tons;
  pele: Tons;
  /** Pano comprido no pescoço ou na testa. */
  pano: { tons: Tons; tamanho: number; altura: number } | null;
  gordo: number;
  folego: number;
  /** Tamanho em relação ao Ren. */
  tamanho?: number;
  capa?: Tons;
  placas?: { tons: Tons; friso: string };
  /** O que só ele leva nas costas ou na frente do corpo. */
  costas?: (f: Folha, x: number, y: number, k: number) => void;
  frente?: (f: Folha, x: number, y: number, k: number) => void;
  /** Só o Ren: peças que ele está vestindo e espaço no alto para o enfeite do elmo. */
  veste?: Veste;
  sobra?: number;
  /** Espaço a mais de cada lado, para o cachecol e as passadas largas. */
  beira?: number;
  /** Cabelo jogado para trás pelo vento, em dois desenhos que se revezam. */
  aoVento?: readonly (readonly string[])[];
}

export interface Veste {
  cabeca: IdPeca | null;
  corpo: IdPeca | null;
}

/** Halo da peça vestida: força e grossura. As mais raras ainda pulsam. */
const HALO = { comum: [0, 0], incomum: [0.35, 1], raro: [0.6, 1], epico: [0.75, 2], lendario: [0.85, 2], mitico: [1, 3] } as const;

/** Chão percorrido a cada desenho da corrida; menor que isso, o pé escorrega. */
export function chaoPorQuadro(quem: string): number {
  if (ehLobo(quem as IdInimigo)) return quem === 'loboAlfa' ? 8.2 : 6.4;
  const { folego, tamanho = 1 } = figurinoDe(quem);
  return CHAO_POR_DESENHO * folego * tamanho;
}

const noChao = ({ x, y }: Ponto): Ponto => ({ x: MEIO + x, y: CHAO + y });
const em = ([x, y]: readonly [number, number]): Ponto => noChao({ x, y });

/** Quanto o corpo e a cabeça descem em cada desenho da respiração: a cabeça vai um atrás. */
export const FOLEGO = { corpo: [0, 0, 1, 1, 1, 1, 0, 0], cabeca: [0, 0, 0, 1, 1, 1, 1, 0] } as const;

/** `folego` é o tamanho da passada: 1 corre, menos que isso anda. No golpe, `i` pode cair entre dois desenhos. */
export function pose(movimento: Movimento, i: number, folego: number): Pose {
  const base: Pose = {
    quadril: em([0, -16.5]),
    pescoco: em([0.5, -27.5]),
    cabeca: 0,
    peTras: em([-5, 0]),
    peFrente: em([4, 0]),
    giroTras: 0,
    giroFrente: 0,
    maoTras: em([6, -16]),
    maoFrente: em([-4, -15]),
    vento: 0.15,
    onda: (i / QUADROS[movimento]) * Math.PI * 2,
  };
  switch (movimento) {
    case 'parado': {
      const desce = FOLEGO.corpo[i % 8];
      const depois = FOLEGO.cabeca[i % 8];
      base.quadril.y += desce * 0.5;
      base.pescoco.y += desce;
      base.cabeca = depois - desce;
      base.maoFrente.y += depois;
      base.maoTras.y += depois;
      return base;
    }
    case 'andar': {
      const p = passadaEm(i, folego);
      return {
        ...base,
        quadril: noChao(p.quadril),
        pescoco: noChao(p.pescoco),
        peFrente: noChao(p.peFrente),
        peTras: noChao(p.peTras),
        giroFrente: p.giroFrente,
        giroTras: p.giroTras,
        maoFrente: noChao({ x: p.pescoco.x - 10, y: p.pescoco.y + 11.5 }),
        maoTras: noChao(p.soco),
        vento: 0.5 + folego * 0.4,
      };
    }
    case 'atacar': {
      if (!Number.isInteger(i)) return misturar(pose('atacar', Math.floor(i), folego), pose('atacar', Math.ceil(i), folego), i % 1);
      const g = CORTE_DE_ESPADACHIM[i];
      return {
        ...base,
        quadril: em(g.quadril),
        pescoco: em(g.pescoco),
        maoFrente: em(g.mao),
        maoTras: em(g.outra),
        peFrente: em([g.pes[0], 0]),
        peTras: em([g.pes[1], 0]),
        giroTras: g.pes[1] < -9 ? 24 : 0,
        vento: g.vento,
      };
    }
    case 'cair': {
      // Cambaleia e cai de joelhos; os dois últimos quadros são deitados, em `deitar`.
      const desce = [0, 5, 9, 9, 9][i];
      base.quadril = em([-1, -17 + desce]);
      base.pescoco = em([[-5, 1, 6, 6, 6][i], -27 + desce + [0, 0, 2, 2, 2][i]]);
      base.peTras.x -= [0, 3, 6, 6, 6][i];
      base.giroTras = [0, 20, 60, 60, 60][i];
      base.peFrente.x += 1;
      base.maoFrente = em([3, -14 + desce]);
      base.maoTras = em([6, -13 + desce]);
      return base;
    }
    case 'dano':
      base.quadril.x -= 1.5;
      base.pescoco = em([-4 + i, -27]);
      base.peFrente.x += 4;
      base.peTras.x -= 3;
      base.maoFrente = em([-8, -21]);
      base.maoTras = em([8, -23]);
      base.vento = 0.5;
      return base;
  }
}

/** De costas no chão: pernas juntas e braços largados. Desenhado em pé e virado por `deitar`. */
const DEITADO: Pose = { ...pose('parado', 0, 1), peTras: em([-3, -1]), peFrente: em([2, 0]), maoFrente: em([-6, -17]), maoTras: em([5, -13]) };

/** Pose no meio do caminho entre duas. */
export function misturar(a: Pose, b: Pose, t: number): Pose {
  const ponto = (p: Ponto, q: Ponto): Ponto => ({ x: entre(p.x, q.x, t), y: entre(p.y, q.y, t) });
  return {
    quadril: ponto(a.quadril, b.quadril),
    pescoco: ponto(a.pescoco, b.pescoco),
    cabeca: entre(a.cabeca, b.cabeca, t),
    giroTras: entre(a.giroTras, b.giroTras, t),
    giroFrente: entre(a.giroFrente, b.giroFrente, t),
    peTras: ponto(a.peTras, b.peTras),
    peFrente: ponto(a.peFrente, b.peFrente),
    maoTras: ponto(a.maoTras, b.maoTras),
    maoFrente: ponto(a.maoFrente, b.maoFrente),
    vento: entre(a.vento, b.vento, t),
    onda: entre(a.onda, b.onda, t),
  };
}

/** Joelho entre o quadril e o pé, dobrando para a frente. */
function dobra(de: Ponto, ate: Ponto, parte: number, sentido: number): Ponto {
  const dx = ate.x - de.x;
  const dy = ate.y - de.y;
  const d = Math.hypot(dx, dy) || 1;
  const fora = Math.sqrt(Math.max(0, parte * parte - (d / 2) ** 2)) * sentido;
  return { x: (de.x + ate.x) / 2 + (dy / d) * fora, y: (de.y + ate.y) / 2 - (dx / d) * fora };
}

const trajeDe = (r: Figurino) => (r.veste?.corpo ? TRAJES[r.veste.corpo as IdCouraca] : null);

/** Calça larga presa na canela e pé que vira: é o pé que diz se ele empurra, voa ou pousa. */
function perna(f: Folha, quadril: Ponto, pe: Ponto, giro: number, r: Figurino, k: number, escura: boolean): void {
  const calca = escura ? r.calca.slice(1) : r.calca;
  const rad = (giro * Math.PI) / 180;
  const ponta = { x: Math.cos(rad), y: Math.sin(rad) };
  // Do meio da sola para dentro da perna.
  const alto = { x: ponta.y, y: -ponta.x };
  const calcanhar = { x: pe.x - ponta.x * 2 * k + alto.x * k * 1.2, y: pe.y - ponta.y * 2 * k + alto.y * k * 1.2 };
  const tornozelo = { x: calcanhar.x + alto.x * 1.6 * k + ponta.x * 0.6 * k, y: calcanhar.y + alto.y * 1.6 * k + ponta.y * 0.6 * k };
  const joelho = dobra(quadril, tornozelo, 8 * k, 1);
  const barra = { x: entre(joelho.x, tornozelo.x, 0.42), y: entre(joelho.y, tornozelo.y, 0.42) };
  const dedos = { x: pe.x + ponta.x * 2.8 * k + alto.x * k, y: pe.y + ponta.y * 2.8 * k + alto.y * k };
  f.membro(barra.x, barra.y, tornozelo.x, tornozelo.y, 2.1 * k, 1.7 * k, escura ? r.canela.slice(1) : r.canela);
  f.membro(calcanhar.x, calcanhar.y, dedos.x, dedos.y, 1.6 * k, 1.1 * k, r.sapato);
  f.membro(joelho.x, joelho.y, barra.x, barra.y, 3.3 * k, 3 * k, calca);
  f.membro(quadril.x, quadril.y, joelho.x, joelho.y, 4.3 * k, 3.5 * k, calca);
  trajeDe(r)?.perna(f, quadril, joelho, tornozelo, { x: pe.x + alto.x, y: pe.y + alto.y }, dedos, escura);
}

function braco(f: Folha, ombro: Ponto, mao: Ponto, r: Figurino, k: number, escuro: boolean): void {
  const manga = escuro ? r.manga.slice(1) : r.manga;
  const cotovelo = dobra(ombro, mao, 6.6 * k, -1);
  const pele = escuro ? r.pele.slice(1) : r.pele;
  const punho = { x: entre(cotovelo.x, mao.x, 0.45), y: entre(cotovelo.y, mao.y, 0.45) };
  f.membro(punho.x, punho.y, mao.x, mao.y, 1.5 * k, 1.5 * k, pele);
  f.membro(mao.x, mao.y, mao.x, mao.y, 1.9 * k, 1.9 * k, pele);
  f.membro(cotovelo.x, cotovelo.y, punho.x, punho.y, 2.5 * k, 2.3 * k, manga);
  f.membro(ombro.x, ombro.y, cotovelo.x, cotovelo.y, 3.1 * k, 2.6 * k, manga);
  trajeDe(r)?.braco(f, cotovelo, mao, escuro);
}

/** Capa rasgada que abre para trás. */
function capa(f: Folha, x: number, y: number, p: Pose, tons: Tons, k: number): void {
  const alto = Math.round(25 * k);
  for (let j = 0; j < alto; j++) {
    const t = j / alto;
    const larga = (6 + t * 6) * k;
    const fundo = x - (2 + t * (3 + p.vento * 14)) * k + Math.sin(p.onda - t * 4) * t * 2 * k;
    const rasgo = t > 0.86 ? 1 : 0;
    for (let i = 0; i < larga * 1.4; i++) {
      if (rasgo && Math.sin(i * 1.3 + 2) > (1 - t) * 8) continue;
      const dobraPano = Math.sin(i / (2.1 * k) + t * 2 + p.onda * 0.5);
      f.ponto(fundo - larga * 0.6 + i, y + j, tons[dobraPano > 0.45 ? 0 : dobraPano > -0.35 ? 1 : 2]);
    }
  }
}

function pano(f: Folha, x: number, y: number, p: Pose, tons: Tons, tamanho: number): void {
  for (let fita = 1; fita >= 0; fita--) {
    let px = x;
    let py = y + fita * 2;
    const n = Math.round(tamanho * (fita ? 0.72 : 1));
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const balanco = Math.sin(p.onda - i * 0.55 + fita) * (0.25 + t * 0.75);
      px -= 0.35 + p.vento * 0.75;
      py += (1 - p.vento) * 0.85 + balanco * 0.55;
      const grossura = t > 0.85 ? 2 : 3;
      const dobraPano = Math.sin(p.onda - i * 0.55 + fita);
      for (let g = 0; g < grossura; g++) {
        const cor = g === 0 ? (dobraPano > 0.2 ? 0 : 1) : g === 1 ? 1 : 2;
        f.ponto(px, py + g, tons[Math.min(tons.length - 1, cor + fita)]);
      }
    }
  }
}

/** Pano de verdade: larga no meio, fina na ponta, com dobras que correm por ele. */
function cauda(f: Folha, pontos: Ponto[], tons: Tons, grossa: number, onda: number, escuro: number): void {
  const n = pontos.length - 1;
  for (let i = 0; i < n; i++) {
    const [a, b] = [pontos[i], pontos[i + 1]];
    const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const [nx, ny] = [-(b.y - a.y) / d, (b.x - a.x) / d];
    const passos = Math.ceil(d * 2);
    for (let j = 0; j <= passos; j++) {
      const u = (i + j / passos) / n;
      const x = entre(a.x, b.x, j / passos);
      const y = entre(a.y, b.y, j / passos);
      const meia = grossa * (u < 0.45 ? 0.7 + u * 0.67 : 1 - (u - 0.45) * 1.6);
      const dobraPano = Math.sin(u * 9 - onda) * 0.5;
      for (let g = -meia; g <= meia; g += 0.5) {
        // O lado de cima pega a luz, para qualquer lado que o pano vire.
        const lado = (g / Math.max(0.6, meia)) * (ny >= 0 ? 1 : -1) + dobraPano;
        const cor = (lado < -0.5 ? 0 : lado < 0.35 ? 1 : 2) + escuro;
        f.ponto(x + nx * g, y + ny * g, tons[Math.min(tons.length - 1, cor)]);
      }
    }
  }
}

/** A pose é escrita no tamanho do Ren; aqui ela cresce a partir dos pés. */
function crescer(p: Pose, k: number, largura: number, altura: number): Pose {
  const c = ({ x, y }: Ponto): Ponto => ({ x: largura / 2 + (x - L / 2) * k, y: altura - 2 + (y - CHAO) * k });
  return {
    ...p,
    quadril: c(p.quadril),
    peTras: c(p.peTras),
    peFrente: c(p.peFrente),
    maoTras: c(p.maoTras),
    maoFrente: c(p.maoFrente),
    pescoco: c(p.pescoco),
    cabeca: p.cabeca * k,
    caudas: p.caudas?.map((pontos) => pontos.map(c)),
  };
}

function boneco(original: Pose, r: Figurino): Folha {
  const k = r.tamanho ?? 1;
  const f = new Folha(Math.round((L * k) / 2) * 2 + (r.beira ?? 0) * 2, Math.round(A * k) + (k > 1 ? 10 : 0) + (r.sobra ?? 0));
  const p = crescer(original, k, f.largura, f.altura);
  const { quadril, pescoco } = p;
  const ombro = { x: pescoco.x, y: pescoco.y + 3 * k };

  const cabeca = r.veste?.cabeca as IdElmo | null | undefined;
  const traje = trajeDe(r);
  r.costas?.(f, pescoco.x, pescoco.y, k);
  traje?.costas(f, pescoco, p);
  if (r.capa) capa(f, pescoco.x, pescoco.y, p, r.capa, k);
  if (r.pano && p.caudas) p.caudas.forEach((pontos, i) => cauda(f, pontos, r.pano!.tons, i ? 2.7 : 2.2, p.onda + i * 2, i ? 0 : 1));
  else if (r.pano) pano(f, pescoco.x - 4 * k, pescoco.y + r.pano.altura, p, r.pano.tons, r.pano.tamanho);
  const ombroTras = { x: ombro.x + 2 * k, y: ombro.y };
  braco(f, ombroTras, p.maoTras, r, k, true);
  traje?.ombro(f, { x: ombroTras.x + 3, y: ombroTras.y }, p, true);
  perna(f, { x: quadril.x - 1.5 * k, y: quadril.y }, p.peTras, p.giroTras, r, k, true);
  perna(f, { x: quadril.x + 1.5 * k, y: quadril.y }, p.peFrente, p.giroFrente, r, k, false);

  if (traje) traje.tronco(f, pescoco, quadril, p);
  else tronco(f, pescoco, ombro, quadril, p, r, k);

  r.frente?.(f, quadril.x, quadril.y, k);
  const rosto = { x: Math.round(pescoco.x), y: Math.round(pescoco.y + p.cabeca) };
  if (cabeca) elmo(cabeca, f, rosto.x, rosto.y, p.onda);
  else if (typeof r.cabeca === 'function') r.cabeca(f, rosto.x, rosto.y + 1);
  else {
    const mapa = r.aoVento && p.vento > 0.6 ? r.aoVento[Math.floor(p.onda) % r.aoVento.length] : r.cabeca;
    f.mapa(rosto.x + r.cabecaEm.x - (mapa[0].length - r.cabeca[0].length), rosto.y + r.cabecaEm.y, mapa, r.cores);
  }
  if (r.pano && r.pano.altura >= 0) {
    f.membro(pescoco.x - 4 * k, pescoco.y + 1, pescoco.x + 4 * k, pescoco.y + 1, 2 * k, 1.7 * k, r.pano.tons);
  }
  const ombroFrente = { x: ombro.x - k, y: ombro.y + k };
  braco(f, ombroFrente, p.maoFrente, r, k, false);
  if (r.placas) ombreira(f, ombroFrente, r.placas, k);
  traje?.ombro(f, ombroFrente, p, false);
  f.contornar();
  if (traje) halo(f, r.veste!.corpo!, p, pescoco.y, f.altura);
  if (cabeca) halo(f, cabeca, p, 0, pescoco.y);
  return f;
}

/** Tronco, saia do casaco, gola cruzada e faixa. */
function tronco(f: Folha, pescoco: Ponto, ombro: Ponto, quadril: Ponto, p: Pose, r: Figurino, k: number): void {
  // Costas largas em cima, para o corpo inclinado virar uma massa só.
  f.membro(ombro.x - 1.4 * k, ombro.y + 1.4 * k, quadril.x, quadril.y - 2 * k, (5.4 + r.gordo) * k, (4 + r.gordo) * k, r.casaco);
  // A aba do casaco voa para trás na corrida.
  f.membro(quadril.x - 2 * k, quadril.y, quadril.x - (3.5 + p.vento * 5) * k, quadril.y + (5 - p.vento * 4) * k, 3.4 * k, 1.8 * k, r.casaco);
  f.membro(quadril.x + 1.5 * k, quadril.y, quadril.x + 2.5 * k, quadril.y + (3 - p.vento * 2) * k, 3.2 * k, 2.2 * k, r.casaco);
  if (r.placas) {
    placas(f, pescoco, quadril, r, k);
  } else {
    for (let i = 0; i < 7 * k; i++) {
      f.caixa(pescoco.x + 3 * k - i * 0.6 - (pescoco.x - quadril.x) * i * 0.08, pescoco.y + 1 + i, Math.round(2 * k), 1, r.gola);
    }
  }
  const cinto = Math.round(3 * k);
  for (let i = 0; i < cinto; i++) {
    const cor = r.faixa[Math.min(Math.floor((i / cinto) * 3), r.faixa.length - 1)];
    f.caixa(quadril.x - (4 + r.gordo) * k, quadril.y - cinto + i, Math.round((9 + r.gordo * 2) * k), 1, cor);
  }
  f.caixa(quadril.x - 6 * k, quadril.y - 2 * k, Math.round(2 * k), Math.round(5 * k), r.faixa[1]);
}

function halo(f: Folha, peca: IdPeca, p: Pose, y0: number, y1: number): void {
  const { raridade } = PECAS[peca];
  const [forca, voltas] = HALO[raridade];
  const pulso = voltas > 1 ? 0.8 + Math.sin(p.onda * 0.6) * 0.2 : 1;
  f.brilhar(RARIDADES[raridade].brilho, forca * pulso, voltas, y0, y1);
}

/** Peito e saia de placas costuradas com cordão. */
function placas(f: Folha, pescoco: Ponto, quadril: Ponto, r: Figurino, k: number): void {
  const { tons, friso } = r.placas!;
  const alto = quadril.y - pescoco.y;
  for (let j = Math.round(2 * k); j < alto + 6 * k; j++) {
    const t = Math.min(1, j / alto);
    const centro = pescoco.x + (quadril.x - pescoco.x) * t;
    const meia = (j > alto ? 5 + ((j - alto) / k) * 0.35 : 4.6) * k;
    const fila = Math.floor(j / Math.max(3, Math.round(2.6 * k)));
    const costura = j % Math.max(3, Math.round(2.6 * k)) === 0;
    for (let i = -Math.round(meia); i <= meia; i++) {
      const lado = i / meia;
      const cor = tons[lado < -0.45 ? 0 : lado < 0.2 ? 1 : lado < 0.7 ? 2 : 3];
      const ponto = costura && (i + fila * 2) % 4 !== 0;
      f.ponto(centro + i, pescoco.y + j, ponto ? friso : cor);
    }
  }
}

function ombreira(f: Folha, ombro: Ponto, { tons, friso }: { tons: Tons; friso: string }, k: number): void {
  for (let j = 0; j < 7 * k; j++) {
    const meia = (3 + (j / (7 * k)) * 1.4) * k;
    const costura = j % Math.max(2, Math.round(2.2 * k)) === 0;
    for (let i = -Math.round(meia); i <= meia; i++) {
      const lado = i / meia;
      f.ponto(ombro.x - k + i, ombro.y - 3 * k + j, costura ? friso : tons[lado < -0.3 ? 0 : lado < 0.4 ? 1 : 2]);
    }
  }
}

/** Chapéu cônico de aba larga: só os olhos aparecem. */
function chapeu(k: number, palha: Tons, olho: string): (f: Folha, x: number, y: number) => void {
  return (f, x, y) => {
    f.membro(x + k, y - 5 * k, x + k, y - 3 * k, 4.2 * k, 4 * k, ['#4a3340', '#33232f', '#231823']);
    f.caixa(x + 2 * k, y - 4.4 * k, Math.round(1.6 * k), 1, olho);
    f.caixa(x + 4.4 * k, y - 4.4 * k, Math.max(1, Math.round(0.8 * k)), 1, olho);
    const alto = Math.round(8 * k);
    for (let j = 0; j <= alto; j++) {
      const meia = 0.8 + (j / alto) ** 0.85 * 10.5 * k;
      for (let i = -Math.round(meia); i <= meia; i++) {
        const lado = i / meia;
        const trama = (i + j * 2) % 5 === 0 ? 1 : 0;
        const cor = (lado < -0.4 ? 0 : lado < 0.15 ? 1 : 2) + trama;
        f.ponto(x + k + i, y - 14 * k + j, palha[Math.min(palha.length - 1, j > alto - 2 ? 3 : cor)]);
      }
    }
  };
}

const REN: Figurino = {
  // Cabelo curto espetado e a máscara de raposa presa do lado de trás.
  cabeca: [
    '.....k..kk.....',
    '...kkKkkKKk.k..',
    '..kKKhKKhKKkk..',
    '.kKhhKKhKKKKkk.',
    'w.kKhKKKKKkKKk.',
    'wwkwKKkKkKkkKk.',
    'wPwwKkkskkskk..',
    'wwwwWksssssss..',
    'wwewWksBssBs...',
    'rwwwWSsessesS..',
    '.wwWkSsssssss..',
    '..wk.SsssssS...',
    '......SSssS....',
  ],
  cores: {
    k: '#1c1a2c', K: '#312f4b', h: '#56577f', s: '#f6cda5', S: '#d59a77', B: '#2a2338', e: '#2a2338',
    w: '#fbf5ec', W: '#c9bccb', P: '#e88a8f', r: '#d2323c',
  },
  aoVento: [
    [
      '........k..kk.....',
      '..k..kkkKkkKKkk...',
      '...kkKKKhKKhKKkk..',
      '.kkKKhhKKKhKKKKkk.',
      'k.kkkwKKhKKKkKKKk.',
      '..kKwwkwKKKkkKkkk.',
      '.k.kwPwwKkkskkssk.',
      '....wwwwWksssssss.',
      '....wwewWkssBBsBB.',
      '....rwwwWSssessess',
      '.....wwWkSssssssss',
      '......wk.SsssssSs.',
      '..........SSssS...',
    ],
    [
      '.........k..k.....',
      '.....kkkkKkKKkk...',
      '.kkkkKKKhKKhKKkk..',
      'k.kKKhhKKKhKKKKkk.',
      '.kKkkwKKhKKKkKKKk.',
      'kk.kwwkwKKKkkKkkk.',
      '..kkwPwwKkkskkssk.',
      '....wwwwWksssssss.',
      '....wwewWkssBBsBB.',
      '....rwwwWSssessess',
      '.....wwWkSssssssss',
      '......wk.SsssssSs.',
      '..........SSssS...',
    ],
  ],
  cabecaEm: { x: -8, y: -12 },
  casaco: ['#7b86a8', '#5b6488', '#434a6c', '#323654'],
  manga: ['#8c97b8', '#69739a', '#4c5478', '#383d5e'],
  gola: '#f0e6d2',
  faixa: ['#e8b95c', '#c48f3e', '#93652f'],
  calca: ['#5a4a66', '#43364f', '#30263c', '#221a2c'],
  canela: ['#efe2c6', '#cdb894', '#a08a6e'],
  sapato: ['#8a5f42', '#57392f'],
  pele: ['#f6cda5', '#d59a77', '#a86d59'],
  pano: { tons: ['#7cc2ff', '#3f8df0', '#2a66c8', '#1e4a98'], tamanho: 24, altura: 1 },
  gordo: 0,
  folego: 1,
  sobra: 12,
  beira: 14,
};

const vestidos = new Map<string, Figurino>();

function renCom(veste: Veste): Figurino {
  const chave = `${veste.cabeca} ${veste.corpo}`;
  let r = vestidos.get(chave);
  if (!r) {
    r = { ...REN, veste: { ...veste } };
    // A couraça troca a roupa inteira: some até o cachecol.
    if (veste.corpo) Object.assign(r, TRAJES[veste.corpo as IdCouraca].roupa, { pano: null });
    vestidos.set(chave, r);
  }
  return r;
}

/** Renegado do vale: coque alto, faixa na testa e pano no rosto. */
function renegado(casaco: Tons, faixa: Tons): Figurino {
  return {
    cabeca: [
      '...kk..........',
      '..kKKk.........',
      '..kKkk.kkk.....',
      '...kkkKKKKkk...',
      '....kKKhhKKKk..',
      '...kKKhKKKKKk..',
      '...fffFFffffff.',
      '...FFFFFFFFFF..',
      '...kKkssssss...',
      '...kKSsBsBBs...',
      '...kkSssessess.',
      '....kmmmmmmmm..',
      '.....MmmmmmM...',
      '......MMMM.....',
    ],
    cores: {
      k: '#2a1c1e', K: '#4a3230', h: '#6f4c42', s: '#dba57e', S: '#b07a5e', B: '#2a1c1e', e: '#2a1c1e',
      f: faixa[0], F: faixa[1], m: '#5b5468', M: '#413b4e',
    },
    cabecaEm: { x: -8, y: -13 },
    casaco,
    manga: casaco,
    gola: '#d8c6a4',
    faixa: ['#6b5140', '#4c382e', '#33251f'],
    calca: ['#8a7d78', '#6d6160', '#524849', '#3b3337'],
    canela: ['#7a5a48', '#5b4136', '#402d28'],
    sapato: ['#4c382e', '#2f221f'],
    pele: ['#dba57e', '#b07a5e', '#865846'],
    pano: { tons: faixa, tamanho: 11, altura: -6 },
    gordo: 0.6,
    folego: 0.7,
  };
}

/** Velho de guerra: armadura gasta cor de vinho e verde, um chifre curto de cada lado. */
const VETERANO: Figurino = {
  cabeca: cabecaDeElmo(1.22, {
    elmo: ['#6f9a86', '#4b7566', '#33544c', '#213a38'],
    rosto: ['#d8a27c', '#ad775b', '#7e5344'],
    mascara: ['#8d8798', '#6a6478', '#4b4659', '#332f40'],
    olho: '#ffe08a',
    crista: ['#ffe7a0', '#e8b95c', '#a87434'],
    chifre: 3,
  }),
  cores: {},
  cabecaEm: { x: 0, y: 0 },
  casaco: ['#8d5a62', '#6d414c', '#4e2d39', '#361f2b'],
  manga: ['#8d5a62', '#6d414c', '#4e2d39', '#361f2b'],
  gola: '#d8c6a4',
  faixa: ['#f0d9a0', '#c79a52', '#8a6234'],
  calca: ['#5f5668', '#494152', '#352f3e', '#26212e'],
  canela: ['#6f9a86', '#4b7566', '#33544c'],
  sapato: ['#4c382e', '#2f221f'],
  pele: ['#d8a27c', '#ad775b', '#7e5344'],
  pano: null,
  gordo: 0.8,
  folego: 0.7,
  tamanho: 1.22,
  placas: { tons: ['#7fae98', '#568371', '#3a6056', '#274540'], friso: '#e0bd6d' },
};

/** Dono do vale: o dobro do Ren, laca vermelha, capa roxa e chifres dourados altos. */
const CAPITAO: Figurino = {
  cabeca: cabecaDeElmo(1.85, {
    elmo: ['#ff8a62', '#d64a3e', '#9c2c37', '#681e2f'],
    rosto: ['#a06a58', '#7a4a44', '#553236'],
    mascara: ['#5d5470', '#443c56', '#302a40', '#1f1a2c'],
    olho: '#fff0a0',
    crista: ['#fff3b8', '#f5c65a', '#b57a30'],
    chifre: 9,
  }),
  cores: {},
  cabecaEm: { x: 0, y: 0 },
  casaco: ['#5a4f78', '#443a60', '#312948', '#211b34'],
  manga: ['#5a4f78', '#443a60', '#312948', '#211b34'],
  gola: '#f0d9a0',
  faixa: ['#fff0b8', '#f0bd55', '#a8702f'],
  calca: ['#5a4f78', '#443a60', '#312948', '#211b34'],
  canela: ['#e8604a', '#b53a3c', '#7e2633', '#561b2a'],
  sapato: ['#3a2c38', '#231a26'],
  pele: ['#8b83a0', '#686080', '#4a435e'],
  pano: null,
  gordo: 1.3,
  folego: 0.7,
  tamanho: 1.85,
  capa: ['#8a5cc8', '#6a43a2', '#482d78'],
  placas: { tons: ['#f2735a', '#cc4440', '#962c38', '#651f30'], friso: '#f5c65a' },
};

/** O homem da lâmina vermelha, que derruba Ren na abertura. */
const RUBRO: Figurino = {
  cabeca: chapeu(1.4, ['#6d6480', '#4e4662', '#373048', '#221d30'], '#ff5a5a'),
  cores: {},
  cabecaEm: { x: 0, y: 0 },
  casaco: ['#5b5470', '#403a54', '#2c273d', '#1d1929'],
  manga: ['#5b5470', '#403a54', '#2c273d', '#1d1929'],
  gola: '#d8323c',
  faixa: ['#f0525a', '#b82a36', '#7c1c2a'],
  calca: ['#4a4460', '#353047', '#252134', '#191624'],
  canela: ['#a59cae', '#7d748a', '#575064'],
  sapato: ['#2c2433', '#1a1520'],
  pele: ['#d9c2b8', '#a98f8a', '#786264'],
  pano: { tons: ['#ff6a6a', '#d8323c', '#9c2032', '#681828'], tamanho: 32, altura: 2 },
  gordo: 0,
  folego: 0.8,
  tamanho: 1.4,
  capa: ['#4a4360', '#363049', '#252035'],
};

const PALHA: Tons = ['#fff0a8', '#e8c860', '#b8923f', '#7a5c34'];

/** Colheu juncos a vida toda; agora colhe viajantes. */
const CEIFEIRO: Figurino = {
  ...renegado(['#f0ead8', '#cfc3a4', '#a08f74', '#6f6052'], ['#f0525a', '#b82a36', '#7c1c2a']),
  cabeca: chapeu(0.95, PALHA, '#ffe08a'),
  cabecaEm: { x: 0, y: 0 },
  manga: ['#dba57e', '#b07a5e', '#865846', '#5f4038'],
  calca: ['#5f7fb0', '#466292', '#344a74', '#263655'],
  pano: null,
};

/** Pano azul na cabeça e no rosto: vive com os pés na água. */
function lanceiro(casaco: Tons, pano: Tons): Figurino {
  const base = renegado(casaco, pano);
  return {
    ...base,
    cabeca: [
      '...............',
      '....ffffff.....',
      '..ffFFffffff...',
      '.fffffffffffF..',
      '.ffFFFFfffffFF.',
      '.fFF...FFFFFFF.',
      'ffF.Kssssssss..',
      'fF..KSsBBsBBs..',
      'F...kSssesses..',
      '....kSsssssss..',
      '.....mmmmmmmm..',
      '.....MmmmmmM...',
      '......MMMM.....',
    ],
    cores: { ...base.cores, m: pano[1], M: pano[2] },
    cabecaEm: { x: -8, y: -12 },
    canela: ['#efe2c6', '#cdb894', '#a08a6e'],
    pano: { tons: pano, tamanho: 9, altura: -7 },
    gordo: 0.2,
  };
}

/** Casco de tartaruga do rio nas costas e no peito: lâmina nenhuma entra de lado. */
const COURACADO: Figurino = {
  ...VETERANO,
  cabeca: cabecaDeElmo(1.28, {
    elmo: ['#b8c46a', '#8a9a4a', '#5f7040', '#3f4d34'],
    rosto: ['#c99a78', '#9c7058', '#6f4c42'],
    mascara: ['#d8b060', '#a88040', '#785830', '#4a3626'],
    olho: '#ffd24a',
    crista: ['#f4e8c8', '#cfb98c', '#8f7a5a'],
    chifre: 1,
  }),
  casaco: ['#6d6a50', '#524f3e', '#3b392f', '#282722'],
  manga: ['#6d6a50', '#524f3e', '#3b392f', '#282722'],
  faixa: ['#7ab0e0', '#4a80b8', '#335a88'],
  canela: ['#8a9a4a', '#5f7040', '#3f4d34'],
  gordo: 2.6,
  folego: 0.5,
  tamanho: 1.28,
  placas: { tons: ['#c9d07c', '#97a552', '#687842', '#445236'], friso: '#4a3c28' },
};

/** Guardião do brejo: chapéu de palha enorme, armadura azul de rio e manto de juncos secos. */
const BREJEIRO: Figurino = {
  ...CAPITAO,
  cabeca: chapeu(1.75, PALHA, '#8af0ff'),
  casaco: ['#4a6a8c', '#36506e', '#273a54', '#1b283c'],
  manga: ['#4a6a8c', '#36506e', '#273a54', '#1b283c'],
  faixa: ['#fff0b8', '#e8b95c', '#a8702f'],
  calca: ['#4a5a78', '#38455e', '#283247', '#1b2232'],
  canela: ['#efe2c6', '#c4ae88', '#93805f', '#665742'],
  gordo: 0.8,
  tamanho: 1.75,
  capa: ['#f0d470', '#c4a04a', '#8c7038'],
  placas: { tons: ['#7cc0ea', '#4a8cc8', '#30629a', '#214470'], friso: '#f5dc8a' },
};

/** Cabeça lisa, faixa amarela na testa e contas grossas no pescoço. */
function monge(k: number): (f: Folha, x: number, y: number) => void {
  return (f, x, y) => {
    f.membro(x + k, y - 6.5 * k, x + 1.4 * k, y - 5.5 * k, 5 * k, 4.8 * k, ['#e8b890', '#c08c6c', '#8c6050', '#5f4040']);
    f.membro(x - 3.6 * k, y - 4.6 * k, x - 3.6 * k, y - 4.2 * k, 1.2 * k, 1.2 * k, ['#c08c6c', '#8c6050']);
    f.caixa(x - 3.8 * k, y - 9 * k, Math.round(10 * k), Math.round(1.7 * k), '#ffe45c');
    f.caixa(x - 3.8 * k, y - 7.8 * k, Math.round(10 * k), 1, '#b8841c');
    f.caixa(x + 2 * k, y - 6 * k, Math.round(1.8 * k), Math.round(1.2 * k), '#241a24');
    f.caixa(x + 5 * k, y - 6 * k, Math.round(k), Math.round(1.2 * k), '#241a24');
    f.membro(x + 2 * k, y - 2.4 * k, x + 3.6 * k, y - 1.4 * k, 2.6 * k, 2 * k, ['#efe9dc', '#c4bcb0', '#8f8a8c']);
    for (let i = -3; i <= 3; i++) f.membro(x + i * 1.9 * k, y + (2.6 - Math.abs(i) * 0.5) * k, x + i * 1.9 * k, y + (2.6 - Math.abs(i) * 0.5) * k, 1.3 * k, 1.3 * k, ['#d8925c', '#9c5838', '#643428']);
  };
}

/** Cabelo preto até a cintura, máscara clara e um pente em forma de teia. */
function cabecaDaTecela(k: number): (f: Folha, x: number, y: number) => void {
  const cabelo: Tons = ['#5a4a86', '#3a2f60', '#261f44', '#17122c'];
  return (f, x, y) => {
    f.membro(x - 2 * k, y - 7 * k, x - 7 * k, y + 14 * k, 4.4 * k, 1.4 * k, cabelo);
    f.membro(x, y - 8 * k, x + 0.6 * k, y - 7 * k, 5.6 * k, 5.2 * k, cabelo);
    f.membro(x + 1.8 * k, y - 5.4 * k, x + 2 * k, y - 3 * k, 3.7 * k, 3 * k, ['#fff8f0', '#e8d8e0', '#b8a0bc']);
    f.membro(x - 1.4 * k, y - 10 * k, x + 4.4 * k, y - 9 * k, 1.8 * k, 1.3 * k, cabelo);
    for (const dx of [1.4, 4.2]) f.caixa(x + dx * k, y - 5.6 * k, Math.round(1.5 * k), Math.round(0.9 * k), '#c02858');
    f.caixa(x + 2.8 * k, y - 2.4 * k, Math.round(1.6 * k), Math.max(1, Math.round(0.6 * k)), '#c02858');
    for (const [dx, dy] of [[-6, -5], [-4, -8.5], [0, -10], [4, -9]]) {
      f.membro(x - k, y - 12 * k, x + (dx - 1) * k, y + (dy - 8) * k, 0.7 * k, 0.4 * k, ['#ffffff', '#d8ccff']);
    }
    f.membro(x - k, y - 12 * k, x - k, y - 12 * k, 1.6 * k, 1.6 * k, ['#ffe0ff', '#e070b0', '#a03878']);
  };
}

/** Coruja de óculos: penas claras, dois tufos e olhos enormes. */
function coruja(f: Folha, x: number, y: number): void {
  const penas: Tons = ['#e8cfa4', '#c09a6c', '#8f6a4a', '#604434'];
  for (const d of [-1, 1]) f.membro(x + 1 + d * 5, y - 11, x + 1 + d * 7, y - 16, 2.2, 0.6, penas);
  f.membro(x + 1, y - 7, x + 1, y - 6, 8, 7.6, penas);
  for (const d of [-1, 1]) {
    const ox = x + 2 + d * 3.8;
    f.membro(ox, y - 7, ox, y - 7, 3.9, 3.9, ['#fff8e4', '#f0e0c0']);
    f.membro(ox, y - 7, ox, y - 7, 2.3, 2.3, ['#ffc23c', '#e89a20']);
    f.membro(ox + 0.4, y - 7, ox + 0.4, y - 7, 1.2, 1.2, ['#1c1420']);
    f.ponto(ox, y - 8, '#ffffff');
  }
  f.mapa(x + 1, y - 5, ['###', '#%%', '.%.'], { '#': '#ffb84a', '%': '#c97a24' });
}

const SENTINELA = lanceiro(['#a8b4d0', '#7c89aa', '#586486', '#3c4664'], ['#ffe45c', '#d8a828', '#98701c']);
const SENTINELA_ARMADA = lanceiro(['#c08ae0', '#9460bc', '#6a4290', '#482c66'], ['#fff6c8', '#f0d060', '#b8902c']);

const ARQUEIRO: Figurino = {
  ...renegado(['#8c9870', '#687454', '#4a5542', '#343d34'], ['#ffe45c', '#d8a828', '#98701c']),
  cabeca: chapeu(0.95, ['#b8c0d8', '#8690b0', '#5f6a8c', '#404a68'], '#ffe45c'),
  cabecaEm: { x: 0, y: 0 },
  pano: { tons: ['#ffe45c', '#d8a828', '#98701c'], tamanho: 13, altura: 1 },
  gordo: 0,
};

const MONGE: Figurino = {
  ...VETERANO,
  cabeca: monge(1.25),
  casaco: ['#f0b04c', '#cc8630', '#965c26', '#643c20'],
  manga: ['#7f8cb0', '#5f6a8e', '#454e70', '#303752'],
  gola: '#fff0c0',
  faixa: ['#7f8cb0', '#5f6a8e', '#454e70'],
  calca: ['#7f8cb0', '#5f6a8e', '#454e70', '#303752'],
  canela: ['#efe2c6', '#cdb894', '#a08a6e'],
  gordo: 1.8,
  folego: 0.55,
  tamanho: 1.25,
  placas: undefined,
};

/** Estátua que acordou: bronze com pátina verde e a boca de sino. */
const GUARDIAO: Figurino = {
  ...CAPITAO,
  cabeca: cabecaDeElmo(1.95, {
    elmo: ['#ffe2a0', '#c99a50', '#866636', '#4c4228'],
    rosto: ['#7fb8a0', '#568c7c', '#3a665e'],
    mascara: ['#9cd4b8', '#62a08c', '#427468', '#2a4e4a'],
    olho: '#ffff9c',
    crista: ['#a8ecc8', '#62b094', '#3c7a6c'],
    chifre: 5,
  }),
  casaco: ['#a88a4c', '#80683a', '#5a4a2e', '#3a3222'],
  manga: ['#c8a45c', '#957640', '#665230', '#403622'],
  faixa: ['#a8ecc8', '#62b094', '#3c7a6c'],
  calca: ['#80683a', '#5a4a2e', '#3f3624', '#2a251a'],
  canela: ['#d8b468', '#a07e44', '#6c5530', '#443822'],
  sapato: ['#6c5530', '#3a3222'],
  pele: ['#c8a45c', '#957640', '#665230'],
  gordo: 2.2,
  folego: 0.55,
  tamanho: 1.9,
  capa: undefined,
  placas: { tons: ['#f0c878', '#b88c48', '#7c6036', '#4a4028'], friso: '#7fd0b0' },
};

function vulto(roupa: Tons, pano: Tons): Figurino {
  const base = lanceiro(roupa, pano);
  return {
    ...base,
    cores: { ...base.cores, f: roupa[1], F: roupa[2], m: roupa[2], M: roupa[3], B: pano[0], e: pano[1] },
    calca: roupa.slice(1),
    canela: [roupa[2], roupa[3], roupa[3]],
    faixa: pano,
    pano: { tons: pano, tamanho: 20, altura: 1 },
    gordo: -0.3,
    folego: 1,
  };
}

const MACEIRO: Figurino = {
  ...renegado(['#6cae8c', '#478468', '#325e50', '#22423c'], ['#f0e6d2', '#c8b898', '#948468']),
  gordo: 2,
  folego: 0.6,
};

const GUARDA_LUA: Figurino = {
  ...VETERANO,
  cabeca: cabecaDeElmo(1.3, ELMO_LUA),
  casaco: ['#5a78b4', '#425c94', '#2f4470', '#202f50'],
  manga: ['#5a78b4', '#425c94', '#2f4470', '#202f50'],
  faixa: ['#fff0b0', '#d8b860', '#94783a'],
  calca: ['#48608e', '#36496e', '#273652', '#1b2538'],
  canela: ['#a9c4ee', '#6f8fc8', '#4a679c'],
  gordo: 1,
  tamanho: 1.3,
  placas: { tons: ['#c4dafc', '#86a6dc', '#5877ac', '#3a5280'], friso: '#fff0b0' },
};

/** Mais fina e mais alta que os outros chefes, com um manto de teia. */
const TECELA: Figurino = {
  ...CAPITAO,
  cabeca: cabecaDaTecela(1.6),
  casaco: ['#7a4a9c', '#5a3478', '#3f2458', '#29183c'],
  manga: ['#9a68bc', '#724690', '#50306a', '#34204a'],
  gola: '#f4e8ff',
  faixa: ['#ff9cc8', '#d04c8c', '#8c2c60'],
  calca: ['#5a3478', '#3f2458', '#29183c', '#1c102a'],
  canela: ['#3f2458', '#29183c', '#1c102a'],
  sapato: ['#d04c8c', '#8c2c60'],
  pele: ['#fff0e8', '#e0c8d0', '#a88ca4'],
  gordo: 0,
  folego: 0.8,
  tamanho: 1.65,
  capa: ['#ece4ff', '#b8a8dc', '#8474b0'],
  placas: undefined,
};

/** Caçadora da serra: trança ruiva, pele de lobo nos ombros. */
const KIBA: Figurino = {
  ...renegado(['#7a9a6c', '#587850', '#3f5a40', '#2b4030'], ['#ffe45c', '#d8a828', '#98701c']),
  cabeca: [
    '....kkkkkk.....',
    '..kkKhhKKKkk...',
    '.kKKhKKhKKKKk..',
    '.kKhKKKKKKKKKk.',
    '.ffFFffffffFfk.',
    '.kKKkskKskksk..',
    'kKKkSsssssss...',
    'kKk.SsBssBss...',
    'KKk.kSesseses..',
    'hKk..Srsssrs...',
    'KKk..Ssssss....',
    '.kK...SSss.....',
  ],
  cores: {
    k: '#7c2f22', K: '#b8502c', h: '#ee8a4c', s: '#eebb94', S: '#c48a68', B: '#2a2338', e: '#2f6a48', r: '#e8907c',
    f: '#ffe45c', F: '#d8a828',
  },
  cabecaEm: { x: -8, y: -12 },
  manga: ['#eebb94', '#c48a68', '#945f4c'],
  faixa: ['#c48f62', '#8a583f', '#5b3a2e'],
  capa: ['#d8dce8', '#a4a9bc', '#747a90'],
  pele: ['#eebb94', '#c48a68', '#945f4c'],
  pano: null,
  gordo: 0,
};

const CORUJAO: Figurino = {
  ...renegado(['#4f8a9c', '#386a7e', '#284e60', '#1b3644'], ['#ffe7a0', '#e8b95c', '#a87434']),
  cabeca: coruja,
  cabecaEm: { x: 0, y: 0 },
  gola: '#ffe7a0',
  faixa: ['#ffe7a0', '#e8b95c', '#a87434'],
  pele: ['#c09a6c', '#8f6a4a', '#604434'],
  pano: null,
  gordo: 2.4,
  tamanho: 1.02,
};

/** Toalha torcida na testa, fuligem no rosto. */
function foguista(casaco: Tons, toalha: Tons): Figurino {
  const base = renegado(casaco, toalha);
  return {
    ...base,
    cabeca: [
      '...............',
      '...............',
      '.....kkkkk.....',
      '...kkKKhKKkk...',
      '..kKKKhKKKKKk..',
      '.ffffffffffff..',
      'ffFfFFfFFfFFff.',
      'fF.kKSssssss...',
      'F..kSsBBsBBs...',
      '...kSssesses...',
      '....SmsssSms...',
      '....SmmsSmms...',
      '.....SSssS.....',
    ],
    cores: { ...base.cores, f: toalha[0], F: toalha[1], m: '#7c5a50', s: '#e8a070', S: '#b06a50' },
    cabecaEm: { x: -8, y: -12 },
    manga: ['#e8a070', '#b06a50', '#804840', '#5a3434'],
    pele: ['#e8a070', '#b06a50', '#804840'],
    calca: ['#6c4a58', '#523644', '#3c2634', '#2a1a26'],
    pano: { tons: toalha, tamanho: 10, altura: -6 },
    gordo: 0.9,
  };
}

const CINZENTO: Figurino = {
  ...vulto(['#b8a8a8', '#8c7c80', '#645860', '#443a44'], ['#ffc04a', '#f07a30', '#a8402c']),
  gordo: -0.1,
};

/** Panela de ferro virada na cabeça; só a brasa dos olhos aparece. */
function panela(k: number): (f: Folha, x: number, y: number) => void {
  const ferro: Tons = ['#a8949c', '#74626e', '#4c3e4c', '#302634'];
  return (f, x, y) => {
    f.membro(x + 1.5 * k, y - 3.4 * k, x + 2 * k, y - 2.6 * k, 4 * k, 3.6 * k, ['#5a3a3c', '#402830', '#2c1a24']);
    f.membro(x + k, y - 9 * k, x + k, y - 7.6 * k, 6 * k, 6.6 * k, ferro);
    f.caixa(x - 6.4 * k, y - 6 * k, Math.round(15 * k), Math.round(1.8 * k), ferro[0]);
    f.caixa(x - 6.4 * k, y - 4.8 * k, Math.round(15 * k), Math.max(1, Math.round(0.8 * k)), ferro[3]);
    for (const dx of [2, 4.8]) f.caixa(x + dx * k, y - 3.8 * k, Math.round(1.5 * k), Math.round(k), '#ffb038');
    f.membro(x - 1.4 * k, y - 15.4 * k, x + 3.4 * k, y - 15.4 * k, 1.1 * k, 1.1 * k, ferro);
    // Vapor que escapa da tampa.
    for (const [dx, dy, t] of [[6, -17, 1.6], [8.4, -20, 1.1]]) f.membro(x + dx * k, y + dy * k, x + dx * k, y + dy * k, t * k, t * k, ['#ffe8d8', '#e8bca8']);
  };
}

const CALDEIREIRO: Figurino = {
  ...VETERANO,
  cabeca: panela(1.3),
  casaco: ['#8c5048', '#6a3a3c', '#4c2830', '#341c26'],
  manga: ['#e09068', '#a8604c', '#78443e', '#523034'],
  faixa: ['#ffc04a', '#f07a30', '#a8402c'],
  calca: ['#5c4450', '#443240', '#30222e', '#20161f'],
  canela: ['#a8949c', '#74626e', '#4c3e4c'],
  pele: ['#e09068', '#a8604c', '#78443e'],
  gordo: 2.4,
  folego: 0.5,
  tamanho: 1.3,
  placas: { tons: ['#c88058', '#985440', '#6c3a36', '#48262c'], friso: '#e8b95c' },
};

/** Juba preta, dois chifres de osso e presas para cima. */
function cabecaDeOgro(k: number, pele: Tons, olho: string, chifre: number): (f: Folha, x: number, y: number) => void {
  const juba: Tons = ['#5a3448', '#3e2236', '#2a1626', '#1a0d1a'];
  const osso: Tons = ['#fff4d8', '#e0c49c', '#a88464'];
  return (f, x, y) => {
    f.membro(x - 3 * k, y - 8 * k, x - 7 * k, y + 2 * k, 5 * k, 2.4 * k, juba);
    f.membro(x - k, y - 10.6 * k, x + 2 * k, y - 10.6 * k, 4.4 * k, 3.6 * k, juba);
    f.membro(x - 2 * k, y - 11 * k, x - 4.4 * k, y - (12 + chifre) * k, 1.7 * k, 0.4 * k, osso.slice(1));
    f.membro(x + 1.4 * k, y - 6 * k, x + 2 * k, y - 4 * k, 5.2 * k, 4.8 * k, pele);
    f.membro(x + 4 * k, y - 10.4 * k, x + 7 * k, y - (11.4 + chifre) * k, 1.8 * k, 0.4 * k, osso);
    f.membro(x + 0.4 * k, y - 8 * k, x + 6 * k, y - 7.4 * k, 0.9 * k, 0.9 * k, juba);
    for (const dx of [1.6, 4.8]) f.caixa(x + dx * k, y - 6.6 * k, Math.max(1, Math.round(1.5 * k)), Math.max(1, Math.round(0.9 * k)), olho);
    f.membro(x + 5 * k, y - 4.8 * k, x + 5.6 * k, y - 4.6 * k, 1.3 * k, 1 * k, pele);
    f.caixa(x + 0.6 * k, y - 2.8 * k, Math.round(5.6 * k), Math.max(1, Math.round(1.1 * k)), '#2a0f18');
    for (const dx of [0.8, 5]) f.membro(x + dx * k, y - 2.2 * k, x + dx * k, y - 4.4 * k, 0.7 * k, 0.3 * k, osso);
  };
}

const PELE_DE_OGRO: Tons = ['#ff9a5c', '#dc5c3c', '#a03638', '#6c2232'];

/** Dono das caldeiras: barriga de fora, corda grossa na cintura e tanga de pele. */
const OGRO: Figurino = {
  ...CAPITAO,
  cabeca: cabecaDeOgro(1.9, PELE_DE_OGRO, '#fff09c', 6),
  casaco: PELE_DE_OGRO,
  manga: PELE_DE_OGRO,
  gola: '#6c2232',
  faixa: ['#fff0c8', '#d8b484', '#987050'],
  calca: ['#f0b850', '#c08434', '#80502c', '#543428'],
  canela: ['#6c4a58', '#4c3242', '#34202e', '#221420'],
  sapato: ['#5a3a3c', '#341c26'],
  pele: PELE_DE_OGRO,
  gordo: 2.8,
  folego: 0.55,
  tamanho: 1.95,
  capa: undefined,
  placas: undefined,
};

function pescador(casaco: Tons, pano: Tons): Figurino {
  return {
    ...lanceiro(casaco, pano),
    cabeca: chapeu(0.95, ['#9cb89c', '#6c8c7c', '#486660', '#304846'], pano[0]),
    cabecaEm: { x: 0, y: 0 },
    pano: null,
    gordo: 0.1,
  };
}

const ZARABATANA: Figurino = {
  ...lanceiro(['#c89a5c', '#96703f', '#684c30', '#443324'], ['#8cc49c', '#54906e', '#346450']),
  pele: ['#b8c8a0', '#8a9c80', '#5f7060'],
  manga: ['#b8c8a0', '#8a9c80', '#5f7060', '#445048'],
  gordo: -0.2,
};

/** Rosto inchado e verde debaixo de algas; um lampião engolido ainda brilha no peito. */
function cabecaAfogada(k: number): (f: Folha, x: number, y: number) => void {
  const alga: Tons = ['#4f9c74', '#2f7058', '#1f4e44', '#143532'];
  return (f, x, y) => {
    f.membro(x + k, y - 6.4 * k, x + 1.6 * k, y - 4.4 * k, 5.4 * k, 5 * k, ['#c0dcc4', '#8cb4a4', '#5f8880', '#40625f']);
    for (const dx of [1.8, 4.8]) f.membro(x + dx * k, y - 5.4 * k, x + dx * k, y - 5.4 * k, 1.1 * k, 1.1 * k, ['#f4ffe0', '#d8e8a0']);
    f.caixa(x + 2 * k, y - 2.4 * k, Math.round(3 * k), Math.max(1, Math.round(0.8 * k)), '#1c3634');
    for (let i = 0; i < 7; i++) {
      const dx = -5 + i * 1.7;
      f.membro(x + dx * k, y - 11 * k, x + (dx - 0.8) * k, y - (i < 3 ? -2 : 7 - (i % 2) * 1.6) * k, 1.4 * k, 0.7 * k, alga);
    }
    f.membro(x - 3 * k, y - 10.6 * k, x + 4.6 * k, y - 10.6 * k, 2.2 * k, 1.8 * k, alga);
  };
}

const AFOGADO: Figurino = {
  ...VETERANO,
  cabeca: cabecaAfogada(1.3),
  casaco: ['#4c7c80', '#345c62', '#244248', '#182d33'],
  manga: ['#a4ccb8', '#74a094', '#4e7670', '#345452'],
  faixa: ['#ffe08a', '#e8a848', '#a06430'],
  calca: ['#3c5c60', '#2c454a', '#1e3236', '#142226'],
  canela: ['#a4ccb8', '#74a094', '#4e7670'],
  pele: ['#a4ccb8', '#74a094', '#4e7670'],
  gordo: 2.2,
  folego: 0.5,
  tamanho: 1.3,
  placas: undefined,
};

/** Capuz fundo e, no lugar do rosto, um vazio com uma chama pequena. */
function semRosto(k: number): (f: Folha, x: number, y: number) => void {
  const pano: Tons = ['#4f7c80', '#335a60', '#203e46', '#13272e'];
  return (f, x, y) => {
    f.membro(x - 2 * k, y - 9 * k, x - 6 * k, y + 3 * k, 4.6 * k, 3 * k, pano);
    f.membro(x + 0.6 * k, y - 8 * k, x + k, y - 4 * k, 6.4 * k, 6 * k, pano);
    f.membro(x - 2 * k, y - 12 * k, x - 7 * k, y - 14 * k, 2.6 * k, 0.6 * k, pano);
    f.membro(x + 2.6 * k, y - 6.8 * k, x + 2.8 * k, y - 4 * k, 4 * k, 3.6 * k, ['#0a1418', '#060d10']);
    f.membro(x + 3 * k, y - 4.4 * k, x + 3 * k, y - 4.4 * k, 1.5 * k, 1.5 * k, ['#ffd070', '#e08838']);
    f.membro(x + 3 * k, y - 5 * k, x + 3.2 * k, y - 7.4 * k, 1 * k, 0.3 * k, ['#fff6d0', '#ffd070']);
  };
}

const BARQUEIRO: Figurino = {
  ...CAPITAO,
  cabeca: semRosto(1.75),
  casaco: ['#3f666c', '#2b4a52', '#1c343c', '#11232a'],
  manga: ['#4f7c80', '#335a60', '#203e46', '#13272e'],
  gola: '#ffd070',
  faixa: ['#ffe08a', '#e8a848', '#a06430'],
  calca: ['#2b4a52', '#1c343c', '#11232a', '#0b181d'],
  canela: ['#2b4a52', '#1c343c', '#11232a'],
  sapato: ['#1c343c', '#0b181d'],
  pele: ['#8cb0a8', '#5f8480', '#40605e'],
  gordo: 0.6,
  folego: 0.6,
  tamanho: 1.8,
  capa: ['#2f5a60', '#1f4048', '#132a32'],
  placas: undefined,
};

/** Demônios da Caçada: pele escura, chifres e olhos acesos. */
function demonio(pele: Tons, roupa: Tons, k: number, chifre: number, gordo: number): Figurino {
  return {
    ...renegado(roupa, ['#ff8a5c', '#c83c44', '#7c2038']),
    cabeca: cabecaDeOgro(k, pele, '#ffe45c', chifre),
    cabecaEm: { x: 0, y: 0 },
    manga: pele,
    pele,
    calca: ['#4c3450', '#38253c', '#28192c', '#1b101f'],
    canela: pele,
    sapato: pele.slice(2),
    pano: null,
    gordo,
    folego: gordo < 0 ? 1 : 0.7,
    tamanho: k,
  };
}

/** Base dos chefes da Caçada: cada um troca cabeça, cores e o que carrega. */
function chefeDaNoite(pele: Tons, roupa: Tons, faixa: Tons, tamanho: number, gordo: number): Figurino {
  return {
    ...demonio(pele, roupa, tamanho, 0, gordo),
    gola: faixa[0],
    faixa,
    calca: roupa.slice(1),
    folego: gordo > 1 ? 0.6 : 0.85,
  };
}

const PELE_DE_CASCO: Tons = ['#b8c890', '#84986c', '#586c50', '#384838'];

/** Demônio-cágado: anda curvado sob uma casca com musgo e pedras. */
const CASCO_VELHO: Figurino = {
  ...chefeDaNoite(PELE_DE_CASCO, ['#8c7454', '#645040', '#443630', '#2c2424'], ['#f0e0b0', '#c0a468', '#806440'], 1.6, 2),
  cabeca: (f, x, y) => {
    f.membro(x - 1, y + 1, x + 6, y - 6, 5, 5, PELE_DE_CASCO);
    f.membro(x + 5, y - 8, x + 8, y - 7, 7, 6, PELE_DE_CASCO);
    // Bico em gancho e olho pesado.
    f.membro(x + 13, y - 7, x + 17, y - 3, 2.6, 0.8, ['#fff0c8', '#d8bc84', '#987850']);
    f.caixa(x + 7, y - 2, 8, 1, '#28322c');
    f.membro(x + 9, y - 10, x + 9, y - 10, 2, 1.6, ['#fff8c0', '#ffc848']);
    f.caixa(x + 9, y - 11, 1, 3, '#281c1c');
    f.caixa(x + 6, y - 13, 7, 2, PELE_DE_CASCO[3]);
    f.tufo(x + 1, y - 13, 6, 3, ['#c8f090', '#78b458', '#44803c', '#2c5434'], 4);
  },
  costas: (f, x, y, k) => {
    const casco: Tons = ['#d8b068', '#9c7440', '#684c34', '#402c28'];
    f.membro(x - 7 * k, y + 1 * k, x - 6 * k, y + 13 * k, 9 * k, 7.6 * k, ['#f0dca0', '#b89860', '#786040']);
    f.membro(x - 8 * k, y + 1 * k, x - 7 * k, y + 12 * k, 8.4 * k, 7 * k, casco);
    // Placas do casco.
    for (const [dx, dy] of [[-12, -2], [-6, -4], [-14, 5], [-8, 4], [-12, 12], [-7, 12]]) {
      f.membro(x + dx * k, y + dy * k, x + dx * k, y + (dy + 1) * k, 2.7 * k, 2.5 * k, ['#402c28']);
      f.membro(x + dx * k, y + dy * k, x + dx * k, y + (dy + 0.6) * k, 2.2 * k, 2 * k, casco);
    }
    f.tufo(x - 8 * k, y - 7 * k, 6 * k, 2.4 * k, ['#c8f090', '#78b458', '#44803c', '#2c5434'], 8);
    for (const dx of [-13, -4]) f.membro(x + dx * k, y - 6 * k, x + (dx - 0.6) * k, y - 10 * k, 1.8 * k, 0.6 * k, ['#e0e4ec', '#a0a8b8', '#687080']);
  },
};

const CASCA_DE_ARVORE: Tons = ['#c49468', '#8c6448', '#5c4038', '#38282c'];
const FOLHA: Tons = ['#d0f088', '#7cbc50', '#447c3c', '#2a5030'];

/** Demônio-árvore: rosto de madeira clara, galhada florida e saia de raízes. */
const MAE_RAIZ: Figurino = {
  ...chefeDaNoite(CASCA_DE_ARVORE, ['#6c9450', '#4c7040', '#345034', '#203428'], ['#ffd0e0', '#f088b0', '#a84c7c'], 1.6, -0.2),
  cabeca: (f, x, y) => {
    // Galhada.
    for (const s of [-1, 1]) {
      const px = x + 1 + s * 4;
      f.membro(px, y - 16, px + s * 6, y - 25, 1.7, 1.2, CASCA_DE_ARVORE);
      f.membro(px + s * 6, y - 25, px + s * 5, y - 31, 1.2, 0.5, CASCA_DE_ARVORE);
      f.membro(px + s * 4, y - 22, px + s * 11, y - 26, 1.1, 0.5, CASCA_DE_ARVORE);
      for (const [dx, dy] of [[5, -31], [11, -26], [7, -25]]) f.tufo(px + s * dx, y + dy, 3.4, 2.6, ['#fff0f8', '#ffb0d0', '#e070a0', '#984870'], dx + s);
    }
    // Cabelo de folhas, rosto liso de madeira e olhos ocos acesos.
    f.tufo(x - 3, y - 6, 7, 11, FOLHA, 3);
    f.membro(x + 1, y - 9, x + 2, y - 5, 7, 5.6, ['#f8dcb0', '#d8a878', '#a07454', '#6c4c40']);
    f.tufo(x, y - 15, 9, 4, FOLHA, 7);
    for (const dx of [1, 6]) {
      f.caixa(x + dx, y - 10, 3, 3, '#3c2028');
      f.caixa(x + dx + 1, y - 9, 1, 2, '#c8ff70');
    }
    f.caixa(x + 3, y - 4, 4, 1, '#6c3c38');
    f.caixa(x, y - 13, 1, 3, '#a07454');
  },
  frente: (f, x, y, k) => {
    // Saia de raízes que tocam o chão.
    for (const [dx, fim, r] of [[-7, -10, 1.6], [-4, -5, 2], [-1, 0, 2.2], [2, 4, 2], [5, 9, 1.6]]) {
      f.membro(x + dx * 0.7 * k, y - 1 * k, x + dx * k, y + 8 * k, r * k, r * 0.8 * k, CASCA_DE_ARVORE);
      f.membro(x + dx * k, y + 8 * k, x + fim * k, y + 15 * k, r * 0.8 * k, 0.5 * k, CASCA_DE_ARVORE);
    }
    f.tufo(x, y - k, 7 * k, 2.4 * k, FOLHA, 5);
  },
};

const CARVAO: Tons = ['#6c5458', '#443238', '#2c2028', '#1a121c'];

/** Demônio de carvão rachado, com três brasas acesas no lugar dos chifres. */
const TRES_BRASAS: Figurino = {
  ...chefeDaNoite(CARVAO, ['#c84c38', '#94303a', '#641f34', '#40142a'], ['#fff0a0', '#ffb040', '#d86028'], 1.5, 0.1),
  cabeca: (f, x, y) => {
    f.membro(x + 1, y - 9, x + 2, y - 6, 7.4, 6, CARVAO);
    // Rachaduras acesas.
    for (const [x0, y0, x1, y1] of [[-4, -13, -1, -8], [-1, -8, -4, -4], [6, -15, 5, -12]]) f.membro(x + x0, y + y0, x + x1, y + y1, 0.7, 0.5, ['#ff9030']);
    for (const dx of [1, 6]) f.membro(x + dx, y - 9, x + dx + 2, y - 8, 1.4, 1.1, ['#fffbd0', '#ffd050']);
    f.caixa(x + 1, y - 4, 7, 2, '#ff8c30');
    for (const dx of [2, 4, 6]) f.caixa(x + dx, y - 4, 1, 2, '#1a121c');
    // As três brasas, com a chama subindo.
    for (const [dx, dy, r] of [[-8, -17, 2.8], [1, -22, 3.4], [10, -17, 2.8]]) {
      f.membro(x + dx, y + dy, x + dx - 1.5, y + dy - r * 2.6, r, 0.5, ['#ffd860', '#ff8030', '#c83c30']);
      f.membro(x + dx, y + dy + 0.5, x + dx - 0.6, y + dy - r * 1.2, r * 0.6, 0.4, ['#fffbe0', '#ffe890']);
    }
  },
  frente: (f, x, y, k) => {
    for (const [x0, y0, x1, y1] of [[-2, -9, 1, -6], [1, -6, -1, -4], [3, -10, 4, -7]]) f.membro(x + x0 * k, y + y0 * k, x + x1 * k, y + y1 * k, 0.5 * k, 0.4 * k, ['#ff9030', '#ffd060']);
  },
  capa: ['#a83838', '#702434', '#48182c'],
};

/** Dama pálida de vestido escuro, com a boca redonda cheia de dentes. */
const SANGUESSUGA: Figurino = {
  ...chefeDaNoite(['#f8e4ec', '#d8b0c8', '#a07898', '#6c4c70'], ['#84304c', '#5c1f3c', '#3c142e', '#260c20'], ['#ffe8b0', '#e0a850', '#985c38'], 1.55, 0),
  cabeca: (f, x, y) => {
    const cabelo: Tons = ['#6c3850', '#401c34', '#2a1024', '#1a0a18'];
    f.membro(x - 4, y - 10, x - 9, y + 16, 5.4, 2, cabelo);
    f.membro(x, y - 11, x + 1, y - 9, 8.2, 7.4, cabelo);
    f.membro(x + 2.6, y - 8, x + 3, y - 4.6, 5.6, 4.6, ['#fff4f4', '#f0ccd8', '#bc90a8']);
    f.membro(x - 2, y - 14, x + 7, y - 12.6, 2.6, 1.6, cabelo);
    // Coques e pente dourado.
    for (const dx of [-7, 6]) f.membro(x + dx, y - 18, x + dx, y - 18, 4, 4, cabelo);
    f.membro(x - 7, y - 21, x + 6, y - 21, 0.9, 0.9, ['#ffe890', '#d8a040']);
    for (const dx of [1, 6]) f.caixa(x + dx, y - 9, 2, 2, '#e0203c');
    f.membro(x + 4, y - 3.4, x + 4, y - 3.4, 2.4, 2.4, ['#7c1430', '#3c0818']);
    for (const [dx, dy] of [[2, -5], [5, -5], [2, -2], [5, -2]]) f.ponto(x + dx, y + dy, '#fffbf0');
  },
  capa: ['#b83c54', '#7c2440', '#4c1830'],
};

/** Um rosto de máscara, virado para a frente. */
function mascara(f: Folha, x: number, y: number, r: number, tons: Tons, olho: string, triste: boolean): void {
  f.membro(x, y - r * 0.25, x, y + r * 0.4, r, r * 0.75, tons);
  for (const s of [-1, 1]) {
    f.caixa(x + s * r * 0.45 - 1, y - r * 0.2, 2, Math.max(1, Math.round(r * 0.28)), olho);
    f.ponto(x + s * r * 0.45 + (triste ? s : -s), y - r * 0.2 - 1, olho);
  }
  f.caixa(x - r * 0.35, y + r * 0.5, Math.round(r * 0.8), 1, olho);
  for (const s of [-1, 1]) f.ponto(x + s * r * 0.45, y + r * 0.5 + (triste ? 1 : -1), olho);
}

/** Ninguém viu o rosto dele: três máscaras na cabeça e outras penduradas no manto. */
const MIL_CARAS: Figurino = {
  ...chefeDaNoite(['#c8b8e8', '#9480c0', '#645490', '#403460'], ['#5c50a0', '#403878', '#2c2658', '#1c183c'], ['#ffe890', '#d8a840', '#906030'], 1.55, 0.5),
  cabeca: (f, x, y) => {
    const capuz: Tons = ['#54488c', '#383064', '#262048', '#181430'];
    f.membro(x, y - 11, x, y - 3, 10, 8, capuz);
    mascara(f, x - 7, y - 11, 5.4, ['#a8d8ff', '#6098d8', '#3c649c'], '#182440', true);
    mascara(f, x + 11, y - 12, 5, ['#ff9c88', '#d84c48', '#94303c'], '#3c1018', false);
    mascara(f, x + 3, y - 8, 7, ['#fffbf0', '#f0e4d8', '#bcacb4'], '#38203c', false);
    f.caixa(x + 2, y - 15, 3, 3, '#d8a840');
    // Fitas que prendem as máscaras.
    for (const s of [-1, 1]) f.membro(x + 2 + s * 8, y - 18, x + 2 + s * 11, y - 25, 0.8, 0.6, ['#ff8098', '#c84868']);
  },
  frente: (f, x, y, k) => {
    mascara(f, x - 4 * k, y + 5 * k, 3 * k, ['#d0f0a0', '#80b858', '#4c7c44'], '#20341c', false);
    mascara(f, x + 4 * k, y + 3 * k, 2.6 * k, ['#ffe890', '#e0b040', '#987030'], '#402c10', true);
  },
  capa: ['#6c60b0', '#484080', '#302a5c'],
};

const CASCO_DE_LACRAIA: Tons = ['#ffb060', '#dc6034', '#90302c', '#581c28'];

/** Rainha de carapaça laranja, com a cauda de lacraia erguida atrás dela. */
const LACRAIA: Figurino = {
  ...chefeDaNoite(['#e8b0a0', '#b87468', '#804c50', '#54323c'], ['#6c2c3c', '#4c1c30', '#341226', '#200a1a'], ['#d8f070', '#94b838', '#5c7828'], 1.55, 0),
  cabeca: (f, x, y) => {
    // Antenas, elmo de carapaça e presas.
    for (const [dx, ex, ey] of [[-2, -14, -26], [4, 15, -28]]) {
      f.membro(x + dx, y - 15, x + (dx + ex) / 2, y - 25, 1, 0.8, CASCO_DE_LACRAIA);
      f.membro(x + (dx + ex) / 2, y - 25, x + ex, y + ey, 0.8, 0.5, CASCO_DE_LACRAIA);
    }
    f.membro(x + 1, y - 7, x + 2, y - 4.6, 6, 5, ['#f0c0a8', '#c08074', '#885054']);
    f.membro(x - 1, y - 12, x + 3, y - 12, 7, 6, CASCO_DE_LACRAIA);
    f.membro(x - 6, y - 9, x - 7, y - 1, 3.4, 2, CASCO_DE_LACRAIA);
    for (const dx of [-5, 0, 5]) f.membro(x + dx + 1, y - 17, x + dx + 1, y - 22 + Math.abs(dx) * 0.4, 1.4, 0.4, ['#fff0a0', '#f0b848', '#a87030']);
    for (const dx of [1, 6]) f.membro(x + dx, y - 7, x + dx + 1.6, y - 7, 1.2, 1.2, ['#f0ff90', '#b8e038']);
    for (const dx of [0, 7]) f.membro(x + dx, y - 3, x + 3.6 + (dx ? 1 : -1), y + 2, 1.6, 0.5, ['#fff4d0', '#e0b878', '#a07048']);
  },
  costas: (f, x, y, k) => {
    // A cauda sai de baixo, sobe atrás das costas e curva por cima.
    const gomos = 11;
    for (let i = 0; i < gomos; i++) {
      const t = i / (gomos - 1);
      const a = 2.0 + t * 2.4;
      const px = x + (-4 + Math.cos(a) * 14 + t * 4) * k;
      const py = y + (6 - Math.sin(a - 0.4) * 0 - t * 22 + Math.sin(t * Math.PI) * 2) * k;
      const r = (3.2 - t * 1.4) * k;
      for (const s of [-1, 1]) f.membro(px, py, px + s * (r + 3 * k), py + 2 * k, 0.8 * k, 0.3 * k, ['#ffe088', '#d09038']);
      f.membro(px, py, px, py, r, r, CASCO_DE_LACRAIA);
      f.membro(px - r * 0.4, py - r * 0.5, px + r * 0.4, py - r * 0.5, 0.4 * k, 0.4 * k, ['#ffe0a0']);
      if (i === gomos - 1) for (const s of [0, 1]) f.membro(px, py, px + (3 + s * 2) * k, py - (4 - s * 3) * k, 1.1 * k, 0.3 * k, ['#d8f070', '#94b838']);
    }
  },
  placas: { tons: CASCO_DE_LACRAIA, friso: '#ffe088' },
};

const PELE_DE_TAMBOR: Tons = ['#90a8f0', '#5c70c4', '#3c4c90', '#283064'];

/** Demônio barrigudo de um olho só: a barriga é o tambor. */
const TAMBOR: Figurino = {
  ...chefeDaNoite(PELE_DE_TAMBOR, PELE_DE_TAMBOR, ['#ffd860', '#d89030', '#905428'], 1.65, 2.8),
  cabeca: (f, x, y) => {
    const juba: Tons = ['#fff0f8', '#d8c4e0', '#9c88b0', '#6c5c84'];
    f.tufo(x - 3, y - 9, 11, 9, juba, 6);
    f.membro(x + 2, y - 7, x + 3, y - 5, 7.6, 6.6, PELE_DE_TAMBOR);
    f.tufo(x, y - 16, 9, 4.4, juba, 11);
    f.membro(x + 3, y - 16, x + 4, y - 25, 2.4, 0.5, ['#fff4d8', '#e0c49c', '#a88464']);
    // O olho único, bem grande.
    f.membro(x + 5, y - 9, x + 5, y - 9, 3.8, 3.8, ['#ffffff', '#f0e8d0']);
    f.membro(x + 6, y - 9, x + 6, y - 9, 1.9, 1.9, ['#f04848', '#a82034']);
    f.caixa(x + 6, y - 10, 1, 2, '#200c18');
    f.caixa(x, y - 3, 10, 2, '#201838');
    for (const dx of [1, 8]) f.membro(x + dx, y - 1, x + dx, y - 5, 1.2, 0.4, ['#fff4d8', '#e0c49c']);
  },
  frente: (f, x, y, k) => {
    // Tambor de laca vermelha, com o couro virado para quem apanha.
    const [cx, cy] = [x + 3 * k, y - 4 * k];
    f.membro(cx - 5 * k, cy, cx, cy, 7.6 * k, 8 * k, ['#ff7860', '#c83c44', '#842438', '#501828']);
    f.membro(cx + 1.4 * k, cy, cx + 1.4 * k, cy, 6.8 * k, 6.8 * k, ['#fff8e0', '#f0dcb4', '#c8a880']);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      f.caixa(cx + 1.4 * k + Math.cos(a) * 6.8 * k, cy + Math.sin(a) * 6.8 * k, 2, 2, i % 2 ? '#ffe070' : '#a86c30');
    }
    // Três gotas em volta de um ponto.
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4;
      const [px, py] = [cx + 1.4 * k + Math.cos(a) * 2.6 * k, cy + Math.sin(a) * 2.6 * k];
      f.membro(px, py, px + Math.cos(a + 1.7) * 1.9 * k, py + Math.sin(a + 1.7) * 1.9 * k, 1.3 * k, 0.4 * k, ['#5c3c94', '#40286c']);
    }
  },
  calca: ['#f0b850', '#c08434', '#80502c', '#543428'],
};

/** Ferreira de braços fortes, coque alto e avental de couro queimado. */
const TOMO: Figurino = {
  ...renegado(['#c86a4c', '#a04c40', '#743438', '#50242e'], ['#ffe7a0', '#e8b95c', '#a87434']),
  cabeca: [
    '.....kkk.......',
    '....kKhKk......',
    '....kKKKk......',
    '...kkkkkkkk....',
    '..kKKhhKKKKk...',
    '..ffffffffffff.',
    '..FFfFFFfFFFF..',
    '..kKkssssssk...',
    '..kKSsBsBBs....',
    '..kkSssesses...',
    '...kSrsssrss...',
    '....SssBBss....',
    '.....SSsss.....',
  ],
  cores: { k: '#3a1f2c', K: '#5c3040', h: '#8c5058', s: '#e0a078', S: '#ac7058', B: '#2a1c26', e: '#2a1c26', r: '#d87c68', f: '#e8574c', F: '#a83440' },
  cabecaEm: { x: -8, y: -13 },
  manga: ['#e0a078', '#ac7058', '#7c4c44', '#5a3438'],
  gola: '#ffe7a0',
  faixa: ['#a8744c', '#7c5038', '#54342c'],
  calca: ['#a8744c', '#7c5038', '#54342c', '#3a2424'],
  pele: ['#e0a078', '#ac7058', '#7c4c44'],
  pano: null,
  gordo: 1.5,
  tamanho: 1.04,
};

/** Barqueira do mangue: chapéu largo, capa curta de palha e lenço cor de lampião. */
const UMI: Figurino = {
  ...renegado(['#5cb0a4', '#3c8880', '#2a6462', '#1e4649'], ['#ffd070', '#e09a40', '#985c2c']),
  cabeca: [
    '......FF.......',
    '....FFffFF.....',
    '..FFffffffFF...',
    'FFfffffffffffF.',
    'FggggggggggggF.',
    '..kKkssksskk...',
    '..kKSsssssss...',
    '..kKSsBssBs....',
    '..kKSsessesk...',
    '..kKkSrssrsk...',
    '...kK.SsssS....',
    '...kKk.SSs.....',
    '....kK.........',
  ],
  cores: { k: '#1c2c3c', K: '#2f4c60', s: '#c48c68', S: '#94604c', B: '#1c2430', e: '#2f8a7c', r: '#d07860', f: '#f0dca0', F: '#c4a060', g: '#8c6c44' },
  cabecaEm: { x: -8, y: -13 },
  manga: ['#c48c68', '#94604c', '#6a443c'],
  faixa: ['#ffd070', '#e09a40', '#985c2c'],
  calca: ['#3f6478', '#2f4c60', '#223848', '#172632'],
  canela: ['#c48c68', '#94604c', '#6a443c'],
  pele: ['#c48c68', '#94604c', '#6a443c'],
  pano: { tons: ['#ffd070', '#e09a40', '#985c2c'], tamanho: 14, altura: 1 },
  gordo: 0,
};

const FIGURINOS: Record<string, Figurino> = {
  foguista: foguista(['#d86c44', '#ac4838', '#7c3034', '#54222c'], ['#fff4e4', '#dcc4b0', '#a48c80']),
  foguistaArmado: { ...foguista(['#7c5c94', '#5c4274', '#422e56', '#2e203e'], ['#ffe08a', '#e8a848', '#a06430']), tamanho: 1.2 },
  cinzento: CINZENTO,
  caldeireiro: CALDEIREIRO,
  ogro: OGRO,
  pescador: pescador(['#4f98a0', '#36747e', '#25545e', '#193a43'], ['#ffe08a', '#e8a848', '#a06430']),
  pescadorArmado: { ...pescador(['#e0c890', '#b89a68', '#867048', '#5c4c36'], ['#ff9a7c', '#d05c4c', '#8c343c']), tamanho: 1.2 },
  zarabatana: ZARABATANA,
  afogado: AFOGADO,
  barqueiro: BARQUEIRO,
  demonio: demonio(['#e06a7c', '#ac4060', '#742a4a', '#4c1c36'], ['#5c4a78', '#44345c', '#302444', '#20182e'], 1, 4, 0.3),
  cascoVelho: CASCO_VELHO,
  maeRaiz: MAE_RAIZ,
  tresBrasas: TRES_BRASAS,
  sanguessuga: SANGUESSUGA,
  milCaras: MIL_CARAS,
  lacraia: LACRAIA,
  tambor: TAMBOR,
  demonioVeloz: demonio(['#8c9cdc', '#5f6cb0', '#424a80', '#2c3058'], ['#4c4468', '#383250', '#28233a', '#1a1626'], 0.9, 6, -0.4),
  demonioBruto: demonio(['#d8945c', '#a4603c', '#6e3e30', '#482826'], ['#6c3040', '#4c2030', '#341622', '#220e18'], 1.3, 3, 2.2),
  tomo: TOMO,
  umi: UMI,
  sentinela: SENTINELA,
  sentinelaArmada: { ...SENTINELA_ARMADA, tamanho: 1.2 },
  arqueiro: ARQUEIRO,
  monge: MONGE,
  guardiao: GUARDIAO,
  vulto: vulto(['#5c74b0', '#40548c', '#2c3c68', '#1c2848'], ['#a8fff0', '#5fd0c0', '#348c8c']),
  vultoArmado: { ...vulto(['#e8ecf8', '#b4bcd8', '#8088ac', '#565e80'], ['#ffc0e0', '#e070a8', '#9c3c74']), tamanho: 1.2 },
  maceiro: MACEIRO,
  guardaLua: GUARDA_LUA,
  tecela: TECELA,
  kiba: KIBA,
  corujao: CORUJAO,
  ceifeiro: CEIFEIRO,
  lanceiro: lanceiro(['#6fa8dc', '#4a80b8', '#335a88', '#243f62'], ['#e0685c', '#bd443f', '#8f2f35']),
  batedor: { ...lanceiro(['#ffd76a', '#dba53c', '#a37228', '#74501f'], ['#4fc0b4', '#2f968f', '#22716f']), tamanho: 1.2 },
  couracado: COURACADO,
  brejeiro: BREJEIRO,
  heroi: REN,
  espadachim: renegado(['#e0685c', '#bd443f', '#8f2f35', '#66222c'], ['#f4e9d8', '#cbb79c', '#9a836c']),
  armado: { ...renegado(['#4fc0b4', '#2f968f', '#22716f', '#195254'], ['#ffd76a', '#dba53c', '#a37228']), tamanho: 1.2 },
  elite: VETERANO,
  capitao: CAPITAO,
  rubro: RUBRO,
};

/** O raro veste azul vivo com dourado e é um pouco maior que os iguais a ele. */
const SUFIXO_RARO = '_raro';
export const nomeDoRaro = (especie: IdInimigo): string => especie + SUFIXO_RARO;
const AZUL: Tons = ['#8ac4ff', '#3f86f4', '#2456bc', '#18397e'];
const OURO: Tons = ['#fff0a8', '#ffcf5c', '#c08a30', '#7c5420'];

function figurinoDe(nome: string): Figurino {
  if (!nome.endsWith(SUFIXO_RARO)) return FIGURINOS[nome];
  const base = FIGURINOS[nome.slice(0, -SUFIXO_RARO.length)];
  return {
    ...base,
    casaco: AZUL,
    manga: base.manga === base.pele ? base.manga : AZUL,
    gola: OURO[0],
    faixa: OURO,
    pano: base.pano && { ...base.pano, tons: OURO },
    tamanho: (base.tamanho ?? 1) * 1.14,
  };
}

const maos = new Map<string, Ponto>();

/** Onde fica a mão da arma em cada quadro, a partir dos pés. */
export function maoDaArma(quadro: string): Ponto {
  return maos.get(quadro) ?? { x: 7, y: -17 };
}

/** Um pedaço do trabalho por movimento, para dar para espalhar entre quadros. */
export function movimentosDe(cena: Phaser.Scene, nome: string): (() => void)[] {
  return (Object.keys(QUADROS) as Movimento[])
    .filter((movimento) => !cena.textures.exists(`${nome}_${movimento}_0`))
    .map((movimento) => () => desenharMovimento(cena, nome, movimento));
}

export function criarPersonagem(cena: Phaser.Scene, nome: string): void {
  for (const desenhar of movimentosDe(cena, nome)) desenhar();
}

function registrar(cena: Phaser.Scene, quadro: string, p: Pose, figurino: Figurino): Folha {
  const folha = boneco(p, figurino);
  folha.registrar(cena, quadro);
  // O sprite é centrado na própria largura, não no corpo.
  const mao = crescer(p, figurino.tamanho ?? 1, folha.largura, folha.altura).maoFrente;
  maos.set(quadro, { x: Math.round(mao.x - folha.largura / 2), y: Math.round(mao.y - (folha.altura - 2)) });
  return folha;
}

function desenharMovimento(cena: Phaser.Scene, nome: string, movimento: Movimento): void {
  // No golpe há um quadro entre cada pose e a seguinte.
  if (movimento === 'atacar' && !ehLobo(nome as IdInimigo)) {
    for (let i = 0.5; i < QUADROS.atacar - 1; i++) registrar(cena, `${nome}_atacar_${i}`, pose('atacar', i, 1), figurinoDe(nome));
  }
  const quantos = movimento === 'andar' && ehLobo(nome as IdInimigo) ? QUADROS_DO_GALOPE : QUADROS[movimento];
  for (let i = 0; i < quantos; i++) {
    const quadro = `${nome}_${movimento}_${i}`;
    if (ehLobo(nome as IdInimigo)) {
      lobo(movimento, i, nome).registrar(cena, quadro);
      continue;
    }
    const figurino = figurinoDe(nome);
    if (movimento === 'cair' && i >= 3) {
      boneco(DEITADO, figurino).deitar(i === 3 ? 2 : 0).registrar(cena, quadro);
      continue;
    }
    const folha = registrar(cena, quadro, pose(movimento, i, figurino.folego), figurino);
    if (quadro.endsWith('_parado_0')) {
      retratoDe(folha, figurino.tamanho ?? 1).registrar(cena, `retrato_${nome}`);
    }
  }
}

function retratoDe(folha: Folha, k: number): Folha {
  const lado = Math.round(20 * k) + 4;
  const topo = folha.altura - 2 - Math.round(42 * k) - (k > 1.5 ? 8 : 0);
  return folha.recortar(Math.round(folha.largura / 2 - lado / 2), Math.max(0, topo), lado, lado);
}

/** Sem a beirada que só serve para o movimento. */
const deCorpoInteiro = (folha: Folha): Folha => folha.recortar(REN.beira!, 0, L, folha.altura);

/** Os quadros fixos de Ren: retrato, introdução e queda. De pé ele é desenhado na hora, em ren.ts. */
export function criarHeroi(cena: Phaser.Scene): void {
  for (const movimento of ['parado', 'cair'] as const) desenharMovimento(cena, 'heroi', movimento);
  deCorpoInteiro(boneco(pose('parado', 0, 1), REN)).registrar(cena, 'heroi_vestido');
}

export const LARGURA_DE_REN = L + REN.beira! * 2;
export const ALTURA_DE_REN = A + REN.sobra!;
export const desenharRen = (p: Pose, veste: Veste): Folha => boneco(p, renCom(veste));

let vestidoAgora = '';

/** Refaz os quadros fixos quando a roupa muda: caído, retrato e corpo inteiro para a bolsa. Diz se mudou. */
export function vestirHeroi(texturas: Phaser.Textures.TextureManager, veste: Veste): boolean {
  const chave = `${veste.cabeca} ${veste.corpo}`;
  if (chave === vestidoAgora) return false;
  vestidoAgora = chave;
  const pintar = (nome: string, folha: Folha) => folha.pintarEm(texturas.get(nome) as Phaser.Textures.CanvasTexture);
  const inteiro = desenharRen(pose('parado', 0, 1), veste);
  pintar('heroi_vestido', deCorpoInteiro(inteiro));
  pintar('retrato_heroi', retratoDe(inteiro, 1));
  const caido = desenharRen(DEITADO, veste);
  pintar('heroi_cair_3', caido.deitar(2));
  pintar('heroi_cair_4', caido.deitar(0));
  return true;
}
