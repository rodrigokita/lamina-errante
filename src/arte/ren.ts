/** Ren de pé, em qualquer instante do movimento: parado, correndo e golpeando se misturam sem saltos. */
import type { Ponto } from '../sistemas/espaco';
import { curva, entre, pertoDe } from './curva';
import { PEGADA, type Jeito } from './pegadas';
import { misturar, pose, QUADROS, type Pose } from './personagens';

export interface Postura {
  pose: Pose;
  giro: number;
  /** Lado do fio: 1 para baixo, -1 para cima e, entre os dois, a lâmina virando. */
  fio: number;
  /** Comprimento aparente da lâmina: no corte deitado ela encurta quando aponta para quem olha. */
  alonga: number;
  /** Onde fica a mão com a espada guardada; a bainha não sai daí durante o golpe. */
  cintura: Ponto;
  giroGuardada: number;
}

export interface Momento {
  jeito: Jeito;
  /** De 0, parado, a 1, correndo. */
  corrida: number;
  /** Passadas dadas; seis fecham uma volta das pernas. */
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
const CHAO = 46;
const MEIO = 24;
const em = ([x, y]: readonly [number, number]): Ponto => ({ x: MEIO + x, y: CHAO + y });
const mais = (p: Ponto, x: number, y: number): Ponto => ({ x: p.x + x, y: p.y + y });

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
  const pernas = pose('andar', (passo * QUADROS.andar) / 6, 1);
  const altura = pernas.quadril.y - (CHAO - 17);
  const correr: Pose = {
    ...pernas,
    maoFrente: mais(em(correndo.mao), Math.sin((passo * Math.PI * 2) / 3) * 0.8, altura),
    maoTras: mais(em(correndo.outra), 0, altura),
    inclina: correndo.inclina,
  };
  // A lâmina balança junto com o fôlego, um pouco atrasada, e quica com as passadas.
  const giroParado = parado.giro + Math.sin(folego - 0.9) * (jeito === 'arco' ? 1.5 : 5);
  const giroCorrendo = correndo.giro + Math.sin((passo * Math.PI * 2) / 3 - 0.6) * 4;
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
    fio = por(de.fio, poses.map((g) => (Math.cos((g.giro * Math.PI) / 180) < -0.01 && g.giro > 0 ? base.fio : 1)), base.fio);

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
  const cintura = mais(base.pose.maoFrente, p.quadril.x - base.pose.quadril.x, p.quadril.y - base.pose.quadril.y);
  if (!golpe) return { pose: p, giro, fio, alonga: 1, cintura, giroGuardada: base.giro };
  const rad = (giro * Math.PI) / 180;
  const x = Math.cos(rad);
  const y = Math.sin(rad) * (1 - ACHATA * deitado);
  return { pose: p, giro: (Math.atan2(y, x) * 180) / Math.PI, fio, alonga: Math.hypot(x, y), cintura, giroGuardada: base.giro };
}

/** Cambaleia e cai de joelhos. `t` vai de 0 a 1. */
export function renCaindo(t: number, onda: number): Pose {
  const i = Math.min(1.999, t * 2);
  return { ...misturar(pose('cair', Math.floor(i), 1), pose('cair', Math.floor(i) + 1, 1), i % 1), onda };
}
