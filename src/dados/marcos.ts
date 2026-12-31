/** Força absorvida ao vencer cada região, e no topo da Torre. Medida com o robô (ferramentas/robo.ts). */
import type { Atributos, PorTipo } from './tipos';

const marco = (vida: number, regeneracao: number, dano: [number, number, number], defesa: [number, number, number]): Atributos => ({
  vida, regeneracao, dano: porTipo(dano), defesa: porTipo(defesa),
});
const porTipo = ([corte, perfuracao, impacto]: [number, number, number]): PorTipo => ({ corte, perfuracao, impacto });

export const MARCOS: Atributos[] = [
  marco(1000, 5.5, [150, 0, 0], [11, 0, 0]),
  marco(5700, 25, [280, 200, 0], [63, 0, 0]),
  marco(23_000, 88, [920, 200, 610], [63, 220, 0]),
  marco(66_000, 290, [3000, 400, 610], [63, 220, 590]),
  marco(160_000, 760, [4100, 3500, 610], [1200, 220, 590]),
  marco(390_000, 1900, [10_000, 3500, 3100], [1200, 3200, 590]),
  marco(1_800_000, 9100, [100_000, 3800, 3900], [1500, 22_000, 820]),
];

/** Os mesmos pontos até a versão 7 do progresso, quando os números cresciam umas sete vezes por região. */
export const MARCOS_ANTIGOS: Atributos[] = [
  marco(850, 4, [110, 0, 0], [7, 0, 0]),
  marco(5200, 17, [360, 450, 0], [60, 0, 0]),
  marco(35_000, 190, [2700, 450, 2600], [60, 450, 0]),
  marco(230_000, 1300, [52_000, 2700, 2600], [60, 450, 3100]),
  marco(1.9e6, 7300, [103_000, 233_000, 2600], [22_000, 450, 3100]),
  marco(1.3e7, 39_000, [1.4e6, 233_000, 547_000], [22_000, 147_000, 3100]),
  marco(6.6e8, 3.4e6, [1.2e8, 1.3e6, 3.2e6], [265_000, 8.2e6, 180_000]),
];
