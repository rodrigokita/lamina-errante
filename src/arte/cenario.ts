/** Cenário das regiões, camada por camada. Cada sala nasce de uma semente. */
import type Phaser from 'phaser';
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
  /** Paredão de juncos e poças no chão. */
  brejo: boolean;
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
  brejo: false,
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
  brejo: true,
};

const PALETAS: Record<IdRegiao, Paleta> = { 1: VALE, 2: CAMPOS };

export function criarCenario(cena: Phaser.Scene, id: IdSala, sala: DadosSala, semente: number): void {
  const p = PALETAS[sala.regiao];
  if (!cena.textures.exists(`fundo_ceu_${sala.regiao}`)) ceu(sala.chaoTopo - 12, p).registrar(cena, `fundo_ceu_${sala.regiao}`);
  montanhas(sala, semente, p).registrar(cena, `fundo_montanhas_${id}`);
  nevoa(sala, semente, p).registrar(cena, `fundo_arvores_${id}`);
  bosque(sala, semente, p).registrar(cena, `bosque_${id}`);
  chao(sala, semente, p).registrar(cena, `chao_${id}`);
  brilhos(sala, semente, p).registrar(cena, `agua_brilho_${id}`);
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
  if (p.brejo) for (let x = 0; x < largura; x += 3 + r() * 3) junco(f, x, base - 14 + r() * 10, 34 + r() * 26, r, p);
  for (const x of arvores) p.arvore(f, x, base + 6, r, semente, p);
  for (let x = -6; x < largura + 12; x += 14 + r() * 10) {
    // Sem mato na frente dos troncos, para a árvore aparecer inteira.
    const perto = arvores.some((a) => Math.abs(a - x) < 26);
    const alto = 12 + r() * 9;
    const meia = 14 + r() * 7;
    if (!perto) f.tufo(x, base + 4 - alto * 0.6, meia, alto, p.mato, Math.floor(x) + 700);
  }
  if (p.brejo) {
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
  if (p.brejo) for (let x = 60; x < largura - 60; x += 110 + r() * 90) poca(f, x, 26 + r() * (beira - 60), 16 + r() * 16, Math.floor(x));
  for (let i = 0; i < largura / 7; i++) moita(f, r() * largura, 14 + r() * (beira - 20), 3 + Math.floor(r() * 5), r, p);
  for (let i = 0; i < largura / 34; i++) {
    const x = r() * largura;
    const y = 20 + r() * (beira - 40);
    for (let n = 0; n < 3; n++) flor(f, x + n * 7 + r() * 4, y + r() * 9, r() > 0.45, p);
  }
  for (let i = 0; i < largura / 48; i++) pedra(f, r() * largura, 22 + r() * (beira - 40), 2.5 + r() * 4.5, r);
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
  f.caixa(x + 1, y + 2, 1, 4, '#2f8450');
  f.ponto(x + 2, y + 4, '#48a254');
  const [clara, escura, miolo] = branca ? ['#ffffff', '#dfe6f2', '#ffcf4a'] : p.florzinha;
  f.caixa(x, y, 3, 3, clara);
  f.caixa(x - 1, y + 1, 5, 1, clara);
  f.caixa(x, y + 2, 3, 1, escura);
  f.ponto(x + 1, y + 1, miolo);
}

function pedra(f: Folha, x: number, y: number, tamanho: number, r: () => number): void {
  f.caixa(x - tamanho, y + tamanho * 0.6, tamanho * 2.2, 2, '#3f8f49');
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
