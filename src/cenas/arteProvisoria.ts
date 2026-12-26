/**
 * O que ainda usa formas simples: elite, chefe, rival, ícones e efeitos.
 * O resto do jogo só conhece os nomes: na Fase 3 a arte entra com os mesmos nomes.
 */
import type Phaser from 'phaser';

type Pintar = (x: number, y: number, largura: number, altura: number, cor: string) => void;

const CONTORNO = [38, 26, 48];

function criar(
  cena: Phaser.Scene,
  nome: string,
  largura: number,
  altura: number,
  desenhar: (p: Pintar, ctx: CanvasRenderingContext2D) => void,
  contorno = false,
): void {
  const textura = cena.textures.createCanvas(nome, largura, altura)!;
  const ctx = textura.getContext();
  desenhar((x, y, w, h, cor) => {
    ctx.fillStyle = cor;
    ctx.fillRect(x, y, w, h);
  }, ctx);
  if (contorno) contornar(ctx, largura, altura);
  textura.refresh();
}

/** Pinta de escuro todo pixel vazio encostado em um pixel desenhado. */
function contornar(ctx: CanvasRenderingContext2D, largura: number, altura: number): void {
  const imagem = ctx.getImageData(0, 0, largura, altura);
  const cheio = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < largura && y < altura && imagem.data[(y * largura + x) * 4 + 3] > 0;
  const pontos: number[] = [];
  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      if (cheio(x, y)) continue;
      if (cheio(x - 1, y) || cheio(x + 1, y) || cheio(x, y - 1) || cheio(x, y + 1)) {
        pontos.push((y * largura + x) * 4);
      }
    }
  }
  for (const p of pontos) {
    imagem.data.set([...CONTORNO, 255], p);
  }
  ctx.putImageData(imagem, 0, 0);
}

/** Altura das pernas em cada quadro do passo: [esquerda, direita]. */
const PASSOS: [number, number][] = [
  [0, 0],
  [3, 0],
  [0, 0],
  [0, 3],
];

interface Roupa {
  escura: string;
  clara: string;
  faixa: string;
}

/** Guerreiro grande, de armadura. Serve ao elite, ao chefe e ao rival da introdução. */
function guerreiro(
  cena: Phaser.Scene,
  nome: string,
  passo: [number, number],
  m: { altura: number; ombro: number; perna: number; cabeca: number; chifre: number },
  cor: Roupa & { capa: string; elmo: string; olho: string },
): void {
  const largura = m.ombro + 26;
  const meio = largura / 2;
  const topoCabeca = 2 + m.chifre;
  const topoCorpo = topoCabeca + m.cabeca;
  const topoPerna = m.altura - m.perna;
  const tronco = topoPerna - topoCorpo;
  criar(cena, nome, largura, m.altura + 2, (p) => {
    const e = meio - m.ombro / 2;
    // capa
    p(e - 4, topoCorpo + 3, m.ombro, tronco + m.perna * 0.6, cor.capa);
    // pernas
    const pe = Math.round(m.ombro * 0.34);
    p(e + 3, topoPerna, pe, m.perna - passo[0], cor.escura);
    p(e + m.ombro - pe - 3, topoPerna, pe, m.perna - passo[1], cor.clara);
    // tronco com placas
    p(e, topoCorpo, m.ombro, tronco, cor.escura);
    p(e, topoCorpo, Math.round(m.ombro * 0.35), tronco, cor.clara);
    for (let y = topoCorpo + 5; y < topoPerna - 3; y += 5) p(e + 2, y, m.ombro - 4, 1, cor.faixa);
    p(e, topoPerna - 4, m.ombro, 4, cor.faixa);
    // ombreiras e braço
    p(e - 4, topoCorpo - 1, 9, 7, cor.clara);
    p(e + m.ombro - 5, topoCorpo - 1, 9, 7, cor.escura);
    p(e + m.ombro - 2, topoCorpo + 6, 5, Math.round(tronco * 0.5), cor.clara);
    // cabeça e elmo
    const c = meio - m.cabeca / 2;
    p(c, topoCabeca, m.cabeca, m.cabeca, '#2b2230');
    p(c - 2, topoCabeca, m.cabeca + 4, Math.round(m.cabeca * 0.45), cor.elmo);
    p(c - 4, topoCabeca + Math.round(m.cabeca * 0.4), m.cabeca + 8, 2, cor.elmo);
    p(meio + 1, topoCabeca + Math.round(m.cabeca * 0.62), 4, 2, cor.olho);
    for (let i = 0; i < m.chifre; i++) {
      p(c - 2 - i / 2, topoCabeca - i, 2, 1, '#e0bd6d');
      p(c + m.cabeca + i / 2, topoCabeca - i, 2, 1, '#e0bd6d');
    }
  }, true);
}

/** Desenho feito com letras: '#' na cor principal, 'o' na cor clara. */
function icone(cena: Phaser.Scene, nome: string, cor: string, claro: string, linhas: string[]): void {
  criar(cena, nome, 11, 11, (p) => {
    linhas.forEach((linha, y) => {
      [...linha].forEach((letra, x) => {
        if (letra !== '.') p(x + 1, y + 1, 1, 1, letra === 'o' ? claro : cor);
      });
    });
  }, true);
}

const INIMIGOS_ANDANDO: ((cena: Phaser.Scene, quadro: string, passo: [number, number]) => void)[] = [
  (c, q, p) =>
    guerreiro(c, `elite_${q}`, p, { altura: 50, ombro: 22, perna: 13, cabeca: 13, chifre: 4 }, {
      escura: '#4d3a6b', clara: '#664f8c', faixa: '#c9a45c', capa: '#7a2f45', elmo: '#3b2c54', olho: '#ffd36b',
    }),
  (c, q, p) =>
    guerreiro(c, `capitao_${q}`, p, { altura: 80, ombro: 36, perna: 21, cabeca: 19, chifre: 11 }, {
      escura: '#5c2430', clara: '#7d3240', faixa: '#c9a45c', capa: '#2b2b40', elmo: '#3a1c26', olho: '#ff7a4d',
    }),
  (c, q, p) =>
    guerreiro(c, `rubro_${q}`, p, { altura: 58, ombro: 22, perna: 17, cabeca: 14, chifre: 0 }, {
      escura: '#23202f', clara: '#37334a', faixa: '#8f1f2b', capa: '#8f1f2b', elmo: '#16141f', olho: '#ff4040',
    }),
];

export function criarProvisorios(cena: Phaser.Scene): void {
  PASSOS.forEach((passo, i) => {
    INIMIGOS_ANDANDO.forEach((desenhar) => desenhar(cena, `andar_${i}`, passo));
  });
  for (const i of [0, 1]) INIMIGOS_ANDANDO.forEach((desenhar) => desenhar(cena, `parado_${i}`, [0, 0]));

  criar(cena, 'arma_espadaRetaComum', 28, 9, (p) => {
    p(1, 4, 5, 2, '#5b3038');
    p(6, 1, 2, 7, '#c9a45c');
    p(8, 3, 16, 3, '#cfd8e6');
    p(24, 4, 3, 1, '#cfd8e6');
    p(8, 4, 16, 1, '#ffffff');
  }, true);
  for (const [nome, lamina, brilho] of [
    ['arma_capitao', '#a9a3b5', '#ece8f5'],
    ['arma_rubro', '#c8232f', '#ff8a8a'],
  ]) {
    criar(cena, nome, 50, 13, (p) => {
      p(1, 6, 9, 3, '#37334a');
      p(10, 3, 3, 8, '#c9a45c');
      p(13, 4, 20, 5, lamina);
      p(32, 3, 11, 5, lamina);
      p(42, 2, 5, 3, lamina);
      p(13, 4, 20, 1, brilho);
      p(32, 3, 11, 1, brilho);
    }, true);
  }

  criar(cena, 'cadeado', 15, 17, (p) => {
    p(4, 1, 7, 2, '#b9a9a4');
    p(3, 2, 2, 6, '#b9a9a4');
    p(10, 2, 2, 6, '#b9a9a4');
    p(1, 7, 13, 9, '#c9a45c');
    p(1, 7, 13, 2, '#e8cd8c');
    p(7, 10, 2, 4, '#4a3b46');
  }, true);
  criar(cena, 'bandeira', 15, 26, (p) => {
    p(2, 1, 2, 24, '#6b4a36');
    p(4, 2, 10, 9, '#b8323a');
    p(4, 2, 10, 2, '#d9575a');
    p(7, 5, 3, 3, '#f3ead7');
  }, true);

  criar(cena, 'sombra', 26, 8, (_, ctx) => {
    ctx.fillStyle = '#1b1626';
    ctx.beginPath();
    ctx.ellipse(13, 4, 12, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  criar(cena, 'luz', 5, 5, (p) => {
    p(1, 0, 3, 5, '#e4d4ff');
    p(0, 1, 5, 3, '#e4d4ff');
    p(1, 1, 3, 3, '#ffffff');
  });
  criar(cena, 'faisca', 2, 2, (p) => p(0, 0, 2, 2, '#ffffff'));

  // Meia-lua branca do golpe, apontada para a direita.
  criar(cena, 'arco', 44, 76, (_, ctx) => {
    for (let y = 0; y < 76; y++) {
      for (let x = 0; x < 44; x++) {
        const fora = Math.hypot(x - 2, y - 38);
        const dentro = Math.hypot(x + 10, y - 38);
        if (fora > 38 || dentro < 42) continue;
        ctx.fillStyle = fora > 35 ? '#9fc4ff' : '#ffffff';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
}

export function criarIcones(cena: Phaser.Scene): void {
  icone(cena, 'icone_corte', '#ffffff', '#cfe3ff', [
    '...####..', '.####....', '.###.....', '###......', '###......', '###......', '.###.....', '.####....', '...####..',
  ]);
  icone(cena, 'icone_perfuracao', '#ffffff', '#cfe3ff', [
    '....#....', '...###...', '..#####..', '.#######.', '....#....', '....#....', '....#....', '....#....', '....#....',
  ]);
  icone(cena, 'icone_impacto', '#ffffff', '#cfe3ff', [
    '....#....', '...###...', '...###...', '...###...', '..#####..', '.#######.', '####.####', '###...###', '.........',
  ]);
  icone(cena, 'icone_vida', '#e5484d', '#ffb3b0', [
    '.##...##.', '#oo#.####', '#o#######', '#########', '.#######.', '..#####..', '...###...', '....#....', '.........',
  ]);
  icone(cena, 'icone_regeneracao', '#4fbf67', '#c4f5cd', [
    '...###...', '...#o#...', '...#o#...', '####o####', '#ooooooo#', '####o####', '...#o#...', '...#o#...', '...###...',
  ]);
  icone(cena, 'icone_defesa', '#5b9be0', '#d2e8ff', [
    '#########', '#oo#####.', '#oo######', '#oo######', '#oo######', '.#o#####.', '.#######.', '..#####..', '....#....',
  ].map((l) => l.padEnd(9, '.')));
}
