/** Sombra, brilhos e ícones: desenhos pequenos demais para o pincel sombreado. */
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

export function criarEfeitos(cena: Phaser.Scene): void {
  criar(cena, 'sombra', 26, 8, (_, ctx) => {
    ctx.fillStyle = '#1b1626';
    ctx.beginPath();
    ctx.ellipse(13, 4, 12, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // Marca no chão de raros e elites, tingida com a cor da classe.
  criar(cena, 'aura', 46, 20, (_, ctx) => {
    ctx.scale(1, 20 / 46);
    const luz = ctx.createRadialGradient(23, 23, 6, 23, 23, 23);
    luz.addColorStop(0, 'rgba(255,255,255,0.15)');
    luz.addColorStop(0.72, 'rgba(255,255,255,0.5)');
    luz.addColorStop(0.82, 'rgba(255,255,255,1)');
    luz.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = luz;
    ctx.fillRect(0, 0, 46, 46);
  });

  criar(cena, 'luz', 5, 5, (p) => {
    p(1, 0, 3, 5, '#e4d4ff');
    p(0, 1, 5, 3, '#e4d4ff');
    p(1, 1, 3, 3, '#ffffff');
  });
  criar(cena, 'poeira', 7, 5, (p) => {
    p(1, 1, 5, 3, '#e9dcb0');
    p(2, 0, 3, 5, '#e9dcb0');
    p(2, 1, 2, 2, '#fff8dc');
  });
  criar(cena, 'petala', 3, 2, (p) => {
    p(0, 0, 2, 1, '#f3e6ff');
    p(1, 1, 2, 1, '#c6a2f7');
  });
  criar(cena, 'semente', 4, 3, (p) => {
    p(0, 1, 3, 1, '#fff6c8');
    p(2, 0, 2, 1, '#ffe48a');
    p(2, 2, 2, 1, '#ffe48a');
  });
  criar(cena, 'fagulha', 3, 3, (p) => {
    p(1, 0, 1, 3, '#ffe45c');
    p(0, 1, 3, 1, '#ffe45c');
    p(1, 1, 1, 1, '#ffffff');
  });
  criar(cena, 'folhaDeBambu', 5, 2, (p) => {
    p(0, 0, 4, 1, '#d4f8aa');
    p(1, 1, 4, 1, '#66bc74');
  });
  criar(cena, 'brasinha', 3, 3, (p) => {
    p(0, 1, 3, 1, '#ff8a3c');
    p(1, 0, 1, 3, '#ff8a3c');
    p(1, 1, 1, 1, '#fff0a0');
  });
  criar(cena, 'vagalume', 4, 4, (p) => {
    p(1, 0, 2, 4, '#7fc080');
    p(0, 1, 4, 2, '#7fc080');
    p(1, 1, 2, 2, '#fffbc0');
  });
  criar(cena, 'cinza', 3, 2, (p) => {
    p(0, 0, 2, 1, '#c86070');
    p(1, 1, 2, 1, '#743450');
  });
  criar(cena, 'exclama', 7, 13, (p) => {
    p(2, 1, 3, 7, '#ffe45c');
    p(2, 1, 1, 7, '#fff8c0');
    p(2, 9, 3, 3, '#ffe45c');
  }, true);
  criar(cena, 'faisca', 2, 2, (p) => p(0, 0, 2, 2, '#ffffff'));
  criarImpactos(cena);

  // Vento das flutuantes: o disco de quando giram e o anel da espada larga antes de cair.
  for (const [nome, vazio] of [['disco', 0], ['anel', 27]] as const) {
    criar(cena, nome, 61, 61, (_, ctx) => {
      ctx.fillStyle = '#ffffff';
      for (let y = -30; y <= 30; y++) {
        for (let x = -30; x <= 30; x++) {
          const longe = Math.hypot(x, y);
          if (longe <= 30 && longe >= vazio) ctx.fillRect(x + 30, y + 30, 1, 1);
        }
      }
    });
  }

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

/** Raio do anel de cada batida: comum, crítica e a que mata. */
const IMPACTOS = { leve: 11, forte: 17, final: 23 } as const;
export type ForcaDoImpacto = keyof typeof IMPACTOS;
export const QUADROS_DO_IMPACTO = 5;

/** Clarão cheio por um instante, depois só um anel que abre e se quebra, com risquinhos para fora. */
function criarImpactos(cena: Phaser.Scene): void {
  const TEMPOS = [
    { clarao: 0.42, anel: 0.5, grosso: 1.6, risco: [0.6, 0.85], falha: 0 },
    { clarao: 0.24, anel: 0.72, grosso: 1.5, risco: [0.82, 1.1], falha: 0 },
    { clarao: 0, anel: 0.86, grosso: 1, risco: [1, 1.25], falha: 0 },
    { clarao: 0, anel: 0.95, grosso: 1, risco: [1.15, 1.32], falha: 0.35 },
    { clarao: 0, anel: 1, grosso: 1, risco: [1.3, 1.38], falha: 0.7 },
  ];
  for (const [forca, raio] of Object.entries(IMPACTOS)) {
    const meio = Math.ceil(raio * 1.4);
    TEMPOS.forEach(({ clarao, anel, grosso, risco, falha }, i) => {
      criar(cena, `impacto_${forca}_${i}`, meio * 2 + 1, meio * 2 + 1, (p) => {
        for (let y = -meio; y <= meio; y++) {
          for (let x = -meio; x <= meio; x++) {
            const longe = Math.hypot(x, y);
            const volta = (Math.atan2(y, x) / Math.PI + 1) * 4;
            const noAnel = Math.abs(longe - raio * anel) <= grosso / 2 && volta % 1 >= falha;
            if (longe <= raio * clarao) p(x + meio, y + meio, 1, 1, longe > raio * clarao - 1.2 ? '#fff0c0' : '#ffffff');
            else if (noAnel) p(x + meio, y + meio, 1, 1, '#ffffff');
          }
        }
        for (let k = 0; k < 8; k++) {
          const a = ((k + 0.4) / 8) * Math.PI * 2;
          for (let r = raio * risco[0]; r <= raio * risco[1]; r += 0.7) {
            p(Math.round(meio + Math.cos(a) * r), Math.round(meio + Math.sin(a) * r), 1, 1, '#fff0c0');
          }
        }
      });
    });
  }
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
