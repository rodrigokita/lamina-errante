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
  caminhoFechado: 'O caminho está fechado.',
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
  ogro: 'Ele é fraco a perfuração. O fogo sobe\nonde você está: não fique parado.',
  barqueiro: 'Ele é fraco a corte. A água sobe onde\nvocê está: não fique parado.',
  rubro: 'Rubro não tem fraqueza. Leve suas\narmas mais fortes e saia do vermelho.',
};

/** O que a janela de vitória conta na primeira vez. */
export const VITORIA: Partial<Record<IdInimigo, { nome: string; texto: string }>> = {
  capitao: { nome: 'do Capitão', texto: 'A Espada Reta agora luta ao seu lado. A passagem para os Campos de Junco abriu: siga para a direita.' },
  brejeiro: { nome: 'do Lanceiro', texto: 'A Espada Larga cai em cima do alvo e pega quem estiver junto. A passagem para o Passo do Trovão abriu. E agora, tocando no mapa, você viaja entre santuários.' },
  guardiao: { nome: 'do Guardião', texto: 'A Garra da Tempestade é rara: cada cópia vale muito. A passagem para o Bambuzal da Lua abriu.' },
  tecela: { nome: 'da Tecelã', texto: 'O elmo soma defesa contra corte. A passagem para as Termas de Brasa abriu.' },
  ogro: { nome: 'do Ogro', texto: 'A Barbatana Negra é épica: já vem com uma habilidade aberta. A couraça protege de perfuração, o golpe da próxima região. A passagem para o Mangue dos Lampiões abriu.' },
  barqueiro: { nome: 'do Barqueiro', texto: 'Os seis chefes caíram. Procure o Corujão na sala 1-3: a Torre abriu.' },
  rubro: { nome: 'de Rubro', texto: 'Você venceu o homem que derrubou Ren. O topo da Torre é seu.' },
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
  termas: [
    { ...REN, texto: 'Que calor... Até as flores queimam. E eles voltaram a usar corte.' },
    { ...REN, texto: 'Os de cinza são ligeiros. Espero parar e bato.' },
  ],
  ogro: [{ quem: 'Ogro das Caldeiras', retrato: 'retrato_ogro', texto: 'Carne nova! Põe mais lenha que hoje tem sopa.' }],
  mangue: [
    { ...REN, texto: 'Água preta e lampião aceso. Alguém ainda cuida deste lugar.' },
    { ...REN, texto: 'Arpão e dardo: tudo aqui vem em linha reta.' },
  ],
  barqueiro: [{ quem: 'Barqueiro sem Rosto', retrato: 'retrato_barqueiro', texto: 'A travessia custa um nome. O seu serve.' }],
  rubro: [
    { ...RUBRO, quem: 'Rubro', texto: 'Você voltou. E ela bebeu mais do que eu esperava.' },
    { ...REN, texto: 'Fale menos. Lute.' },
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
  '5-1': FALAS.termas,
  '5-4': FALAS.ogro,
  '6-1': FALAS.mangue,
  '6-4': FALAS.barqueiro,
};

const KIBA = { quem: 'Kiba', retrato: 'retrato_kiba' };
const TOMO = { quem: 'Dona Tomo', retrato: 'retrato_tomo' };
const UMI = { quem: 'Umi', retrato: 'retrato_umi' };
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
  sombrasAntes: [{ ...KIBA, texto: 'Estou de olho em umas sombras aqui. Mas primeiro, os quatro lobos do Passo.' }],
  sombrasNova: [
    { ...KIBA, texto: 'Os lobos do Passo fugiam de alguma coisa. Achei: ela anda entre os bambus.' },
    { ...KIBA, texto: 'São três sombras e um alfa. Cada uma que cair te deixa mais forte.' },
  ],
  sombrasAtiva: [{ ...KIBA, texto: 'Elas desviam muito. Espere o bote passar e bata.' }],
  sombrasPronta: [
    { ...KIBA, texto: 'O alfa caiu? Então a caçada acabou de verdade.' },
    { ...KIBA, texto: 'Fique com a presa dele. Dona Tomo, lá do Vale, sabe o que fazer com isso.' },
  ],
  sombrasFeita: [{ ...KIBA, texto: 'Agora o bambuzal só faz barulho de bambu. Obrigado, Ren.' }],
  forjaNova: [
    { ...TOMO, texto: 'Eu ainda sei fazer uma lâmina que corta a noite. Só me faltam cinco coisas.' },
    { ...TOMO, texto: 'Cada uma está em um canto do vale. O que você trouxer, eu guardo na bancada.' },
  ],
  forjaEntrega: [{ ...TOMO, texto: 'Isso! Direto para a bancada. A lâmina já está tomando forma.' }],
  forjaPronta: [
    { ...TOMO, texto: 'Os cinco materiais! Afaste, garoto, que agora voa faísca.' },
    { ...TOMO, texto: 'Pronto. O nome dela é Alvorada. Rubro não tem resposta para esta.' },
  ],
  tomoEscolha: [{ ...TOMO, texto: 'A bancada espera, e a lua está vermelha. O que vai ser?' }],
  livroNovo: [
    { ...CORUJAO, texto: 'Hu! Este é o Livro das Técnicas. Era. A tinta fugiu das páginas.' },
    { ...CORUJAO, texto: 'Só Tinta Rara acorda ele. Dizem que um guarda do Bambuzal da Lua carrega um frasco.' },
    { ...CORUJAO, texto: 'A tinta comum você já junta sozinho: todo inimigo deixa um pouco.' },
    { ...CORUJAO, texto: 'E eu guardo a arma de cada chefe que cair. Com as seis, abro a porta da Torre.' },
  ],
  livroApagado: [{ ...CORUJAO, texto: 'Páginas em branco, hu. A Tinta Rara está no Bambuzal da Lua, na Região 4.' }],
  livroRestaurado: [
    { ...CORUJAO, texto: 'Hu, hu! Olhe as letras voltando! O livro escolheu você.' },
    { ...CORUJAO, texto: 'São três caminhos. Pague com tinta e a técnica fica para sempre.' },
  ],
  torreNova: [
    { ...CORUJAO, texto: 'Hu! Seis chefes. Então chegou a hora de eu abrir a porta que guardo.' },
    { ...CORUJAO, texto: 'São trinta andares. No topo mora o homem da lâmina vermelha.' },
  ],
  torre: [{ ...CORUJAO, texto: 'A porta está destrancada, hu. Suba quando quiser.' }],
  torreTrancada: [{ ...CORUJAO, texto: 'Só falta a última escada, hu. Ela só abre para a lâmina que Dona Tomo forja.' }],
  torreVencida: [{ ...CORUJAO, texto: 'O topo está vazio e o vale, em paz. Hu... quem diria.' }],
  tomoNova: [
    { ...TOMO, texto: 'Ei, garoto! Essa lâmina bebe a força de quem cai. Só vi uma igual.' },
    { ...TOMO, texto: 'Quem tem uma arma sobre a cabeça entrega uma cópia. Junte cópias iguais!' },
    { ...TOMO, texto: 'Com cópias bastantes, toque em Evoluir na bolsa. Vença o Capitão e volte.' },
  ],
  tomoConselho: [{ ...TOMO, texto: 'O ícone verde ao lado da vida diz qual arma usar. Troque sem dó.' }],
  cacadaNova: [
    { ...TOMO, texto: 'O Capitão caiu? Então aguenta os demônios que vêm de noite.' },
    { ...TOMO, texto: 'Três minutos, quantas vezes quiser. Eles dão força contra o próximo chefe.' },
  ],
  cacada: [{ ...TOMO, texto: 'A lua está vermelha. Vai encarar?' }],
  luzesNova: [
    { ...UMI, texto: 'Apagaram cinco lampiões de pedra. Sem luz, ninguém volta para casa.' },
    { ...UMI, texto: 'Derrube quem estiver perto e encoste neles. Eu te ensino a levar quatro armas.' },
  ],
  luzesAtiva: [{ ...UMI, texto: 'Ainda falta luz. Se alguém estiver por perto, o lampião não acende.' }],
  luzesPronta: [
    { ...UMI, texto: 'Olha! Dá para ver a outra margem. Já tem barco voltando.' },
    { ...UMI, texto: 'Agora prenda a quarta arma e respire no ritmo da água. Isso.' },
  ],
  luzesFeita: [{ ...UMI, texto: 'Cuidado com o barco que anda sem remador. Boa travessia, Ren.' }],
  livroAberto: [{ ...CORUJAO, texto: 'O livro agora anda com você. Boa leitura, hu.' }],
};
