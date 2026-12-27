/** Cenário das regiões, camada por camada. Cada sala nasce de uma semente. */
import type { DadosSala, IdRegiao, IdSala } from '../dados/regioes';
import { acaso, Folha, ruido, type Tons } from './pincel';

/** Quanto o bosque sobe acima do começo do chão. */
export const ALTURA_BOSQUE = 150;

const NUVEM: Tons = ['#ffffff', '#f1f8ff', '#dcecfb', '#c3dcf5'];
const TRONCO: Tons = ['#b98a68', '#956549', '#734a3b', '#52332f'];
const PEDRA: Tons = ['#dfe3ee', '#b3b9cc', '#858ca6', '#5d6280'];

/** Tudo que muda de uma região para outra. */
interface Paleta {
  ceu: readonly string[];
  nuvem: Tons;
  neve: Tons;
  rocha: Tons;
  /** Serra da frente: topo e base. */
  serra: [Tons, Tons];
  nevoa: Tons;
  nevoaPerto: Tons;
  matoLonge: Tons;
  mato: Tons;
  flor: Tons;
  cacho: readonly string[];
  grama: readonly string[];
  terra: readonly string[];
  beiraDaTrilha: string;
  /** Capim alto: ponta, meio e pé. */
  capim: readonly [string, string, string];
  florzinha: readonly [string, string, string];
  caidas: readonly [string, string];
  /** Grama que cai na beira da água. */
  beira: readonly [string, string, string];
  brilho: string;
  /** Árvores da região. */
  arvore: (f: Folha, x: number, base: number, r: () => number, semente: number, p: Paleta) => void;
  /** O que cresce em fileira no fundo. */
  paredao: 'juncos' | 'bambus' | null;
  pocas: boolean;
  /** Cor da lua cheia, se houver. */
  lua: string | null;
  /** Fundo claro, meio, reflexo, risco e borda da água. Sem isto, azul de rio. */
  agua?: readonly [string, string, string, string, string];
  /** Tábuas no chão e parede de papel no lugar do mato. */
  dentro?: boolean;
}

const VALE: Paleta = {
  ceu: ['#4fb4ee', '#63c1f2', '#7bcdf5', '#96d9f7', '#b3e4f8', '#cfeef9'],
  nuvem: NUVEM,
  neve: ['#ffffff', '#dceafa', '#b7cdee'],
  rocha: ['#9fc0ec', '#86a9de', '#7192cc'],
  serra: [['#c5d4f4', '#aebfea', '#97a7dc'], ['#a4b2e4', '#909dd6', '#7f8ac6']],
  nevoa: ['#f3ecff', '#e2d5fa', '#cfbef0', '#b9a6e2'],
  nevoaPerto: ['#d9c4fb', '#c0a5ef', '#a688dd', '#8c70c6'],
  matoLonge: ['#3f8f7c', '#2f7a6e', '#256560', '#1d5152'],
  mato: ['#6cbf5a', '#48a254', '#2f8450', '#20664a', '#184f43'],
  flor: ['#f8f0ff', '#e2ccff', '#c6a2f7', '#a67be6', '#8157c6'],
  cacho: ['#cfaefb', '#b88df2', '#a071e4', '#8557cf', '#d9c2ff'],
  grama: ['#7fdc5f', '#68cb55', '#55b84f', '#48a64c'],
  terra: ['#e6cf8e', '#d9bd7a', '#c6a567'],
  beiraDaTrilha: '#8fbf58',
  capim: ['#8be86c', '#3f9b4d', '#2f7f47'],
  florzinha: ['#e2ccff', '#a67be6', '#fff0b8'],
  caidas: ['#cda8f8', '#efe0ff'],
  beira: ['#1f6a48', '#2f8a4c', '#48a64c'],
  brilho: '#e2ccff',
  arvore: glicinia,
  paredao: null,
  pocas: false,
  lua: null,
};

const CAMPOS: Paleta = {
  ceu: ['#3f7fc9', '#5597d6', '#74b0e0', '#9cc9e6', '#cfdfd8', '#f6e6b4'],
  nuvem: ['#fffbe8', '#ffeec2', '#f7d9a0', '#e8c08a'],
  neve: ['#f4f4ff', '#cfdcf4', '#a6bce4'],
  rocha: ['#8aa8da', '#7090c8', '#5c7ab4'],
  serra: [['#a3b9e0', '#89a2d2', '#718bc0'], ['#7f97c8', '#6a82b6', '#596fa4']],
  nevoa: ['#fff0b8', '#f6dc92', '#e6c276', '#cfa65f'],
  nevoaPerto: ['#f3d479', '#dfb85c', '#c4984a', '#a57b40'],
  matoLonge: ['#a98f45', '#8a743d', '#6c5c38', '#524934'],
  mato: ['#e8c95c', '#c9a544', '#9d8139', '#746334', '#504a31'],
  flor: ['#e6ee9a', '#c0d066', '#98ae50', '#728c46', '#516c40'],
  cacho: ['#b4c65a', '#93a94c', '#728a44', '#556f3e', '#dfe890'],
  grama: ['#e4cf62', '#cfba52', '#b5a548', '#968f42'],
  terra: ['#d8b98c', '#c4a276', '#ab8962'],
  beiraDaTrilha: '#b89a4e',
  capim: ['#fff0a0', '#b8963c', '#85743a'],
  florzinha: ['#a9d4ff', '#4f8fe0', '#fff6c8'],
  caidas: ['#fff0a8', '#f2d678'],
  beira: ['#6b6234', '#978838', '#bba648'],
  brilho: '#ffe9a0',
  arvore: salgueiro,
  paredao: 'juncos',
  pocas: true,
  lua: null,
};

/** Serra cinza-azulada debaixo de nuvem de trovão, com amarelo de relâmpago nas flores. */
const PASSO: Paleta = {
  ceu: ['#46547c', '#566690', '#6c7ca4', '#8a96b4', '#b4b8be', '#ead894'],
  nuvem: ['#d3dbec', '#a3afcc', '#7a86a8', '#596688'],
  neve: ['#f4f7ff', '#cbd6ec', '#9dacce'],
  rocha: ['#8b98ba', '#6e7b9f', '#556284'],
  serra: [['#9ba7c8', '#808db2', '#6a779c'], ['#7683a8', '#626f94', '#505c80']],
  nevoa: ['#d6dcea', '#b2bcd4', '#929ebc', '#7683a4'],
  nevoaPerto: ['#a0acca', '#828fb0', '#6a7698', '#56627f'],
  matoLonge: ['#66758e', '#53617a', '#424f68', '#343f56'],
  mato: ['#b4b67c', '#8d9468', '#6b7660', '#505c56', '#3a4549'],
  flor: ['#a3bd92', '#77987c', '#577a6e', '#40605e', '#2e474c'],
  cacho: ['#a3bd92', '#77987c', '#577a6e', '#40605e', '#c4d4a0'],
  grama: ['#b6bba2', '#a0a797', '#8a938c', '#76807f'],
  terra: ['#d4c594', '#bdae84', '#a09474'],
  beiraDaTrilha: '#94926c',
  capim: ['#f5dd62', '#b8a54c', '#70745a'],
  florzinha: ['#ffe45c', '#d9a520', '#fff6c8'],
  caidas: ['#f5dc6a', '#d3d9e6'],
  beira: ['#434d58', '#667272', '#8a938c'],
  brilho: '#ffe98a',
  arvore: pinheiro,
  paredao: null,
  pocas: false,
  lua: null,
};

/** Noite de lua cheia: azul profundo no fundo, verde claro onde a luz bate. */
const BAMBUZAL: Paleta = {
  ceu: ['#101b40', '#162655', '#1e376c', '#294d82', '#386a94', '#54909e'],
  nuvem: ['#6d8cba', '#4f71a4', '#395889', '#2a4374'],
  neve: ['#c4d6f4', '#93addb', '#6c89bc'],
  rocha: ['#42629a', '#345084', '#28406c'],
  serra: [['#3a5f96', '#2f5080', '#26436c'], ['#30557e', '#27476c', '#1f3a5c']],
  nevoa: ['#6ea2b2', '#52879a', '#3d6e86', '#2e5970'],
  nevoaPerto: ['#4a9094', '#387a82', '#2b626e', '#204f5c'],
  matoLonge: ['#338070', '#276c66', '#1e5753', '#174646'],
  mato: ['#58b490', '#3a927c', '#2a746c', '#20585c', '#18424c'],
  flor: ['#d4f8aa', '#9cde86', '#66bc74', '#429866', '#2d755a'],
  cacho: ['#9cde86', '#66bc74', '#429866', '#2d755a', '#d4f8aa'],
  grama: ['#56a08e', '#468a80', '#397472', '#2e6064'],
  terra: ['#93b0b4', '#7c999f', '#667f8a'],
  beiraDaTrilha: '#4c8a86',
  capim: ['#96ecb0', '#3f9c84', '#22585a'],
  florzinha: ['#cfeeff', '#74b0f4', '#fff6c8'],
  caidas: ['#b4e690', '#e2f8c4'],
  beira: ['#18424c', '#2a746c', '#468a80'],
  brilho: '#e4f2ff',
  arvore: bambus,
  paredao: 'bambus',
  pocas: false,
  lua: '#fffbe6',
};

/** Vapor, bordos vermelhos e água quente cor de vinho com brilho de brasa. */
const TERMAS: Paleta = {
  ceu: ['#5a2442', '#7c3048', '#a4434a', '#cc6248', '#ea8c4c', '#f8c072'],
  nuvem: ['#ffe2c0', '#f5bd98', '#d98c80', '#b0647a'],
  neve: ['#ffd8b0', '#eea688', '#c4746e'],
  rocha: ['#94506a', '#743c5a', '#582c4a'],
  serra: [['#a85868', '#88445c', '#6a344e'], ['#7c3c56', '#622e4a', '#4a223c']],
  nevoa: ['#ffe8d0', '#f6cbb0', '#e0a294', '#c07c80'],
  nevoaPerto: ['#eeb09c', '#cf8580', '#a9606c', '#85465a'],
  matoLonge: ['#a8404a', '#863044', '#66243c', '#4a1c32'],
  mato: ['#f08c48', '#cc5c3c', '#9c3a3a', '#702a36', '#4c1f30'],
  flor: ['#ffc060', '#f58842', '#d85038', '#a8323a', '#782438'],
  cacho: ['#f58842', '#d85038', '#a8323a', '#782438', '#ffc060'],
  grama: ['#c07a5c', '#a96650', '#905248', '#764042'],
  terra: ['#e8c0a0', '#d2a288', '#b68474'],
  beiraDaTrilha: '#a86a54',
  capim: ['#ffb858', '#c85c3c', '#7a3038'],
  florzinha: ['#ffe0a0', '#ff8c3c', '#fff6d8'],
  caidas: ['#f07040', '#ffb060'],
  beira: ['#4c1f30', '#863a3c', '#a96650'],
  brilho: '#ffb050',
  arvore: bordo,
  paredao: null,
  pocas: true,
  lua: null,
  agua: ['#7a2c40', '#983c44', '#4e1c34', '#ee8848', '#d89a80'],
};

/** Noite sem lua sobre água preta: só os lampiões nas raízes dão luz. */
const MANGUE: Paleta = {
  ceu: ['#07191f', '#0a252b', '#0f343a', '#16464a', '#205c5c', '#33786f'],
  nuvem: ['#2c6868', '#205252', '#184041', '#113133'],
  neve: ['#3f807a', '#2f6664', '#224e50'],
  rocha: ['#1f4c4e', '#183c40', '#122e33'],
  serra: [['#24585a', '#1b464a', '#14363b'], ['#1c484a', '#15383c', '#102b30']],
  nevoa: ['#5aa598', '#418579', '#306a64', '#234f4e'],
  nevoaPerto: ['#2f7069', '#235853', '#1a4543', '#133535'],
  matoLonge: ['#1f5f55', '#174a45', '#113836', '#0c292a'],
  mato: ['#4fae8c', '#2f8670', '#1f6257', '#164743', '#0f3233'],
  flor: ['#7fd0a4', '#4aa384', '#2f7a68', '#1f5850', '#143c3a'],
  cacho: ['#4aa384', '#2f7a68', '#1f5850', '#143c3a', '#ffd070'],
  grama: ['#3f8272', '#326c61', '#275852', '#1d4543'],
  terra: ['#8d8a72', '#747361', '#5d5f53'],
  beiraDaTrilha: '#3f6a5a',
  capim: ['#8ae0b0', '#2f8670', '#164743'],
  florzinha: ['#ffe6a0', '#f0a848', '#ffffff'],
  caidas: ['#ffd070', '#6fc0a0'],
  beira: ['#0c292a', '#1f5850', '#326c61'],
  brilho: '#ffd070',
  arvore: arvoreDoMangue,
  paredao: null,
  pocas: true,
  lua: null,
  agua: ['#0c2a30', '#123c40', '#081c22', '#3f8a80', '#2a4a44'],
};

/** Salão da Torre: madeira escura, papel claro e o céu do fim da tarde pelas frestas. */
const TORRE: Paleta = {
  ...VALE,
  ceu: ['#2a2050', '#46306c', '#6c4482', '#a0608a', '#d88c84', '#ffc890'],
  nuvem: ['#ffe0c8', '#eeb0a8', '#c08098', '#8c5c88'],
  neve: ['#ffe4d4', '#d8a8b8', '#a47ca4'],
  rocha: ['#74568c', '#5c4476', '#463460'],
  serra: [['#64487e', '#503a6a', '#3e2c56'], ['#503a6a', '#402e58', '#322446']],
  nevoa: ['#ffd8c0', '#e0a8ac', '#b07c9c', '#805a88'],
  nevoaPerto: ['#c08ca0', '#946890', '#6c4c7a', '#503a64'],
  brilho: '#ffc890',
  agua: ['#4a3468', '#64487e', '#32244c', '#c08098', '#805a88'],
  dentro: true,
};

/** Lua vermelha e árvores mortas: a noite da Caçada Sombria. */
const SOMBRIA: Paleta = {
  ceu: ['#120a1c', '#1e0e28', '#2f1434', '#481c3c', '#682840', '#8c3a42'],
  nuvem: ['#6c3450', '#502642', '#3a1c36', '#2a142c'],
  neve: ['#7c4860', '#5c344e', '#44263e'],
  rocha: ['#40243e', '#321c34', '#26152a'],
  serra: [['#4a2a48', '#3a203c', '#2c1830'], ['#38203a', '#2c1830', '#221226']],
  nevoa: ['#94546a', '#743f5a', '#562e48', '#3e2038'],
  nevoaPerto: ['#5a3250', '#462640', '#341c34', '#26142a'],
  matoLonge: ['#402448', '#321c3a', '#26152e', '#1c0f24'],
  mato: ['#785078', '#583a60', '#412a4a', '#2f1e38', '#21142a'],
  flor: ['#c0506a', '#943a58', '#6c2a48', '#4c1e38', '#34142a'],
  cacho: ['#943a58', '#6c2a48', '#4c1e38', '#34142a', '#c0506a'],
  grama: ['#66506c', '#56425e', '#46344f', '#372840'],
  terra: ['#a08a94', '#867280', '#6c5a6a'],
  beiraDaTrilha: '#64506a',
  capim: ['#b8708c', '#583a60', '#2f1e38'],
  florzinha: ['#ff6a6a', '#c02c44', '#ffe0a0'],
  caidas: ['#d04458', '#8c2c48'],
  beira: ['#21142a', '#412a4a', '#56425e'],
  brilho: '#ff7a6a',
  arvore: arvoreMorta,
  paredao: null,
  pocas: false,
  lua: '#ff8a70',
  agua: ['#2c1838', '#3e2048', '#1c0f26', '#a03c50', '#4a2a48'],
};

const PALETAS: Record<IdRegiao, Paleta> = { 1: VALE, 2: CAMPOS, 3: PASSO, 4: BAMBUZAL, 5: TERMAS, 6: MANGUE, 7: TORRE, 8: SOMBRIA };

/** Cada camada do cenário com o desenho dela. Quem chama decide quando fazer. */
export function camadasDoCenario(id: IdSala, sala: DadosSala, semente: number): [string, () => Folha][] {
  const p = PALETAS[sala.regiao];
  return [
    [`fundo_ceu_${sala.regiao}`, () => ceu(sala.chaoTopo - 12, p)],
    [`fundo_montanhas_${id}`, () => montanhas(sala, semente, p)],
    [`fundo_arvores_${id}`, () => nevoa(sala, semente, p)],
    [`bosque_${id}`, () => (p.dentro ? parede(sala) : bosque(sala, semente, p))],
    [`chao_${id}`, () => (p.dentro ? tabuado(sala, semente, p) : chao(sala, semente, p))],
    [`agua_brilho_${id}`, () => brilhos(sala, semente, p)],
  ];
}

function ceu(altura: number, p: Paleta): Folha {
  const f = new Folha(480, altura);
  const faixas = p.ceu;
  for (let y = 0; y < altura; y++) {
    const posicao = (y / altura) * faixas.length;
    for (let x = 0; x < 480; x++) {
      // A troca de faixa é pontilhada, como em pixel art feita à mão.
      const mistura = posicao % 1 > 0.7 && (x + y) % 2 === 0 ? 1 : 0;
      f.ponto(x, y, faixas[Math.min(faixas.length - 1, Math.floor(posicao) + mistura)]);
    }
  }
  const r = acaso(5);
  if (p.lua) luar(f, r, p.lua);
  for (let i = 0; i < 9; i++) {
    const x = i * 58 + r() * 24;
    const y = 16 + r() * 62;
    const tamanho = 0.7 + r() * 0.8;
    for (let n = 0; n < 6; n++) {
      const lado = (n - 2.5) * 11 * tamanho;
      const alto = (9 - Math.abs(n - 2.5) * 2.4) * tamanho;
      f.tufo(x + lado, y - alto * 0.5, 11 * tamanho, 4 + alto, p.nuvem, i * 10 + n, 2.2);
    }
  }
  return f;
}

/** Lua cheia com um halo pontilhado e estrelas. */
function luar(f: Folha, r: () => number, cor: string): void {
  const vermelha = cor !== '#fffbe6';
  for (let i = 0; i < 90; i++) {
    const x = r() * f.largura;
    const y = r() * f.altura * 0.6;
    f.ponto(x, y, r() > 0.6 ? '#ffffff' : '#9fbce8');
    if (r() > 0.93) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) f.ponto(x + dx, y + dy, '#7f9fd4');
  }
  // Fica à direita, longe do painel e do mapa.
  const cx = 150;
  const cy = 88;
  for (let y = cy - 40; y <= cy + 40; y++) {
    for (let x = cx - 40; x <= cx + 40; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d > 24 && d < 38 && (x + y) % 2 === 0 && d < 31 + ((x * 7 + y * 3) % 7)) f.ponto(x, y, vermelha ? '#8c3044' : '#4a6ea6');
      if (d > 24) continue;
      const mancha = ruido(x / 7, y / 6, 12);
      if (vermelha) {
        f.ponto(x, y, mancha > 0.62 ? '#c8484c' : mancha > 0.5 ? '#ec685c' : cor);
        continue;
      }
      f.ponto(x, y, d > 22 ? '#dfe8f4' : mancha > 0.62 ? '#dcdcc8' : mancha > 0.5 ? '#efecd6' : cor);
    }
  }
}

function montanhas({ largura, chaoTopo }: DadosSala, semente: number, p: Paleta): Folha {
  const altura = chaoTopo - 12;
  const f = new Folha(largura, altura);
  const r = acaso(20 + semente);
  const pico = (cx: number, alto: number, meia: number, neve: Tons, rocha: Tons) => {
    for (let x = Math.floor(cx - meia); x <= cx + meia; x++) {
      const serra = (ruido(x / 7, 1, semente) - 0.5) * 9 + (ruido(x / 2.5, 5, semente) - 0.5) * 4;
      const topo = altura - alto * (1 - Math.abs(x - cx) / meia) - serra * 0.6;
      for (let y = Math.max(0, Math.floor(topo)); y < altura; y++) {
        // A crista desce torta e separa o lado claro do lado em sombra.
        const crista = cx + (ruido(y / 9, 3, semente + cx) - 0.5) * 26 + (y - topo) * 0.12;
        const claro = x < crista;
        const dobra = ruido((x + y * (claro ? 0.8 : -0.8)) / 6, y / 16, semente + 9);
        const temNeve = y - (altura - alto) < alto * (0.34 + dobra * 0.42);
        const tons = temNeve ? neve : rocha;
        f.ponto(x, y, tons[claro ? (dobra > 0.62 ? 1 : 0) : dobra > 0.5 ? 2 : 1]);
      }
    }
  };
  for (let x = -20; x < largura + 60; x += 90 + r() * 50) {
    pico(x, 92 + r() * 34, 72 + r() * 26, p.neve, p.rocha);
  }
  for (let x = 20; x < largura + 60; x += 70 + r() * 40) {
    pico(x, 56 + r() * 20, 58 + r() * 20, ...p.serra);
  }
  return f;
}

/** Árvores ou juncos ao longe, quase uma nuvem. */
function nevoa({ largura, chaoTopo }: DadosSala, semente: number, p: Paleta): Folha {
  const altura = chaoTopo - 12;
  const f = new Folha(largura, altura);
  const r = acaso(40 + semente);
  for (const [base, passo, tons] of [[52, 22, p.nevoa], [30, 18, p.nevoaPerto]] as const) {
    for (let x = -10; x < largura + 20; x += passo + r() * 8) {
      f.tufo(x, altura - base + r() * 18, 20 + r() * 12, 14 + r() * 9, tons, Math.floor(x) + base, 1.4);
    }
    f.caixa(0, altura - base + 22, largura, base, tons[2]);
  }
  return f;
}

function bosque({ largura }: DadosSala, semente: number, p: Paleta): Folha {
  const altura = ALTURA_BOSQUE + 14;
  const f = new Folha(largura, altura);
  const r = acaso(60 + semente);
  const base = ALTURA_BOSQUE;
  for (let x = -8; x < largura + 16; x += 15 + r() * 9) {
    f.tufo(x, base - 24 - r() * 14, 17 + r() * 8, 17 + r() * 8, p.matoLonge, Math.floor(x) + 300);
  }
  // Fecha os vãos entre os tufos, para o fundo lilás não vazar.
  for (let x = 0; x < largura; x++) {
    for (let y = base - 22; y < base + 6; y++) f.ponto(x, y, p.mato[ruido(x / 5, y / 3, semente + 50) > 0.5 ? 3 : 4]);
  }
  const arvores: number[] = [];
  for (let x = 118 + r() * 50; x < largura - 40; x += 190 + r() * 60) arvores.push(x);
  if (p.paredao === 'juncos') for (let x = 0; x < largura; x += 3 + r() * 3) junco(f, x, base - 14 + r() * 10, 34 + r() * 26, r, p);
  if (p.paredao === 'bambus') for (let x = 4; x < largura; x += 9 + r() * 12) bambu(f, x, base - 4, 100 + r() * 60, 1.5, r, p, true);
  for (const x of arvores) p.arvore(f, x, base + 6, r, semente, p);
  for (let x = -6; x < largura + 12; x += 14 + r() * 10) {
    // Sem mato na frente dos troncos, para a árvore aparecer inteira.
    const perto = arvores.some((a) => Math.abs(a - x) < 26);
    const alto = 12 + r() * 9;
    const meia = 14 + r() * 7;
    if (!perto) f.tufo(x, base + 4 - alto * 0.6, meia, alto, p.mato, Math.floor(x) + 700);
  }
  if (p.paredao === 'juncos') {
    for (let x = 0; x < largura; x += 4 + r() * 5) {
      if (!arvores.some((a) => Math.abs(a - x) < 18)) junco(f, x, base + 8, 22 + r() * 26, r, p);
    }
  }
  return f;
}

/** Haste fina que verga para um lado, com a pluma na ponta. */
function junco(f: Folha, x: number, base: number, alto: number, r: () => number, p: Paleta): void {
  const verga = (r() - 0.35) * 14;
  const claro = r() > 0.5 ? 0 : 1;
  for (let n = 0; n < alto; n++) {
    const t = n / alto;
    const px = x + verga * t * t;
    f.ponto(px, base - n, t > 0.55 ? p.capim[claro] : t > 0.25 ? p.capim[1] : p.capim[2]);
    if (t > 0.72 && r() > 0.25) {
      const meia = t > 0.9 ? 1 : 2;
      f.ponto(px - 1, base - n, p.nevoa[r() > 0.5 ? 0 : 1]);
      if (meia > 1) f.ponto(px + 1, base - n, p.nevoa[2]);
    }
  }
}

/** Uma cana de bambu, com nós claros e folhas em leque. */
function bambu(f: Folha, x: number, base: number, alto: number, meia: number, r: () => number, p: Paleta, longe: boolean): void {
  const verga = (r() - 0.5) * 22;
  const [luz, meio, sombra] = longe ? [p.matoLonge[0], p.matoLonge[1], p.matoLonge[2]] : [p.flor[1], p.flor[3], p.flor[4]];
  const em = (n: number) => x + verga * (n / alto) ** 2;
  const no = 13 + Math.floor(r() * 5);
  for (let n = 0; n < alto; n++) {
    const px = em(n);
    for (let g = -Math.floor(meia); g <= meia; g++) f.ponto(px + g, base - n, g < 0 ? luz : g > meia * 0.4 ? sombra : meio);
    if (n % no === 0) {
      f.caixa(px - meia, base - n, Math.round(meia * 2), 1, sombra);
      f.caixa(px - meia, base - n - 1, Math.round(meia * 2), 1, longe ? luz : p.flor[0]);
    }
  }
  for (let n = alto * 0.35; n < alto; n += longe ? 11 : 8) {
    const lado = r() > 0.5 ? 1 : -1;
    for (let folha = 0; folha < 3; folha++) {
      const comprida = (longe ? 7 : 11) + r() * 5;
      const cai = 0.25 + folha * 0.35;
      for (let i = 0; i < comprida; i++) {
        const grossa = i > 2 && i < comprida - 3 ? 2 : 1;
        f.caixa(em(n) + lado * (i + 2), base - n + i * cai, 1, grossa, longe ? (folha ? meio : luz) : p.flor[Math.min(3, folha + (i > comprida / 2 ? 1 : 0))]);
      }
    }
  }
}

/** Touceira de bambus grossos: a "árvore" da Região 4. */
function bambus(f: Folha, x: number, base: number, r: () => number, _semente: number, p: Paleta): void {
  for (const lado of [-16, 14, -7, 5, -1]) bambu(f, x + lado + r() * 3, base - r() * 4, 118 + r() * 30, 2.6, r, p, false);
}

/** Bordo de outono: tronco baixo que abre cedo e copa larga cor de fogo. */
function bordo(f: Folha, x: number, base: number, r: () => number, semente: number, p: Paleta): void {
  const lado = r() > 0.5 ? 1 : -1;
  const s = semente * 100 + Math.floor(x);
  const casca: Tons = ['#8c5a5a', '#6a4048', '#4e2c3a', '#361e2c'];
  f.membro(x, base, x + lado * 3, base - 34, 9, 6.5, casca);
  const galhos = [[-40, -72], [38, -78], [-16, -96], [18, -104], [54, -60]];
  for (const [gx, gy] of galhos) f.membro(x + lado * 3, base - 32, x + gx * lado, base + gy, 4.5, 1.6, casca);
  const copa: [number, number, number, number][] = [
    [-44, -74, 26, 13], [44, -76, 28, 13], [58, -60, 17, 9], [-20, -94, 28, 15], [22, -100, 28, 15], [2, -112, 22, 12], [0, -84, 30, 12],
  ];
  copa.forEach(([cx, cy, rx, ry], i) => f.tufo(x + cx * lado, base + cy, rx, ry, p.flor, s + i * 5));
  // Folhas que já estão caindo.
  for (let i = 0; i < 26; i++) f.caixa(x + (r() - 0.5) * 130, base - 58 + r() * 52, 2, 1, p.flor[Math.floor(r() * 3)]);
}

/** Raízes em arco que levantam o tronco da água, com lampiões presos nos galhos. */
function arvoreDoMangue(f: Folha, x: number, base: number, r: () => number, semente: number, p: Paleta): void {
  const s = semente * 100 + Math.floor(x);
  const casca: Tons = ['#4f6a5e', '#384f48', '#273a37', '#182827'];
  for (const [d, meio] of [[-34, -20], [-22, -14], [-10, -6], [12, 6], [24, 15], [38, 23]]) {
    f.membro(x + d, base, x + meio, base - 26, 1.8, 2.6, casca);
    f.membro(x + meio, base - 26, x, base - 42, 2.6, 4.2, casca);
  }
  f.membro(x, base - 40, x - 4, base - 78, 6, 4.5, casca);
  const galhos = [[-46, -82], [40, -88], [-12, -108], [54, -72]];
  for (const [gx, gy] of galhos) f.membro(x - 3, base - 70, x + gx, base + gy, 3.6, 1.4, casca);
  const copa: [number, number, number, number][] = [
    [-46, -88, 27, 12], [42, -94, 28, 12], [-14, -110, 30, 14], [20, -112, 24, 12], [0, -96, 30, 11],
  ];
  copa.forEach(([cx, cy, rx, ry], i) => f.tufo(x + cx, base + cy, rx, ry, p.flor, s + i * 5));
  for (const cx of [-52, -24, 30, 56]) {
    const cy = base - 72 + r() * 14;
    f.caixa(x + cx, cy - 12, 1, 9, casca[2]);
    // Clarão pontilhado em volta de cada lampião.
    for (let y = -11; y <= 11; y++) {
      for (let i = -11; i <= 11; i++) if (Math.hypot(i, y) < 11 && (x + cx + i + cy + y | 0) % 2 === 0) f.ponto(x + cx + i, cy + y, Math.hypot(i, y) < 7 ? '#a08a4c' : '#3f6a52');
    }
    f.membro(x + cx, cy - 1, x + cx, cy + 2, 3.4, 3.4, ['#fff6d0', '#ffd878', '#f0a848', '#b86c30']);
    f.caixa(x + cx - 2, cy - 5, 5, 1, casca[3]);
    f.caixa(x + cx - 2, cy + 6, 5, 1, casca[3]);
  }
}

/** Tronco seco com galhos em garra. */
function arvoreMorta(f: Folha, x: number, base: number, r: () => number, _semente: number, p: Paleta): void {
  const lado = r() > 0.5 ? 1 : -1;
  const casca: Tons = ['#6c4c66', '#4c3450', '#34223a', '#22152a'];
  const ramo = (x0: number, y0: number, angulo: number, tamanho: number, grossura: number): void => {
    const x1 = x0 + Math.cos(angulo) * tamanho;
    const y1 = y0 + Math.sin(angulo) * tamanho;
    f.membro(x0, y0, x1, y1, grossura, grossura * 0.65, casca);
    if (grossura < 1.2) return;
    ramo(x1, y1, angulo - 0.35 - r() * 0.4, tamanho * 0.72, grossura * 0.62);
    ramo(x1, y1, angulo + 0.3 + r() * 0.45, tamanho * 0.7, grossura * 0.6);
  };
  ramo(x, base, -Math.PI / 2 + lado * 0.12, 42, 8);
  // Fitas de papel amarradas nos galhos.
  for (let i = 0; i < 5; i++) {
    const cx = x - 30 + i * 15;
    const cy = base - 62 - r() * 26;
    if (f.cheio(cx, cy)) f.caixa(cx, cy, 2, 7, p.florzinha[0]);
  }
}

/** Parede de papel com colunas de laca e uma viga em cima. */
function parede({ largura }: DadosSala): Folha {
  const f = new Folha(largura, ALTURA_BOSQUE + 14);
  const base = ALTURA_BOSQUE + 6;
  const VAO = 104;
  const madeira: Tons = ['#8c5a48', '#6a4038', '#4c2c30', '#341e28'];
  const laca: Tons = ['#e06050', '#b83c40', '#862a38', '#5c1e30'];
  f.caixa(0, 34, largura, base - 34, madeira[2]);
  for (let x = 0; x < largura; x += VAO) {
    const janela = Math.floor(x / VAO) % 2 === 1;
    for (let y = 52; y < base - 18; y++) {
      for (let i = 14; i < VAO - 6; i++) {
        const grade = (i - 14) % 14 === 0 || (y - 52) % 15 === 0;
        if (janela && y < base - 56) {
          // Janela redonda aberta para o céu.
          if (Math.hypot(i - VAO / 2 - 4, y - 74) < 24) f.ponto(x + i, y, Math.hypot(i - VAO / 2 - 4, y - 74) > 22 ? madeira[0] : y > 82 ? '#ffc890' : y > 72 ? '#d88c84' : '#a0608a');
          else f.ponto(x + i, y, (y >> 2) % 5 === 0 ? madeira[2] : madeira[1]);
          continue;
        }
        const luz = ruido((x + i) / 22, y / 18, 77);
        f.ponto(x + i, y, grade ? madeira[1] : luz > 0.6 ? '#fff0cc' : luz > 0.4 ? '#f6dcac' : '#e6c08c');
      }
    }
    // Coluna redonda, com base de pedra.
    for (let y = 20; y < base; y++) {
      for (let i = 0; i < 11; i++) f.ponto(x + i, y, laca[i < 2 ? 1 : i < 4 ? 0 : i < 8 ? 1 : i < 10 ? 2 : 3]);
    }
    f.caixa(x, 58, 11, 2, '#e8b95c');
    f.caixa(x, base - 26, 11, 2, '#e8b95c');
    f.caixa(x - 2, base - 9, 15, 9, '#7d839d');
    f.caixa(x - 2, base - 9, 15, 2, '#d5d9e6');
  }
  for (let y = 18; y < 36; y++) f.caixa(0, y, largura, 1, y < 20 ? laca[0] : y < 30 ? laca[1] : laca[3]);
  for (let x = 6; x < largura; x += 26) {
    f.caixa(x, 22, 8, 6, '#e8b95c');
    f.caixa(x + 2, 24, 4, 2, laca[3]);
  }
  for (let y = 8; y < 18; y++) f.caixa(0, y, largura, 1, y < 10 ? '#6d6593' : '#3b3556');
  f.caixa(0, base - 18, largura, 6, madeira[1]);
  f.caixa(0, base - 18, largura, 1, madeira[0]);
  f.caixa(0, base, largura, 3, madeira[3]);
  return f;
}

/** Chão de tábuas compridas com um tapete no meio. */
function tabuado(sala: DadosSala, semente: number, p: Paleta): Folha {
  const { largura, altura, chaoTopo, chaoBase } = sala;
  const horizonte = chaoTopo - 12;
  const f = new Folha(largura, altura - horizonte);
  const beira = chaoBase + 9 - horizonte;
  const TABUA = 17;
  const tons = ['#b07c5c', '#a06e52', '#906048', '#7c503e'];
  const meio = 300 - horizonte;
  for (let y = 0; y < beira; y++) {
    const fila = Math.floor(y / TABUA);
    for (let x = 0; x < largura; x++) {
      const emenda = (x + fila * 67) % 148 === 0;
      const veio = ruido(x / 30, y / 1.4 + fila * 9, semente);
      const cor = y % TABUA === 0 || emenda ? '#54342e' : y % TABUA === 1 ? '#c69070' : tons[veio > 0.68 ? 0 : veio > 0.42 ? 1 : veio > 0.25 ? 2 : 3];
      f.ponto(x, y, cor);
      const d = Math.abs(y - meio);
      if (d < 31 && x > 14) {
        const franja = d > 28;
        const losango = (Math.abs((x % 44) - 22) + d) % 22 < 2;
        f.ponto(x, y, franja ? '#e8b95c' : d > 25 ? '#5c1e30' : losango ? '#c8544c' : ruido(x / 5, y / 3, 3) > 0.6 ? '#9c3440' : '#8c2c3a');
      }
    }
  }
  for (let y = 0; y < 9; y++) for (let x = 0; x < largura; x++) if ((x + y) % 2 === 0) f.ponto(x, y, '#3a2430');
  for (let y = beira; y < altura - horizonte; y++) {
    const n = y - beira;
    const cor = n < 2 ? '#e06050' : n < 12 ? '#b83c40' : n < 15 ? '#5c1e30' : null;
    for (let x = 0; x < largura; x++) {
      const poste = x % 74 < 8;
      const nuvem = ruido(x / 34, n / 9, semente + 5);
      f.ponto(x, y, cor ?? (poste && n < 40 ? '#862a38' : nuvem > 0.62 ? p.nuvem[1] : nuvem > 0.5 ? p.nuvem[2] : nuvem > 0.4 ? p.nuvem[3] : p.agua![0]));
    }
  }
  return f;
}

/** Pinheiro torto pelo vento, com a copa em andares. */
function pinheiro(f: Folha, x: number, base: number, r: () => number, semente: number, p: Paleta): void {
  const lado = r() > 0.5 ? 1 : -1;
  const s = semente * 100 + Math.floor(x);
  const tronco = [[0, 0, 9], [lado * -5, -22, 7], [lado * 6, -48, 5.5], [lado * 16, -74, 4], [lado * 12, -96, 2.5]];
  for (let i = 1; i < tronco.length; i++) {
    const [ax, ay, ar] = tronco[i - 1];
    const [bx, by, br] = tronco[i];
    f.membro(x + ax, base + ay, x + bx, base + by, ar, br, TRONCO);
  }
  const andares: [number, number, number][] = [[-30, -46, 22], [38, -58, 24], [-14, -76, 25], [36, -88, 20], [12, -106, 22]];
  andares.forEach(([gx, gy, rx], i) => {
    const de = tronco[Math.min(3, 1 + Math.floor(i * 0.7))];
    f.membro(x + de[0], base + de[1], x + lado * gx, base + gy + 4, 3, 1.4, TRONCO);
    f.tufo(x + lado * gx, base + gy, rx, 8, p.flor, s + i * 5);
    f.tufo(x + lado * gx + 5, base + gy - 6, rx * 0.6, 6, p.flor, s + i * 5 + 2);
  });
}

/** Salgueiro dourado: tronco grosso e ramos que caem até perto do chão. */
function salgueiro(f: Folha, x: number, base: number, r: () => number, semente: number, p: Paleta): void {
  const lado = r() > 0.5 ? 1 : -1;
  const s = semente * 100 + Math.floor(x);
  f.membro(x, base, x + lado * 4, base - 30, 10, 7, TRONCO);
  f.membro(x + lado * 4, base - 30, x - lado * 2, base - 66, 7, 5, TRONCO);
  for (const [gx, gy] of [[-36, -86], [32, -90], [8, -100]]) f.membro(x, base - 56, x + gx, base + gy, 4, 1.6, TRONCO);
  for (let i = 0; i < 50; i++) {
    const cx = Math.round(x + (r() - 0.5) * 18);
    const cy = Math.round(base - r() * 60);
    for (let n = 0; n < 4; n++) if (f.cheio(cx, cy + n)) f.ponto(cx, cy + n, r() > 0.45 ? '#5e3b33' : '#a9785a');
  }
  const copa: [number, number, number, number][] = [
    [-40, -84, 24, 14], [40, -86, 25, 14], [-18, -98, 27, 16], [20, -102, 27, 16], [0, -92, 30, 15],
  ];
  // Ramos compridos primeiro; a copa cobre o começo deles.
  for (let c = -62; c <= 62; c += 2 + r() * 2.5) {
    const curva = 1 - (c / 70) ** 2;
    const tamanho = 26 + curva * 16 + r() * 22;
    const topo = base - 88 + (1 - curva) * 14;
    const tom = Math.floor(r() * 3);
    for (let n = 0; n < tamanho; n++) {
      const t = n / tamanho;
      const px = x + c + Math.sin(n / 9 + c) * 1.6 + (c / 62) * t * 6;
      if (r() < 0.1) continue;
      f.ponto(px, topo + n, p.cacho[Math.min(3, tom + (t > 0.6 ? 1 : 0))]);
      if (n % 3 === 0) f.ponto(px + 1, topo + n, p.cacho[t < 0.4 ? 4 : 1]);
    }
  }
  copa.forEach(([cx, cy, rx, ry], i) => f.tufo(x + cx, base + cy, rx, ry, p.flor, s + i * 5));
}

function glicinia(f: Folha, x: number, base: number, r: () => number, semente: number, p: Paleta): void {
  const lado = r() > 0.5 ? 1 : -1;
  const s = semente * 100 + Math.floor(x);
  // Tronco torcido, em trechos que se cruzam.
  const pontos = [
    [0, 0, 10],
    [lado * 5, -16, 8],
    [lado * -2, -34, 7],
    [lado * 7, -52, 6],
    [lado * 2, -70, 5],
  ];
  const galhos = [[-34, -84], [30, -88], [-14, -96], [48, -74], [-50, -70]];
  for (const [gx, gy] of galhos) f.membro(x + pontos[3][0], base - 52, x + gx, base + gy, 4, 1.6, TRONCO);
  for (let i = 1; i < pontos.length; i++) {
    const [ax, ay, ar] = pontos[i - 1];
    const [bx, by, br] = pontos[i];
    f.membro(x + ax, base + ay, x + bx, base + by, ar, br, TRONCO);
  }
  for (let i = 0; i < 70; i++) {
    // Riscos da casca, só onde já existe tronco.
    const cx = Math.round(x + (r() - 0.5) * 18);
    const cy = Math.round(base - r() * 62);
    for (let n = 0; n < 4; n++) if (f.cheio(cx, cy + n)) f.ponto(cx + (n > 2 ? lado : 0), cy + n, r() > 0.45 ? '#5e3b33' : '#a9785a');
  }

  const copa: [number, number, number, number][] = [
    [-44, -78, 25, 15], [44, -80, 26, 15], [-22, -94, 28, 18], [22, -97, 29, 18], [0, -106, 26, 17], [0, -84, 32, 14],
  ];
  // Cachos primeiro: nascem por baixo das flores da copa.
  for (let c = -64; c <= 66; c += 4 + Math.floor(r() * 3)) {
    const curva = 1 - (c / 78) ** 2;
    cacho(f, x + c, base - 80 + (1 - curva) * 16 + r() * 6, 15 + r() * 20 * (0.5 + curva * 0.6), r, p);
  }
  copa.forEach(([cx, cy, rx, ry], i) => f.tufo(x + cx, base + cy, rx, ry, p.flor, s + i * 5));
  for (let i = 0; i < 9; i++) cacho(f, x - 48 + i * 12 + r() * 6, base - 86 + r() * 12, 10 + r() * 12, r, p);
}

function cacho(f: Folha, x: number, y: number, tamanho: number, r: () => number, p: Paleta): void {
  for (let i = 0; i < tamanho; i++) {
    const t = i / tamanho;
    const meia = 2.7 * (1 - t) + 0.4;
    for (let d = -Math.round(meia); d <= Math.round(meia); d++) {
      if (r() < 0.14 + t * 0.12) continue;
      const claro = d < 0 ? 0 : 1;
      const cor = r() < 0.12 ? p.cacho[4] : p.cacho[Math.min(3, Math.floor(t * 2.4) + claro)];
      f.ponto(x + d, y + i, cor);
    }
  }
}

function chao(sala: DadosSala, semente: number, p: Paleta): Folha {
  const { largura, altura, chaoTopo, chaoBase } = sala;
  const horizonte = chaoTopo - 12;
  const f = new Folha(largura, altura - horizonte);
  const beira = chaoBase + 9 - horizonte;
  const r = acaso(80 + semente);
  const meio = 300 - horizonte + 4;
  const desvios = sala.passagens.filter((p) => p.vertical);

  for (let y = 0; y < beira; y++) {
    for (let x = 0; x < largura; x++) {
      const mancha = ruido(x / 46, y / 9, semente) * 0.65 + ruido(x / 13, y / 3, semente + 1) * 0.35;
      // A trilha passa na altura das passagens e serpenteia.
      const curva = Math.sin(x / 85 + semente) * 14;
      const solto = (ruido(x / 24, y / 4, semente + 4) - 0.5) * 1.5;
      let trilha = 1 - Math.abs(y - meio - curva) / 34 + solto;
      for (const p of desvios) {
        const naSubida = p.vertical === 'sobe' ? y < meio + curva : y > meio + curva;
        if (naSubida) trilha = Math.max(trilha, 1 - Math.abs(x - p.x - Math.sin(y / 26) * 5) / 32 + solto * 0.6);
      }
      if (trilha > 0.52) {
        f.ponto(x, y, p.terra[mancha > 0.6 ? 0 : mancha > 0.36 ? 1 : 2]);
      } else if (trilha > 0.45) {
        f.ponto(x, y, p.beiraDaTrilha);
      } else {
        const sombraDoMato = y < 14 ? 0.25 - y / 60 : 0;
        const n = mancha - sombraDoMato;
        f.ponto(x, y, p.grama[n > 0.62 ? 0 : n > 0.44 ? 1 : n > 0.27 ? 2 : 3]);
      }
    }
  }

  const livre = (y: number) => y > 16 && y < beira - 8;
  if (p.pocas) for (let x = 60; x < largura - 60; x += 110 + r() * 90) poca(f, x, 26 + r() * (beira - 60), 16 + r() * 16, Math.floor(x), p);
  for (let i = 0; i < largura / 7; i++) moita(f, r() * largura, 14 + r() * (beira - 20), 3 + Math.floor(r() * 5), r, p);
  for (let i = 0; i < largura / 34; i++) {
    const x = r() * largura;
    const y = 20 + r() * (beira - 40);
    for (let n = 0; n < 3; n++) flor(f, x + n * 7 + r() * 4, y + r() * 9, r() > 0.45, p);
  }
  for (let i = 0; i < largura / 48; i++) pedra(f, r() * largura, 22 + r() * (beira - 40), 2.5 + r() * 4.5, r, p);
  // Pétalas caídas, juntas em faixas.
  for (let i = 0; i < largura / 45; i++) {
    const x = r() * largura;
    const y = 12 + r() * (beira - 24);
    for (let n = 0; n < 16; n++) {
      const px = x + (r() - 0.5) * 60;
      const py = y + (r() - 0.5) * 7;
      if (!livre(py)) continue;
      f.caixa(px, py, r() > 0.5 ? 3 : 2, 1, p.caidas[r() > 0.4 ? 0 : 1]);
    }
  }
  margem(f, beira, r, semente, p);
  return f;
}

/** Poça rasa: água parada com o céu refletido e a borda de lama. */
function poca(f: Folha, cx: number, cy: number, meia: number, semente: number, { agua }: Paleta): void {
  const [rasa, funda, , risco, borda] = agua ?? ['#4f86bd', '#69a3d4', '', '#bfe0f2', '#7d6a48'];
  for (let y = -Math.ceil(meia / 2.4); y <= meia / 2.4; y++) {
    for (let x = -Math.ceil(meia * 1.3); x <= meia * 1.3; x++) {
      const d = (x / meia) ** 2 + ((y * 2.8) / meia) ** 2 + (ruido((cx + x) / 6, (cy + y) / 2.5, semente) - 0.5) * 0.7;
      if (d > 1) continue;
      const cor = d > 0.78 ? borda : ruido((cx + x) / 9, (cy + y) / 1.2, semente + 1) > 0.62 ? risco : d > 0.5 ? rasa : funda;
      f.ponto(cx + x, cy + y, cor);
    }
  }
}

function moita(f: Folha, x: number, y: number, folhas: number, r: () => number, p: Paleta): void {
  for (let i = 0; i < folhas; i++) {
    const lado = (i - folhas / 2) * 0.9;
    const alto = 4 + r() * 5;
    for (let n = 0; n < alto; n++) {
      const cor = p.capim[n > alto * 0.65 ? 0 : n > 1 ? 1 : 2];
      f.ponto(x + i * 1.6 + (lado * n) / 5, y - n, cor);
    }
  }
}

function flor(f: Folha, x: number, y: number, branca: boolean, p: Paleta): void {
  f.caixa(x + 1, y + 2, 1, 4, p.capim[2]);
  f.ponto(x + 2, y + 4, p.capim[1]);
  const [clara, escura, miolo] = branca ? ['#ffffff', '#dfe6f2', '#ffcf4a'] : p.florzinha;
  f.caixa(x, y, 3, 3, clara);
  f.caixa(x - 1, y + 1, 5, 1, clara);
  f.caixa(x, y + 2, 3, 1, escura);
  f.ponto(x + 1, y + 1, miolo);
}

function pedra(f: Folha, x: number, y: number, tamanho: number, r: () => number, p: Paleta): void {
  f.caixa(x - tamanho, y + tamanho * 0.6, tamanho * 2.2, 2, p.capim[1]);
  f.tufo(x, y, tamanho * 1.25, tamanho * 0.85, PEDRA, Math.floor(r() * 999), 3);
}

/** Beira com grama caída, terra escura e a água embaixo. */
function margem(f: Folha, beira: number, r: () => number, semente: number, p: Paleta): void {
  const { largura, altura } = f;
  const [rasa, media, reflexos, risco] = p.agua ?? ['#2f4a7c', '#38598f', '', '#5582b5'];
  for (let y = beira; y < altura; y++) {
    const fundo = (y - beira) / (altura - beira);
    for (let x = 0; x < largura; x++) {
      const onda = ruido(x / 16, y / 1.6, semente + 30);
      // Reflexo da margem: borda quebrada em riscos deitados, não em pontas.
      const reflexo = 20 + ruido(x / 26, 2, semente + 31) * 12 + (ruido(x / 7, y / 1.2, semente + 32) - 0.5) * 16;
      let cor = fundo < 0.3 ? rasa : fundo < 0.65 || p.agua ? media : '#42699f';
      if (y - beira < reflexo) cor = reflexos ? (onda > 0.6 ? rasa : reflexos) : onda > 0.5 ? '#254567' : '#203a5a';
      else if (onda > 0.78) cor = risco;
      f.ponto(x, y, cor);
    }
  }
  for (let x = 0; x < largura; x++) {
    const terra = 10 + Math.round(ruido(x / 5, 7, semente) * 5);
    for (let n = 0; n < terra; n++) {
      const veio = ruido(x / 3, n / 2, semente + 40);
      f.ponto(x, beira + n, n > terra - 3 ? '#1c1a33' : veio > 0.6 ? '#4b4569' : '#332f52');
    }
    const grama = 3 + Math.round(ruido(x / 2.2, 9, semente) * 6);
    for (let n = -4; n < grama; n++) f.ponto(x, beira + n, p.beira[n > grama - 3 ? 0 : n > 0 ? 1 : 2]);
  }
  for (let x = 6; x < largura; x += 34 + r() * 50) moita(f, x, beira + 8, 7, r, p);
}

function brilhos({ largura }: DadosSala, semente: number, p: Paleta): Folha {
  const f = new Folha(largura, 44);
  const r = acaso(90 + semente);
  for (let i = 0; i < largura / 9; i++) f.caixa(r() * largura, r() * 44, 2 + r() * 6, 1, r() > 0.3 ? (p.agua?.[3] ?? '#a9cdf0') : p.brilho);
  return f;
}
