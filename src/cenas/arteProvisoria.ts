/**
 * Formas simples das Fases 1 e 2, desenhadas por código com os tamanhos finais.
 * O resto do jogo só conhece os nomes: na Fase 3 a arte entra com os mesmos nomes.
 */
import type Phaser from 'phaser';
import type { DadosSala } from '../dados/regioes';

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

function heroi(cena: Phaser.Scene, nome: string, passo: [number, number], cachecol: number): void {
  criar(cena, nome, 36, 42, (p) => {
    // cachecol comprido, atrás do corpo
    p(4, 15 + cachecol, 9, 3, '#2f6fd0');
    p(1, 17 + cachecol * 2, 7, 3, '#2559ab');
    // pernas
    p(13, 32, 4, 8 - passo[0], '#2b2f45');
    p(19, 32, 4, 8 - passo[1], '#353a56');
    p(13, 39 - passo[0], 5, 2, '#8a5b3c');
    p(19, 39 - passo[1], 5, 2, '#8a5b3c');
    // corpo
    p(11, 18, 14, 15, '#3d4468');
    p(11, 18, 5, 15, '#4d5682');
    p(17, 18, 3, 8, '#e9e2d0');
    p(11, 28, 14, 2, '#c9a45c');
    // braço
    p(22, 20, 4, 8, '#4d5682');
    p(23, 27, 4, 3, '#f0c6a0');
    // cabeça
    p(12, 5, 13, 12, '#f0c6a0');
    p(11, 2, 14, 6, '#23202f');
    p(10, 4, 5, 10, '#23202f');
    p(14, 1, 8, 2, '#37334a');
    p(21, 10, 2, 3, '#23202f');
    // máscara de raposa presa do lado da cabeça
    p(8, 5, 6, 7, '#f7f1e6');
    p(8, 3, 2, 2, '#f7f1e6');
    p(12, 3, 2, 2, '#f7f1e6');
    p(9, 8, 1, 1, '#c8323a');
    p(12, 8, 1, 1, '#c8323a');
    p(10, 11, 2, 2, '#f7f1e6');
    // cachecol no pescoço
    p(10, 15, 15, 4, '#3b82e6');
  }, true);
}

function espadachim(cena: Phaser.Scene, nome: string, passo: [number, number]): void {
  criar(cena, nome, 36, 42, (p) => {
    p(12, 32, 5, 8 - passo[0], '#5b3038');
    p(19, 32, 5, 8 - passo[1], '#6d3a42');
    p(12, 39 - passo[0], 5, 2, '#3a2a2a');
    p(19, 39 - passo[1], 5, 2, '#3a2a2a');
    p(10, 18, 16, 15, '#93424a');
    p(10, 18, 5, 15, '#ab535a');
    p(10, 27, 16, 3, '#3a2a2a');
    p(23, 20, 4, 8, '#ab535a');
    p(24, 27, 4, 3, '#d8a883');
    p(12, 9, 13, 9, '#d8a883');
    p(12, 13, 13, 5, '#3a3344');
    p(20, 11, 3, 1, '#23202f');
    // chapéu de palha
    p(6, 8, 24, 2, '#a8813f');
    p(9, 6, 18, 2, '#cda556');
    p(13, 3, 10, 3, '#e0bd6d');
  }, true);
}

function espada(cena: Phaser.Scene, nome: string, lamina: string, brilho: string, cabo: string): void {
  criar(cena, nome, 26, 9, (p) => {
    p(1, 4, 5, 2, cabo);
    p(6, 2, 2, 5, '#c9a45c');
    p(8, 3, 9, 3, lamina);
    p(16, 2, 6, 3, lamina);
    p(21, 1, 3, 2, lamina);
    p(8, 3, 9, 1, brilho);
    p(16, 2, 6, 1, brilho);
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

export function criarPersonagens(cena: Phaser.Scene): void {
  PASSOS.forEach((passo, i) => {
    heroi(cena, `heroi_andar_${i}`, passo, i % 2);
    espadachim(cena, `espadachim_andar_${i}`, passo);
  });
  heroi(cena, 'heroi_parado_0', [0, 0], 0);
  heroi(cena, 'heroi_parado_1', [0, 0], 1);
  espadachim(cena, 'espadachim_parado_0', [0, 0]);
  espadachim(cena, 'espadachim_parado_1', [0, 0]);

  espada(cena, 'arma_laminaCurvaComum', '#cfd8e6', '#ffffff', '#37334a');
  espada(cena, 'arma_inimigo', '#b9a9a4', '#e8dcd6', '#5b3038');

  criar(cena, 'planta', 26, 24, (p) => {
    p(12, 10, 2, 13, '#4f8a4a');
    p(6, 15, 6, 3, '#63a65a');
    p(14, 13, 7, 3, '#63a65a');
    p(8, 19, 10, 3, '#4f8a4a');
    p(7, 3, 12, 8, '#a98be0');
    p(9, 1, 8, 3, '#c7b0f2');
    p(5, 6, 4, 5, '#8d6fc9');
    p(17, 6, 4, 6, '#8d6fc9');
    p(11, 5, 4, 3, '#efe5ff');
  }, true);

  criar(cena, 'santuario', 46, 56, (p) => {
    p(4, 8, 38, 5, '#c8483f');
    p(1, 5, 44, 4, '#9c302f');
    p(8, 13, 5, 41, '#c8483f');
    p(33, 13, 5, 41, '#b03c38');
    p(8, 20, 30, 4, '#b03c38');
    p(20, 13, 6, 8, '#e0bd6d');
    p(5, 51, 11, 4, '#6f6880');
    p(30, 51, 11, 4, '#6f6880');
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

/** Repete sempre o mesmo "acaso", para o cenário não mudar a cada abertura. */
function acaso(semente: number): () => number {
  let s = semente;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

export function criarCenario(cena: Phaser.Scene, sala: DadosSala): void {
  const { largura, altura, chaoTopo, chaoBase } = sala;
  const horizonte = chaoTopo - 12;

  criar(cena, 'fundo_ceu', 8, horizonte, (p) => {
    const faixas = ['#8f86c9', '#a596d6', '#bda8e0', '#d5bce6', '#ead2ea', '#f6e4ea'];
    const h = Math.ceil(horizonte / faixas.length);
    faixas.forEach((cor, i) => p(0, i * h, 8, h, cor));
  });

  criar(cena, 'fundo_montanhas', largura, horizonte, (p) => {
    for (let x = 0; x < largura; x++) {
      const longe = 62 + Math.sin(x / 41) * 16 + Math.sin(x / 17) * 6;
      const perto = 36 + Math.sin(x / 29 + 2) * 12 + Math.sin(x / 11) * 3;
      p(x, Math.round(horizonte - longe), 1, horizonte, '#a59acb');
      p(x, Math.round(horizonte - perto), 1, horizonte, '#8c86b8');
    }
  });

  criar(cena, 'fundo_arvores', largura, horizonte, (p) => {
    const r = acaso(7);
    for (let x = 6; x < largura; x += 30 + Math.floor(r() * 26)) {
      const h = 46 + Math.floor(r() * 26);
      const topo = horizonte - h;
      p(x + 9, topo + 12, 4, h, '#5d5273');
      p(x, topo + 4, 22, 12, '#a688d6');
      p(x + 3, topo, 16, 6, '#c3abe8');
      for (let g = 0; g < 5; g++) {
        p(x + 1 + g * 4, topo + 16, 2, 5 + Math.floor(r() * 12), g % 2 ? '#b89ce2' : '#9678c9');
      }
    }
  });

  criar(cena, 'chao', largura, altura - horizonte, (p) => {
    const r = acaso(3);
    const base = chaoBase + 8 - horizonte;
    p(0, 0, largura, base, '#a8cf86');
    for (let i = 0; i < 900; i++) {
      const x = Math.floor(r() * largura);
      const y = 14 + Math.floor(r() * (base - 18));
      const tom = r();
      if (tom < 0.6) p(x, y, 2 + Math.floor(r() * 5), 1, '#96c077');
      else if (tom < 0.92) p(x, y, 3, 1, '#bcdc9b');
      else p(x, y, 2, 2, '#cdb6ee');
    }
    // arbustos no limite do chão
    for (let x = -4; x < largura; x += 13) {
      const h = 8 + Math.floor(r() * 7);
      p(x, 12 - h, 15, h, '#5f9a5c');
      p(x + 2, 11 - h, 9, 2, '#7bb56f');
    }
    // beira com grama escura
    p(0, base, largura, 9, '#3f6b4a');
    for (let x = 0; x < largura; x += 4) p(x, base - 3 - Math.floor(r() * 3), 2, 6, '#4f8155');
    // água
    p(0, base + 9, largura, altura, '#5a62a0');
    p(0, base + 9, largura, 3, '#434a80');
    for (let i = 0; i < 120; i++) {
      p(Math.floor(r() * largura), base + 14 + Math.floor(r() * 60), 6 + Math.floor(r() * 14), 1, '#7a83c4');
    }
  });

  criar(cena, 'agua_brilho', largura, 40, (p) => {
    const r = acaso(11);
    for (let i = 0; i < 60; i++) {
      p(Math.floor(r() * largura), Math.floor(r() * 40), 4 + Math.floor(r() * 8), 1, '#c9bff0');
    }
  });
}
