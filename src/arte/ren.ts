/** Ren de pé, em qualquer instante do movimento: parado, correndo e golpeando se misturam sem saltos. */
import type { Ponto } from '../sistemas/espaco';
import { curva, entre, pertoDe, volta } from './curva';
import { PEGADA, type Jeito } from './pegadas';
import { misturar, pose, type Pose } from './personagens';

export interface Postura {
  pose: Pose;
  giro: number;
  /** Lado do fio: 1 para baixo, -1 para cima. Troca de uma vez: virando aos poucos a lâmina sumia. */
  fio: number;
  /** Comprimento aparente da lâmina: no corte deitado ela encurta quando aponta para quem olha. */
  alonga: number;
}

export interface Momento {
  jeito: Jeito;
  /** De 0, parado, a 1, correndo. */
  corrida: number;
  /** Voltas das pernas já dadas. */
  passo: number;
  /** Fase da respiração e do pano, em radianos. */
  folego: number;
  onda: number;
  /** Segundos desde que o golpe começou e como ele estava nessa hora. */
  golpe: { passou: number; de: Postura } | null;
  /** De 0 a 1: encolhido por ter levado um golpe. */
  dor: number;
}

/** Quanto um círculo deitado no ar parece achatado na tela. */
const ACHATA = 0.62;
export const CHAO = 46;
const MEIO = 24;
const em = ([x, y]: readonly [number, number]): Ponto => ({ x: MEIO + x, y: CHAO + y });
const mais = (p: Ponto, x: number, y: number): Ponto => ({ x: p.x + x, y: p.y + y });

/**
 * Corrida de passada longa: salto com as pernas abertas, pouso, corpo agachado na troca e empurrão. A outra
 * metade da volta troca as pernas. O pé apoiado recua na velocidade do chão, para não escorregar.
 */
const PASSADA = [
  { frente: [15, 5], tras: [-15, 7], quadril: 18 },
  { frente: [11, 0], tras: [-12, 8], quadril: 15.5 },
  { frente: [-1, 0], tras: [3, 5], quadril: 13 },
  { frente: [-13, 1], tras: [8, 5], quadril: 15.5 },
] as const;
/** Chão andado em uma volta completa das pernas. */
export const CHAO_POR_VOLTA = 102;
/** Vaivém do braço livre em uma volta, para trás e para a frente. */
const BRACO = [-6, -9, -6, 0, 7, 8, 4, -2];

function correndoEm(voltas: number): Pose {
  const n = PASSADA.length;
  const t = voltas * n * 2;
  const v = (qual: (i: number) => number) => volta(Array.from({ length: n * 2 }, (_, i) => qual(i)), t);
  const pe = (perna: 'frente' | 'tras'): Ponto => {
    const outra = perna === 'frente' ? 'tras' : 'frente';
    const de = (i: number) => PASSADA[i % n][i < n ? perna : outra];
    return { x: MEIO + v((i) => de(i)[0]), y: CHAO - Math.max(0, v((i) => de(i)[1])) };
  };
  return {
    ...pose('andar', 0, 1),
    quadril: { x: MEIO, y: CHAO - v((i) => PASSADA[i % n].quadril) },
    peFrente: pe('frente'),
    peTras: pe('tras'),
    vento: 0.9,
  };
}

function descanso({ jeito, corrida, passo, folego }: Momento): Pick<Postura, 'pose' | 'giro' | 'fio'> {
  const { parado, correndo } = PEGADA[jeito];
  const base = pose('parado', 0, 1);
  const sobe = Math.sin(folego) * 0.7;
  const quieto: Pose = {
    ...base,
    quadril: mais(base.quadril, 0, parado.desce ?? 0),
    maoFrente: mais(em(parado.mao), 0, -sobe),
    maoTras: mais(em(parado.outra), 0, -sobe),
    peTras: { x: MEIO + parado.pes[0], y: CHAO },
    peFrente: { x: MEIO + parado.pes[1], y: CHAO },
    inclina: parado.inclina,
    vento: 0.22 + Math.sin(folego) * 0.08,
  };
  const corre = corrida > 0 ? correndoEm(passo) : base;
  const altura = corre.quadril.y - (CHAO - 17);
  // Com as duas mãos no cabo nenhum braço sobra para bombear.
  const braco = jeito === 'queda' ? 0 : volta(BRACO, passo * BRACO.length);
  const correr: Pose = {
    ...corre,
    maoFrente: mais(em(correndo.mao), -braco * 0.12, altura),
    maoTras: mais(em(correndo.outra), braco, altura - Math.max(0, braco) * 0.3),
    inclina: correndo.inclina,
  };
  // A lâmina balança junto com o fôlego, um pouco atrasada, e quica com as passadas.
  const giroParado = parado.giro + Math.sin(folego - 0.9) * (jeito === 'arco' ? 1.5 : 5);
  const giroCorrendo = correndo.giro + Math.sin(passo * Math.PI * 4 - 0.6) * 3;
  return {
    pose: misturar(quieto, correr, corrida),
    giro: entre(giroParado, giroCorrendo, corrida),
    fio: jeito === 'arco' ? -1 : 1,
  };
}

export function posturaDeRen(momento: Momento): Postura {
  const { jeito, corrida, golpe, dor, onda } = momento;
  const base = descanso(momento);
  let { giro, fio } = base;
  let p: Pose = { ...base.pose };
  let deitado = 0;
  if (golpe) {
    const { golpe: poses, duracao } = PEGADA[jeito];
    const { de, passou } = golpe;
    const quando = [0, ...poses.map((g) => g.quando), duracao];
    const por = (antes: number, valores: number[], depois: number) => curva(quando, [antes, ...valores, depois], passou);
    // Cada ângulo fica na volta mais perto do anterior, para a lâmina girar sempre pelo caminho curto.
    const giros = [pertoDe(de.giro, poses[0].giro)];
    for (const g of [...poses.map((g) => g.giro), base.giro]) giros.push(pertoDe(g, giros[giros.length - 1]));
    giro = curva(quando, giros, passou);
    deitado = por(0, poses.map((g) => g.deitado), 0);
    fio = por(de.fio, poses.map((g) => (Math.cos((g.giro * Math.PI) / 180) < -0.01 && g.giro > 0 ? base.fio : 1)), base.fio) < 0 ? -1 : 1;

    const quadrilBase = base.pose.quadril;
    // Em pé o quadril acompanha o golpe; correndo, quem manda são as pernas.
    const solto = 1 - corrida;
    const quadril = {
      x: quadrilBase.x + por(0, poses.map((g) => g.inclina), 0) * solto,
      y: quadrilBase.y + por(0, poses.map((g) => g.desce), 0) * solto,
    };
    const naoCorre = { x: MEIO, y: CHAO - 17 };
    const maoDe = (antes: Ponto, qual: 'mao' | 'outra', depois: Ponto): Ponto => {
      const dx = (quadrilBase.x - naoCorre.x) * corrida;
      const dy = (quadrilBase.y - naoCorre.y) * corrida;
      return {
        x: por(antes.x, poses.map((g) => MEIO + g[qual][0] + dx - g.inclina * corrida), depois.x),
        y: por(antes.y, poses.map((g) => CHAO + g[qual][1] + dy - g.desce * corrida), depois.y),
      };
    };
    p = {
      ...p,
      quadril,
      inclina: por(de.pose.inclina, poses.map((g) => g.inclina), base.pose.inclina),
      vento: por(de.pose.vento, poses.map((g) => g.vento), base.pose.vento),
      peFrente: mais(p.peFrente, por(0, poses.map((g) => g.frente - 2), 0) * solto, 0),
      peTras: mais(p.peTras, -por(0, poses.map((g) => g.tras - 2), 0) * solto, 0),
      maoFrente: maoDe(de.pose.maoFrente, 'mao', base.pose.maoFrente),
      maoTras: maoDe(de.pose.maoTras, 'outra', base.pose.maoTras),
    };
  }
  p.onda = onda;
  p.inclina -= dor * 4;
  p.quadril = mais(p.quadril, -dor * 1.5, 0);
  if (!golpe) return { pose: p, giro, fio, alonga: 1 };
  const rad = (giro * Math.PI) / 180;
  const x = Math.cos(rad);
  const y = Math.sin(rad) * (1 - ACHATA * deitado);
  return { pose: p, giro: (Math.atan2(y, x) * 180) / Math.PI, fio, alonga: Math.hypot(x, y) };
}

/** Cambaleia e cai de joelhos. `t` vai de 0 a 1. */
export function renCaindo(t: number, onda: number): Pose {
  const i = Math.min(1.999, t * 2);
  return { ...misturar(pose('cair', Math.floor(i), 1), pose('cair', Math.floor(i) + 1, 1), i % 1), onda };
}
