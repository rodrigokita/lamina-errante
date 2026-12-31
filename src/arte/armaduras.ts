/**
 * Elmos e couraças do Ren. A peça não vai por cima da roupa: o elmo toma o lugar da cabeça inteira e a
 * couraça, o do corpo inteiro, do pescoço aos pés.
 */
import type { IdPeca } from '../dados/pecas';
import type { Ponto } from '../sistemas/espaco';
import { Folha, type Tons } from './pincel';

export type IdElmo = 'chapeuPalha' | 'elmoLua' | 'elmoSeda' | 'elmoMare';
export type IdCouraca = Exclude<IdPeca, IdElmo>;

/** Vento e fase do pano, como na pose. */
interface Ar {
  vento: number;
  onda: number;
}

const ELMOS: Record<IdElmo, { desenho: readonly string[]; cores: Record<string, string> }> = {
  // Andarilho: chapéu largo de palha puxado sobre os olhos e um lenço vermelho na boca.
  chapeuPalha: {
    desenho: [
      '..........12..........',
      '.........1123.........',
      '........112233........',
      '.......1212323........',
      '......112122323.......',
      '.....11221223233......',
      '....1rrrrrrrrrrR3.....',
      '...112212212232333....',
      '..11221221223223333...',
      '.1122122122232232333..',
      '1122122122232232233334',
      '4444444444444444444444',
      '....hhkkkkkkkkkkk.....',
      '....hhkkekkkkekkk.....',
      '....hhSkeSSSkeSS......',
      '.....hSSSSSSSSSS......',
      '...prrrrrrrrrrrR......',
      '...rrRrrrrRrrrRR......',
      '....RRrrrrrrrRR.......',
    ],
    cores: {
      1: '#fff0b0', 2: '#e8c870', 3: '#c09848', 4: '#6e4c28', r: '#d8453e', R: '#94282f', p: '#ff7c64',
      h: '#2c2438', k: '#7a4a3c', S: '#d89c74', e: '#fff6e0',
    },
  },
  // Cavaleiro da lua: máscara de prata, fenda acesa e a meia-lua abraçando o casco.
  elmoLua: {
    desenho: [
      '...g............g.',
      '..gG............Gg',
      '..gG............Gg',
      '..gGG..1122....GGg',
      '...gGG11222233GGg.',
      '...ggGGG22233GGGg.',
      '....gggGGGGGGGgg..',
      '...11.gggggggg3...',
      '..11222222223333..',
      '..12222222233334..',
      '.112222222333334..',
      '.ffffffffffffffff.',
      '.3322vvvvvvvvvv4..',
      '.33224veevveevv...',
      '44332vveevveevv...',
      '4f433mmmMMMMMMN...',
      '444f33mmMNMNMN....',
      '.4f4.3mMMNMNM.....',
      '..44...MMMNN......',
    ],
    cores: {
      1: '#b4cdf2', 2: '#7898d0', 3: '#4e6ba2', 4: '#314872', f: '#eef4ff', g: '#fff6c8', G: '#e8c860',
      v: '#141026', e: '#9ffff0', m: '#ffffff', M: '#c4cee0', N: '#7884a0',
    },
  },
  // Mariposa: olhos enormes, antenas de pena e gola de pelo. Nenhum rosto à vista.
  elmoSeda: {
    desenho: [
      'w.w............w.w',
      'pwpw..........wpwp',
      '.wppw........wppw.',
      'wwpppw......wpppww',
      '..wwppw....wppww..',
      '....wpp1111ppw....',
      '.....1p1222p23....',
      '....111222222333..',
      '..1112222222233...',
      '.112222222222333..',
      '.12222EEE222EEE3..',
      '.1222EccEE2EccE3..',
      '.1222EcEEE2EcEE4..',
      '.12222ERR322ERR4..',
      '.332222233333344..',
      '.wwwwwwqqqqqwwww..',
      'wwwwwwwwwwwwwwwww.',
      'WwwWwwwWwwwWwwwWW.',
      '.WWWWWWWWWWWWWWW..',
    ],
    cores: {
      1: '#dcc2fa', 2: '#a07cd8', 3: '#6c4ca0', 4: '#46306e', w: '#fffaff', W: '#d6c4e4', p: '#d89cf0', q: '#3a2858',
      E: '#ff5cb0', c: '#ffe6f8', R: '#a82878',
    },
  },
  // Dragão do mar: a boca aberta é a viseira, com os olhos do Ren acesos lá dentro.
  elmoMare: {
    desenho: [
      '......yy..........',
      '....yyYy.y........',
      '...yYyYyyYy.......',
      '..yYyYYyYYy.y.....',
      '.yyYYyY11122YYy...',
      '.yYYyY1122222Yyy..',
      'yyYYY112222222333.',
      '.yYY11222OO222233.',
      'yyYY1222OkkO222233',
      '.yYy1222OkkO222333',
      '..YY12222OO2223333',
      '..Y112222222gggggg',
      '.y11222233tvtvtvt.',
      'yYy1223vvvvvvvvv..',
      '.yYy223veevveev...',
      'yYY.223vvvvvvvv...',
      '.y.4233tvtvtvtt...',
      '...443333gggggg...',
      '....4443333344....',
    ],
    cores: {
      1: '#94e6d2', 2: '#4cac9f', 3: '#2c746f', 4: '#1b4c4e', y: '#ffe48a', Y: '#e89a38', g: '#ffd870', O: '#ffd23c',
      k: '#2a1020', t: '#fffbe8', v: '#10202c', e: '#ffe070',
    },
  },
};

/** Toma o lugar da cabeça. (x, y) é o pescoço. */
export function elmo(id: IdElmo, f: Folha, x: number, y: number, onda: number): void {
  const { desenho, cores } = ELMOS[id];
  if (id === 'elmoSeda') {
    // Véu de seda preso na nuca.
    for (const fita of [1, 0]) {
      for (let i = 0; i < 15; i++) {
        const t = i / 15;
        const px = x - 8 - t * (5 + fita * 3);
        const py = y - 7 + fita * 2 + t * (13 - fita * 4) + Math.sin(onda - t * 5 + fita) * t * 2.4;
        f.caixa(px, py, 3 - Math.round(t), 2, cores[i % 5 === 4 ? 'p' : fita ? 'W' : 'w']);
      }
    }
  }
  if (id === 'chapeuPalha') {
    // Ponta do lenço solta atrás.
    for (let i = 0; i < 9; i++) {
      const t = i / 9;
      f.caixa(x - 7 - t * 8, y + 1 + t * 3 + Math.sin(onda - t * 4) * t * 2.2, 2, i < 6 ? 3 : 2, cores[i % 4 === 3 ? 'R' : 'r']);
    }
  }
  f.mapa(Math.round(x) - desenho[0].length / 2, Math.round(y) - 17, desenho, cores);
}

interface Traje {
  /** Cores das partes que o boneco já sabe desenhar. */
  roupa: { manga: Tons; pele: Tons; calca: Tons; canela: Tons; sapato: Tons };
  costas: (f: Folha, pescoco: Ponto, ar: Ar) => void;
  tronco: (f: Folha, pescoco: Ponto, quadril: Ponto, ar: Ar) => void;
  ombro: (f: Folha, ombro: Ponto, ar: Ar, escuro: boolean) => void;
  braco: (f: Folha, cotovelo: Ponto, mao: Ponto, escuro: boolean) => void;
  /** `sola` é o meio do pé e `dedos`, a ponta dele: o pé pode estar virado. */
  perna: (f: Folha, quadril: Ponto, joelho: Ponto, tornozelo: Ponto, sola: Ponto, dedos: Ponto, escura: boolean) => void;
}

const entre = (a: Ponto, b: Ponto, t: number): Ponto => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
/** Cor pela posição de um lado (-1, na luz) a outro (1, na sombra). */
const luz = (tons: Tons, lado: number): string => tons[lado < -0.45 ? 0 : lado < 0.2 ? 1 : lado < 0.7 ? 2 : 3];

const BRASA: Tons = ['#ff9a5c', '#e0502e', '#a02a2c', '#5e1826'];
const CARVAO: Tons = ['#5c3a48', '#42263a', '#2c1828', '#1c0f1c'];
const OURO: Tons = ['#fff0a8', '#ffc850', '#b87828'];
const FOGO: Tons = ['#fffbd8', '#ffe060', '#ff9a30', '#e8481e'];

const CASCO: Tons = ['#a8dc9c', '#62a868', '#386f50', '#21483c'];
const VENTRE: Tons = ['#fff2cc', '#e8cc90', '#b8925c', '#7a5a3c'];
const COURO: Tons = ['#8c6a48', '#694a38', '#4a322c', '#32211f'];

const LINHO: Tons = ['#f4ead0', '#d8c8a4', '#a89878', '#746652'];
const MUSGO: Tons = ['#6e8258', '#526642', '#3a4a34', '#283428'];
const SELA: Tons = ['#d08a4c', '#a86434', '#784426', '#4c2a1c'];

export const TRAJES: Record<IdCouraca, Traje> = {
  // Viajante: colete de couro amarrado sobre linho, bolsa na cintura e manta enrolada nas costas.
  coleteCouro: {
    roupa: { manga: LINHO, pele: ['#f0bc90', '#d89c74', '#a86c54', '#784838'], calca: MUSGO, canela: LINHO, sapato: [SELA[2], SELA[3]] },
    costas(f, { x, y }) {
      f.membro(x - 7, y + 3, x - 7, y + 9, 3.6, 3.6, ['#7aa0b8', '#54788f', '#3a566c', '#28394c']);
      for (const j of [2, 9]) f.caixa(x - 11, y + j, 8, 1, SELA[1]);
      f.ponto(x - 8, y + 5, '#a8c8d8');
      f.ponto(x - 7, y + 7, '#28394c');
    },
    tronco(f, pescoco, quadril) {
      const alto = quadril.y - pescoco.y;
      for (let j = 0; j < alto + 5; j++) {
        const { x } = entre(pescoco, quadril, Math.min(1, j / alto));
        const meia = j < alto ? 5.8 - Math.abs(j - 3) * 0.12 : 5 + (j - alto) * 0.45;
        for (let i = -Math.round(meia); i <= meia; i++) {
          // Aberto na frente: aparece o linho, com o cordão cruzado.
          const vao = Math.abs(i - 2) < 1.6 && j < alto - 2;
          const cordao = vao && j % 3 === 1;
          const barra = j === alto + 4 || (j > alto && (i + 40) % 4 === 0);
          f.ponto(x + i, pescoco.y + j, cordao ? SELA[3] : vao ? LINHO[1] : barra ? SELA[3] : luz(SELA, i / meia));
        }
      }
      // Cinto, fivela e bolsa.
      for (let i = -5; i <= 5; i++) f.caixa(quadril.x + i, quadril.y - 2, 1, 2, COURO[i < 0 ? 1 : 2]);
      f.caixa(quadril.x + 1, quadril.y - 2, 2, 2, '#ffe08a');
      f.caixa(quadril.x - 5, quadril.y, 4, 4, SELA[2]);
      f.caixa(quadril.x - 5, quadril.y, 4, 1, SELA[0]);
      // Gola de pelo.
      for (let i = -5; i <= 5; i++) f.caixa(pescoco.x + i, pescoco.y + (i % 2 ? 0 : 1), 1, 3, LINHO[(i + 6) % 3 === 0 ? 0 : i > 2 ? 2 : 1]);
    },
    ombro(f, { x, y }, _ar, escuro) {
      const tons = escuro ? SELA.slice(1) : SELA;
      f.membro(x - 1, y + 0.6, x - 1, y + 1.4, 3.6, 3.4, tons);
      f.caixa(x - 4, y + 4, 7, 1, escuro ? SELA[3] : SELA[2]);
      for (const dx of [-3, -1, 1]) f.ponto(x + dx, y + 2, LINHO[escuro ? 2 : 0]);
    },
    braco(f, cotovelo, mao, escuro) {
      const [a, b] = [entre(cotovelo, mao, 0.3), entre(cotovelo, mao, 0.8)];
      f.membro(a.x, a.y, b.x, b.y, 2.3, 2, escuro ? SELA.slice(1) : SELA);
    },
    perna(f, _quadril, joelho, tornozelo, _sola, _dedos, escura) {
      // Faixas enroladas na canela.
      for (const t of [0.35, 0.6, 0.85]) {
        const p = entre(joelho, tornozelo, t);
        f.caixa(p.x - 2, p.y, 5, 1, LINHO[escura ? 3 : 2]);
      }
      f.membro(joelho.x + 1, joelho.y, joelho.x + 1, joelho.y, 1.6, 1.6, escura ? SELA.slice(1) : SELA);
    },
  },
  // Guerreiro em brasa: carvão por baixo, placas vermelhas e uma capa que termina em fogo.
  couracaBrasa: {
    roupa: { manga: CARVAO, pele: CARVAO, calca: CARVAO, canela: BRASA, sapato: [CARVAO[1], CARVAO[3]] },
    costas(f, { x, y }, { vento, onda }) {
      for (let i = -9; i <= 7; i++) {
        const alto = 21 + Math.sin(i * 1.9 + onda) * 3 + (i % 3 === 0 ? 3 : 0);
        for (let j = 0; j < alto; j++) {
          const t = j / alto;
          const px = x - 1 + i * (0.45 + t * 0.55) - t * (2 + vento * 13) + Math.sin(onda - t * 4) * t * 1.6;
          const dobra = Math.sin(i / 1.8 + t * 2) > 0.2 ? 0 : 1;
          const cor = t > 0.93 ? FOGO[1] : t > 0.82 ? FOGO[2] : t > 0.66 ? FOGO[3] : t > 0.45 ? BRASA[2 + dobra] : CARVAO[1 + dobra];
          f.caixa(px, y + 1 + j * (1 - vento * 0.35), 2, 1, cor);
        }
      }
    },
    tronco(f, pescoco, quadril, { onda }) {
      const alto = quadril.y - pescoco.y;
      for (let j = 0; j < alto + 5; j++) {
        const { x } = entre(pescoco, quadril, Math.min(1, j / alto));
        const meia = j < 5 ? 5.6 + j * 0.2 : j < alto - 1 ? 6.4 - (j - 5) * 0.35 : 4.6 + (j - alto) * 0.5;
        for (let i = -Math.round(meia); i <= meia; i++) {
          const cintura = j >= alto - 3 && j < alto;
          // Peito em V aberto sobre o carvão, com a borda dourada.
          const vao = 7 - j - Math.abs(i - 1.5) * 1.5;
          const cor = cintura ? luz(CARVAO, i / meia) : vao > 1.4 ? CARVAO[2] : vao > 0 ? OURO[1] : j > alto && (i + 40) % 4 === 0 ? CARVAO[2] : luz(BRASA, i / meia);
          f.ponto(x + i, pescoco.y + j, cor);
        }
      }
      // Brasa acesa no peito, rachaduras em volta e fivela.
      const c = entre(pescoco, quadril, 0.5);
      const r = 1.6 + Math.sin(onda * 0.8) * 0.4;
      for (const [dx, dy] of [[-3, 1], [-4, 2], [4, 1], [2, 3], [1, 3.6]]) f.ponto(c.x + 1.5 + dx, c.y + dy, FOGO[2]);
      f.membro(c.x + 1.5, c.y, c.x + 1.5, c.y, r, r, FOGO);
      f.caixa(quadril.x, quadril.y - 3, 3, 3, OURO[0]);
      f.ponto(quadril.x + 1, quadril.y - 2, BRASA[2]);
      // Gola alta de metal.
      f.membro(pescoco.x - 4.5, pescoco.y + 1.5, pescoco.x - 5.6, pescoco.y - 3, 1.6, 0.8, OURO);
      f.membro(pescoco.x - 3, pescoco.y + 1.6, pescoco.x + 4, pescoco.y + 1.6, 1.3, 1.1, BRASA);
    },
    ombro(f, { x, y }, { onda }, escuro) {
      const tons = escuro ? CARVAO.slice(1) : CARVAO;
      for (const [dx, sobe] of [[1, 2.6], [-3.8, 5.4], [-1.4, 4.4]]) {
        const treme = Math.sin(onda * 1.2 + dx) * 0.8;
        f.membro(x + dx, y - 1, x + dx - 3 + treme, y - sobe, 1.7, 0.5, escuro ? FOGO.slice(2) : FOGO);
      }
      // Duas lâminas de metal escuro, a de baixo mais larga que a de cima.
      for (let i = 1; i >= 0; i--) {
        const larga = 3.6 + i;
        f.membro(x - 1 - larga + 1.8, y + 0.4 + i * 3, x - 1 + larga - 1.8, y + 0.4 + i * 3, 2, 2, tons);
        f.caixa(x - 1 - larga, y + 2 + i * 3, Math.round(larga * 2), 1, escuro ? OURO[2] : OURO[1]);
      }
    },
    braco(f, cotovelo, mao, escuro) {
      const punho = entre(cotovelo, mao, 0.7);
      f.membro(cotovelo.x, cotovelo.y, punho.x, punho.y, 2.5, 2, escuro ? BRASA.slice(1) : BRASA);
      f.membro(punho.x, punho.y, punho.x, punho.y, 1.6, 1.6, OURO);
    },
    perna(f, quadril, joelho, _tornozelo, _sola, dedos, escura) {
      const tons = escura ? BRASA.slice(1) : BRASA;
      const fim = entre(quadril, joelho, 0.75);
      f.membro(quadril.x, quadril.y + 2, fim.x, fim.y, 3.9, 3.6, tons);
      f.caixa(fim.x - 3, fim.y + 1, 7, 1, OURO[1]);
      f.membro(joelho.x + 1, joelho.y, joelho.x + 1, joelho.y, 1.7, 1.7, OURO);
      f.membro(dedos.x, dedos.y, dedos.x, dedos.y, 1, 1, OURO);
    },
  },
  // Tartaruga guerreira: casco enorme nas costas, barriga de placas e patas pesadas.
  couracaCasco: {
    roupa: { manga: CASCO, pele: CASCO, calca: COURO, canela: CASCO, sapato: [CASCO[2], CASCO[3]] },
    costas(f, { x, y }) {
      const [cx, cy, rx, ry] = [x - 5, y + 7, 8.5, 10.5];
      for (const a of [2.1, 2.65, 3.2, 3.75]) {
        const [px, py] = [cx + Math.cos(a) * rx, cy - Math.sin(a) * ry];
        f.membro(px, py, px + Math.cos(a) * 3.6, py - Math.sin(a) * 3.6, 1.7, 0.4, VENTRE);
      }
      for (let j = -Math.ceil(ry); j <= ry; j++) {
        for (let i = -Math.ceil(rx); i <= rx; i++) {
          const longe = (i / rx) ** 2 + (j / ry) ** 2;
          if (longe > 1) continue;
          // Placas grandes desencontradas, com um miolo claro.
          const fila = Math.floor((j + 12) / 6);
          const a = (((i + fila * 4) % 7) + 7) % 7;
          const b = (j + 12) % 6;
          const risco = a === 0 || b === 0;
          const cor = longe > 0.8 ? VENTRE[j < 0 ? 1 : 2] : risco ? COURO[3] : a > 1 && a < 5 && b > 1 && b < 5 ? COURO[0] : COURO[1];
          f.ponto(cx + i, cy + j, j > 5 && cor === COURO[0] ? COURO[1] : cor);
        }
      }
    },
    tronco(f, pescoco, quadril) {
      const alto = quadril.y - pescoco.y;
      for (let j = 0; j < alto + 5; j++) {
        const t = j / (alto + 5);
        const { x } = entre(pescoco, quadril, Math.min(1, j / alto));
        const meia = 4.8 + Math.sin(t * Math.PI) * 2.2;
        for (let i = -Math.round(meia); i <= meia; i++) {
          // A barriga clara fica virada para a frente.
          const barriga = i > -2;
          const cor = barriga ? (j % 4 === 3 ? VENTRE[3] : VENTRE[i < 2 ? 0 : i < 5 ? 1 : 2]) : i === -2 ? CASCO[3] : luz(CASCO, i / meia);
          f.ponto(x + i, pescoco.y + j, cor);
        }
      }
      // Corda grossa na cintura, com o nó caído.
      for (let i = -6; i <= 6; i++) f.caixa(quadril.x + i, quadril.y - 2, 1, 2, i % 3 === 0 ? '#8a2f34' : '#d8584c');
      f.membro(quadril.x + 3, quadril.y, quadril.x + 4, quadril.y + 5, 1.2, 0.8, ['#ff8a70', '#d8584c', '#8a2f34']);
      f.membro(pescoco.x - 4, pescoco.y + 1.4, pescoco.x + 4, pescoco.y + 1.4, 1.9, 1.6, CASCO);
    },
    ombro(f, { x, y }, _ar, escuro) {
      const tons = escuro ? COURO.slice(1) : COURO;
      const cx = x - 1.6;
      f.membro(cx, y + 1, cx, y + 1.6, 4.4, 4.2, tons);
      // Uma placa clara no meio e os riscos que saem dela.
      f.caixa(cx - 1, y, 3, 3, tons[0]);
      for (const [dx, dy] of [[-2, -1], [2, -1], [-3, -2], [3, -2], [-2, 3], [2, 3], [0, -2], [0, -3], [-3, 1], [-4, 1], [3, 1]]) f.ponto(cx + dx, y + dy, COURO[3]);
      f.membro(cx - 3.8, y + 4.6, cx + 3.8, y + 4.6, 0.9, 0.9, VENTRE.slice(escuro ? 2 : 0));
    },
    braco(f, cotovelo, mao, escuro) {
      const punho = entre(cotovelo, mao, 0.8);
      f.membro(cotovelo.x, cotovelo.y, punho.x, punho.y, 2.7, 2.7, escuro ? CASCO.slice(1) : CASCO);
      const faixa = entre(cotovelo, mao, 0.45);
      f.membro(faixa.x, faixa.y - 1.4, faixa.x, faixa.y + 1.4, 1, 1, VENTRE.slice(1));
    },
    perna(f, _quadril, joelho, tornozelo, sola, dedos, escura) {
      const tons = escura ? CASCO.slice(1) : CASCO;
      f.membro(joelho.x, joelho.y + 1, tornozelo.x, tornozelo.y, 3.3, 2.7, tons);
      f.membro(joelho.x + 1, joelho.y, joelho.x + 1, joelho.y, 2.4, 2.4, VENTRE.slice(escura ? 1 : 0));
      f.membro(sola.x, sola.y, dedos.x, dedos.y, 1.8, 1.5, tons);
      f.membro(dedos.x, dedos.y, dedos.x, dedos.y, 1, 1, VENTRE);
    },
  },
};

/** Lado do ícone de cada peça. */
const LADO_DA_PECA = 28;

/** A peça guardada: o mesmo desenho que vai no corpo, sem o Ren dentro. */
export function pecaGuardada(id: IdPeca): Folha {
  const f = new Folha(LADO_DA_PECA, LADO_DA_PECA);
  if (id in ELMOS) {
    elmo(id as IdElmo, f, 15, 22, 1);
  } else {
    const traje = TRAJES[id as IdCouraca];
    const ar = { vento: 0, onda: 1 };
    const [pescoco, quadril] = [{ x: 15, y: 9 }, { x: 15, y: 21 }];
    if (id === 'couracaCasco' || id === 'coleteCouro') traje.costas(f, pescoco, ar);
    traje.ombro(f, { x: 21, y: 13 }, ar, true);
    traje.tronco(f, pescoco, quadril, ar);
    traje.ombro(f, { x: 10, y: 13 }, ar, false);
  }
  f.contornar();
  return f;
}
