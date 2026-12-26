import type { Dica } from '../sistemas/estado';
import type { IdInimigo } from './inimigos';
import type { IdSala } from './regioes';

export interface Fala {
  quem: string;
  /** Nome da imagem no atlas. */
  retrato: string;
  texto: string;
}

const REN = { quem: 'Ren', retrato: 'retrato_heroi' };
const RUBRO = { quem: '???', retrato: 'retrato_rubro' };

export const TEXTOS = {
  heroi: 'Ren',
  ajudaInicial: 'Toque e arraste para andar.\nA espada ataca sozinha.',
  caiu: 'Caiu',
  caminhoFechado: 'O caminho para a Região 3 ainda está em construção.',
  resistiu: 'Número vermelho: ele resiste a esse tipo. Troque a arma!',
  semSalvar: 'Este navegador não deixou salvar. Use Exportar nas configurações.',
};

export const DICAS: Record<Dica, string> = {
  parado: 'Quando o inimigo erguer a espada,\nande para longe: o golpe erra.',
  fraco: 'Absorva mais força antes de voltar:\nplantas e espadachins sempre renascem.',
  tipo: 'Suas armas causaram só 10% do dano.\nTroque o tipo na bolsa.',
  chefe: 'Saia da área vermelha antes do golpe\ne junte mais força antes de voltar.',
};

export const DICA_DO_CHEFE: Partial<Record<IdInimigo, string>> = {
  capitao: 'O Capitão resiste a corte. Saia da área\nvermelha e junte mais cópias da lâmina.',
  brejeiro: 'Ele é fraco a perfuração. Quando ele pular,\ncorra para fora do círculo vermelho.',
};

/** O que a janela de vitória conta na primeira vez. */
export const VITORIA: Partial<Record<IdInimigo, { nome: string; texto: string }>> = {
  capitao: { nome: 'do Capitão', texto: 'A Espada Reta agora luta ao seu lado. A passagem para os Campos de Junco abriu: siga para a direita.' },
  brejeiro: { nome: 'do Lanceiro', texto: 'A Espada Larga cai em cima do alvo e pega quem estiver junto. O caminho para a Região 3 ainda está em construção.' },
};

export const FALAS = {
  dueloAntes: [
    { ...RUBRO, texto: 'Sua lâmina tem fome, garoto. E você nem percebeu.' },
    { ...REN, texto: 'Fale menos. Lute.' },
  ],
  dueloDepois: [{ ...RUBRO, texto: 'Volte quando ela tiver bebido o bastante.' }],
  acordar: [
    { ...REN, texto: 'Ainda estou vivo... Que vale é este?' },
    { ...REN, texto: 'A espada está puxando a força das plantas. E passando para mim!' },
  ],
  campos: [
    { ...REN, texto: 'O vento aqui corta. Esses lanceiros atacam de longe, em linha reta.' },
    { ...REN, texto: 'Ícone verde ao lado da vida: fraco. Vermelho: resiste. Preciso escolher a arma certa.' },
  ],
  brejeiro: [
    { quem: 'Lanceiro do Brejo', retrato: 'retrato_brejeiro', texto: 'Lâmina curva não corta casca de rio. Venha de ponta, ou afunde.' },
  ],
  chefe: [
    { quem: 'Capitão Renegado', retrato: 'retrato_capitao', texto: 'O vale tem dono. Dê meia-volta ou caia aqui.' },
  ],
} satisfies Record<string, Fala[]>;

/** Conversa na primeira vez que entra na sala. */
export const FALAS_DA_SALA: Partial<Record<IdSala, Fala[]>> = {
  '1-4': FALAS.chefe,
  '2-1': FALAS.campos,
  '2-4': FALAS.brejeiro,
};
