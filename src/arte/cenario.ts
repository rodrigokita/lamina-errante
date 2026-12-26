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
  lua: boolean;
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
  lua: false,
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
  lua: false,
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
  lua: false,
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
  lua: true,
};

const PALETAS: Record<IdRegiao, Paleta> = { 1: VALE, 2: CAMPOS, 3: PASSO, 4: BAMBUZAL };

/** Cada camada do cenário com o desenho dela. Quem chama decide quando fazer. */
export function camadasDoCenario(id: IdSala, sala: DadosSala, semente: number): [string, () => Folha][] {
  const p = PALETAS[sala.regiao];
  return [
    [`fundo_ceu_${sala.regiao}`, () => ceu(sala.chaoTopo - 12, p)],
    [`fundo_montanhas_${id}`, () => montanhas(sala, semente, p)],
    [`fundo_arvores_${id}`, () => nevoa(sala, semente, p)],
    [`bosque_${id}`, () => bosque(sala, semente, p)],
    [`chao_${id}`, () => chao(sala, semente, p)],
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
  if (p.lua) luar(f, r);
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
function luar(f: Folha, r: () => number): void {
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
      if (d > 24 && d < 38 && (x + y) % 2 === 0 && d < 31 + ((x * 7 + y * 3) % 7)) f.ponto(x, y, '#4a6ea6');
      if (d > 24) continue;
      const mancha = ruido(x / 7, y / 6, 12);
      f.ponto(x, y, d > 22 ? '#dfe8f4' : mancha > 0.62 ? '#dcdcc8' : mancha > 0.5 ? '#efecd6' : '#fffbe6');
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
  const meio = (sala.passagens[0].y - horizonte) + 4;

  for (let y = 0; y < beira; y++) {
    for (let x = 0; x < largura; x++) {
      const mancha = ruido(x / 46, y / 9, semente) * 0.65 + ruido(x / 13, y / 3, semente + 1) * 0.35;
      // A trilha passa na altura das passagens e serpenteia.
      const curva = Math.sin(x / 85 + semente) * 14;
      const trilha = 1 - Math.abs(y - meio - curva) / 34 + (ruido(x / 24, y / 4, semente + 4) - 0.5) * 1.5;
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
  if (p.pocas) for (let x = 60; x < largura - 60; x += 110 + r() * 90) poca(f, x, 26 + r() * (beira - 60), 16 + r() * 16, Math.floor(x));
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
function poca(f: Folha, cx: number, cy: number, meia: number, semente: number): void {
  for (let y = -Math.ceil(meia / 2.4); y <= meia / 2.4; y++) {
    for (let x = -Math.ceil(meia * 1.3); x <= meia * 1.3; x++) {
      const d = (x / meia) ** 2 + ((y * 2.8) / meia) ** 2 + (ruido((cx + x) / 6, (cy + y) / 2.5, semente) - 0.5) * 0.7;
      if (d > 1) continue;
      const cor = d > 0.78 ? '#7d6a48' : ruido((cx + x) / 9, (cy + y) / 1.2, semente + 1) > 0.62 ? '#bfe0f2' : d > 0.5 ? '#4f86bd' : '#69a3d4';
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
  for (let y = beira; y < altura; y++) {
    const fundo = (y - beira) / (altura - beira);
    for (let x = 0; x < largura; x++) {
      const onda = ruido(x / 16, y / 1.6, semente + 30);
      // Reflexo da margem: borda quebrada em riscos deitados, não em pontas.
      const reflexo = 20 + ruido(x / 26, 2, semente + 31) * 12 + (ruido(x / 7, y / 1.2, semente + 32) - 0.5) * 16;
      let cor = fundo < 0.3 ? '#2f4a7c' : fundo < 0.65 ? '#38598f' : '#42699f';
      if (y - beira < reflexo) cor = onda > 0.5 ? '#254567' : '#203a5a';
      else if (onda > 0.78) cor = '#5582b5';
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
  for (let i = 0; i < largura / 9; i++) f.caixa(r() * largura, r() * 44, 2 + r() * 6, 1, r() > 0.3 ? '#a9cdf0' : p.brilho);
  return f;
}
