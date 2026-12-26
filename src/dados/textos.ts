import type { Dica } from '../sistemas/estado';
import type { Assunto } from '../sistemas/missoes';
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
  caminhoFechado: 'O caminho para a Região 5 ainda está em construção.',
  resistiu: 'Número vermelho: ele resiste a esse tipo. Troque a arma!',
  semSalvar: 'Este navegador não deixou salvar. Use Exportar nas configurações.',
};

export const DICAS: Record<Dica, string> = {
  parado: 'Quando o inimigo erguer a espada,\nande para longe: o golpe erra.',
  fraco: 'Absorva mais força antes de voltar:\nplantas e espadachins sempre renascem.',
  tipo: 'Suas armas causaram só 10% do dano.\nTroque o tipo na bolsa.',
  defesa: 'Os inimigos daqui mudaram de tipo.\nQuem mostra o escudo azul dá defesa.',
  chefe: 'Saia da área vermelha antes do golpe\ne junte mais força antes de voltar.',
};

export const DICA_DO_CHEFE: Partial<Record<IdInimigo, string>> = {
  capitao: 'O Capitão resiste a corte. Saia da área\nvermelha e junte mais cópias da lâmina.',
  brejeiro: 'Ele é fraco a perfuração. Quando ele pular,\ncorra para fora do círculo vermelho.',
  guardiao: 'Ele é fraco a impacto. O raio cai onde\nvocê está: não fique parado.',
  tecela: 'Ela é fraca a corte. A teia cai onde\nvocê está: não fique parado.',
};

/** O que a janela de vitória conta na primeira vez. */
export const VITORIA: Partial<Record<IdInimigo, { nome: string; texto: string }>> = {
  capitao: { nome: 'do Capitão', texto: 'A Espada Reta agora luta ao seu lado. A passagem para os Campos de Junco abriu: siga para a direita.' },
  brejeiro: { nome: 'do Lanceiro', texto: 'A Espada Larga cai em cima do alvo e pega quem estiver junto. A passagem para o Passo do Trovão abriu. E agora, tocando no mapa, você viaja entre santuários.' },
  guardiao: { nome: 'do Guardião', texto: 'A Garra da Tempestade é rara: cada cópia vale muito. A passagem para o Bambuzal da Lua abriu.' },
  tecela: { nome: 'da Tecelã', texto: 'O elmo soma defesa contra corte. O caminho para a Região 5 ainda está em construção.' },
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
  passo: [
    { ...REN, texto: 'Trovão sem chuva... Aqui os inimigos furam em vez de cortar.' },
    { ...REN, texto: 'Os arqueiros marcam a linha da flecha no chão. É só sair dela.' },
  ],
  guardiao: [
    { quem: 'Guardião de Bronze', retrato: 'retrato_guardiao', texto: 'Mil anos de sino. Ninguém passou. Ninguém passará.' },
  ],
  bambuzal: [
    { ...REN, texto: 'A lua não se mexe neste lugar. E tem coisa rápida demais entre os bambus.' },
    { ...REN, texto: 'Quando aparecer "Desvio", o golpe não pegou. Melhor bater quando o vulto para.' },
  ],
  tecela: [
    { quem: 'Tecelã Noturna', retrato: 'retrato_tecela', texto: 'Cada passo seu já estava no meu tear, menino.' },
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
  '3-1': FALAS.passo,
  '3-4': FALAS.guardiao,
  '4-1': FALAS.bambuzal,
  '4-4': FALAS.tecela,
};

const KIBA = { quem: 'Kiba', retrato: 'retrato_kiba' };
const CORUJAO = { quem: 'Corujão', retrato: 'retrato_corujao' };

export const CONVERSAS: Record<Assunto, Fala[]> = {
  lobosNova: [
    { ...KIBA, texto: 'Quatro lobos do trovão desceram a serra. Eu acho o rastro, você luta.' },
    { ...KIBA, texto: 'Um por vez. O rastro aparece embaixo do seu mapa. Derrube os quatro e eu te ensino a levar mais uma arma.' },
  ],
  lobosAtiva: [{ ...KIBA, texto: 'O rastro ainda está quente. Olhe embaixo do mapa.' }],
  lobosPronta: [
    { ...KIBA, texto: 'Os quatro! A serra voltou a dormir. Trato é trato.' },
    { ...KIBA, texto: 'Prenda a terceira arma nas costas, assim. Pronto: agora são três.' },
  ],
  lobosFeita: [{ ...KIBA, texto: 'Sem uivo à noite, até eu durmo. Boa caçada, Ren.' }],
  livroNovo: [
    { ...CORUJAO, texto: 'Hu! Este é o Livro das Técnicas. Era. A tinta fugiu das páginas.' },
    { ...CORUJAO, texto: 'Só Tinta Rara acorda ele. Dizem que um guarda do Bambuzal da Lua carrega um frasco.' },
    { ...CORUJAO, texto: 'A tinta comum você já junta sozinho: todo inimigo deixa um pouco.' },
  ],
  livroApagado: [{ ...CORUJAO, texto: 'Páginas em branco, hu. A Tinta Rara está no Bambuzal da Lua, na Região 4.' }],
  livroRestaurado: [
    { ...CORUJAO, texto: 'Hu, hu! Olhe as letras voltando! O livro escolheu você.' },
    { ...CORUJAO, texto: 'São três caminhos. Pague com tinta e a técnica fica para sempre.' },
  ],
  livroAberto: [{ ...CORUJAO, texto: 'O livro agora anda com você. Boa leitura, hu.' }],
};
