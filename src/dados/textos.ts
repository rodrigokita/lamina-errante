import type { Dica } from '../sistemas/estado';

export interface Fala {
  quem: string;
  /** Nome da imagem no atlas. */
  retrato: string;
  texto: string;
}

const REN = { quem: 'Ren', retrato: 'heroi_parado_0' };
const RUBRO = { quem: '???', retrato: 'rubro_parado_0' };

export const TEXTOS = {
  heroi: 'Ren',
  ajudaInicial: 'Toque e arraste para andar.\nA espada ataca sozinha.',
  caiu: 'Caiu',
  caminhoFechado: 'O caminho para a Região 2 ainda está em construção.',
  semSalvar: 'Este navegador não deixou salvar. Use Exportar nas configurações.',
};

export const DICAS: Record<Dica, string> = {
  parado: 'Quando o inimigo erguer a espada,\nande para longe: o golpe erra.',
  fraco: 'Absorva mais força antes de voltar:\nplantas e espadachins sempre renascem.',
  chefe: 'O Capitão resiste a corte. Saia da área\nvermelha e junte mais cópias da lâmina.',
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
  chefe: [
    { quem: 'Capitão Renegado', retrato: 'capitao_parado_0', texto: 'O vale tem dono. Dê meia-volta ou caia aqui.' },
  ],
} satisfies Record<string, Fala[]>;
