/** Livro das Técnicas: três caminhos, comprados em ordem com tinta. */
export type IdCaminho = 'lamina' | 'sangue' | 'vento';

/** Frações: 0.05 é 5%. Técnicas iguais somam. */
export interface Bonus {
  critico: number;
  danoCritico: number;
  velocidade: number;
  dano: number;
  vida: number;
  regeneracao: number;
  /** Parte da vida curada ao derrotar um inimigo. */
  curaAoVencer: number;
  desvio: number;
  andar: number;
}

export interface Tecnica {
  nome: string;
  efeito: string;
  da: keyof Bonus;
  valor: number;
}

export const CAMINHOS: Record<IdCaminho, { nome: string; tecnicas: Tecnica[] }> = {
  lamina: {
    nome: 'Lâmina',
    tecnicas: [
      { nome: 'Fio Atento', efeito: '+5% de chance de golpe crítico', da: 'critico', valor: 0.05 },
      { nome: 'Pulso Solto', efeito: 'Armas 6% mais rápidas', da: 'velocidade', valor: 0.06 },
      { nome: 'Corte Fundo', efeito: 'Crítico causa +25% de dano', da: 'danoCritico', valor: 0.25 },
      { nome: 'Olho do Fio', efeito: '+5% de chance de golpe crítico', da: 'critico', valor: 0.05 },
      { nome: 'Mão de Chuva', efeito: 'Armas 8% mais rápidas', da: 'velocidade', valor: 0.08 },
      { nome: 'Lâmina Errante', efeito: '+15% de dano em tudo', da: 'dano', valor: 0.15 },
    ],
  },
  sangue: {
    nome: 'Sangue',
    tecnicas: [
      { nome: 'Peito Firme', efeito: '+10% de vida', da: 'vida', valor: 0.1 },
      { nome: 'Fôlego Longo', efeito: 'Regenera o dobro', da: 'regeneracao', valor: 1 },
      { nome: 'Sede Mansa', efeito: 'Cura 2% da vida a cada inimigo vencido', da: 'curaAoVencer', valor: 0.02 },
      { nome: 'Raiz Funda', efeito: '+15% de vida', da: 'vida', valor: 0.15 },
      { nome: 'Sede Funda', efeito: 'Cura mais 3% a cada inimigo vencido', da: 'curaAoVencer', valor: 0.03 },
      { nome: 'Coração de Pedra', efeito: '+20% de vida', da: 'vida', valor: 0.2 },
    ],
  },
  vento: {
    nome: 'Vento',
    tecnicas: [
      { nome: 'Passo de Folha', efeito: '5% de chance de desviar de um golpe', da: 'desvio', valor: 0.05 },
      { nome: 'Pé Ligeiro', efeito: 'Anda 6% mais rápido', da: 'andar', valor: 0.06 },
      { nome: 'Corpo de Junco', efeito: '+5% de chance de desviar', da: 'desvio', valor: 0.05 },
      { nome: 'Vento nas Costas', efeito: 'Anda 8% mais rápido', da: 'andar', valor: 0.08 },
      { nome: 'Sombra Fina', efeito: '+6% de chance de desviar', da: 'desvio', valor: 0.06 },
      { nome: 'Dono do Vento', efeito: '+8% de chance de desviar', da: 'desvio', valor: 0.08 },
    ],
  },
};

export const custoDaTecnica = (nivel: number): number => Math.round(20 * 1.6 ** nivel);
