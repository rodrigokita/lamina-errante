import type Phaser from 'phaser';
import { criarEspadas } from './espadas';
import { Folha, type Tons } from './pincel';
import { cabecaDeElmo, ELMO_LUA, ELMO_MARE, ELMO_SEDA } from './elmos';

const MADEIRA: Tons = ['#b07a56', '#8a583f', '#663e33', '#472b2a'];
const VERMELHO: Tons = ['#f0705a', '#d24a42', '#a63238', '#76242f'];
const PEDRA: Tons = ['#d5d9e6', '#a9afc4', '#7d839d', '#585d78'];

export function criarObjetos(cena: Phaser.Scene): void {
  criarEspadas(cena);
  planta().registrar(cena, 'planta');
  santuario().registrar(cena, 'santuario');
  lampiao(true).registrar(cena, 'lampiao');
  lampiao(false).registrar(cena, 'lampiao_apagado');
  for (const estado of ['guardado', 'pronto', 'aberto'] as const) bau(estado).registrar(cena, `bau_${estado}`);
  escada(true).registrar(cena, 'escada_sobe');
  escada(false).registrar(cena, 'escada_desce');
  tufoDeJunco().registrar(cena, 'junco');
  laminaInimiga().registrar(cena, 'arma_inimigo');
  lanca(60, ['#ffffff', '#cbd3e6', '#8e97b5'], '#d2323c', 5).registrar(cena, 'arma_lanca');
  lanca(92, ['#ffffff', '#bfe0f2', '#5f8fc0'], '#f5c65a', 9).registrar(cena, 'arma_brejeiro');
  marreta().registrar(cena, 'arma_couracado');
  arco().registrar(cena, 'arma_arco');
  flecha().registrar(cena, 'flecha');
  malho(46, 11, 6.5, ['#ffe9a0', '#d8a84c', '#9c6c30', '#64421f']).registrar(cena, 'arma_monge');
  malho(74, 20, 11, ['#c8ecd0', '#c79a52', '#7f6a3c', '#46492e']).registrar(cena, 'arma_guardiao');
  malho(34, 9, 4.6, ['#c48f62', '#98694a', '#70493a', '#4a302c']).registrar(cena, 'arma_maceiro');
  malho(48, 9, 8, ['#ffffff', '#cfe0f8', '#8fa8d4', '#5a719c']).registrar(cena, 'arma_guardaLua');
  laminaGrande(24, 4, ['#ffffff', '#c8dcf8', '#88a4d0', '#4f6896'], '#5fd0c0', '#26345c').registrar(cena, 'arma_vulto');
  laminaGrande(62, 4, ['#ffffff', '#e4e0f8', '#a89cd8', '#6a5ca0'], '#f0c8ff', '#4a2f6c').registrar(cena, 'arma_tecela');
  cardo().registrar(cena, 'cardo');
  cogumelo().registrar(cena, 'cogumelo');
  raio().registrar(cena, 'raio');
  teia().registrar(cena, 'teia');
  livro().registrar(cena, 'icone_livro');
  tinta(['#6a6f9c', '#3b3f66', '#23264a', '#15172f']).registrar(cena, 'icone_tinta');
  tinta(['#fff0a0', '#ffc94a', '#d98a24', '#9c5418']).registrar(cena, 'icone_tintaRara');
  elmoGuardado(ELMO_LUA).registrar(cena, 'peca_elmoLua');
  elmoGuardado(ELMO_SEDA).registrar(cena, 'peca_elmoSeda');
  elmoGuardado(ELMO_MARE).registrar(cena, 'peca_elmoMare');
  couraca(['#ffb070', '#e06c40', '#a03c38', '#682834'], '#ffe08a', '#fff0a8').registrar(cena, 'peca_couracaBrasa');
  couraca(['#a8dcc0', '#68a890', '#407468', '#284c4a'], '#f0e0b0', '#2f5a54').registrar(cena, 'peca_couracaCasco');
  laminaGrande(70, 14, ['#ffe0b0', '#c08c78', '#7c5460', '#4c3444'], '#e8b95c', '#5a3a3c').registrar(cena, 'arma_ogro');
  malho(46, 14, 7.5, ['#c8b0b0', '#8c7480', '#5c4a58', '#3a2c3a']).registrar(cena, 'arma_caldeireiro');
  laminaGrande(26, 4, ['#ffe8d0', '#d8b0a0', '#94706c', '#5c444c'], '#f07a30', '#443a44').registrar(cena, 'arma_cinzento');
  lanca(56, ['#e8fff0', '#a8d8c4', '#5f988c'], '#ffd070', 6).registrar(cena, 'arma_arpao');
  remo().registrar(cena, 'arma_barqueiro');
  ancora().registrar(cena, 'arma_afogado');
  zarabatana().registrar(cena, 'arma_zarabatana');
  dardo().registrar(cena, 'dardo');
  laminaGrande(28, 5, ['#ffc8b8', '#c86c6c', '#843c50', '#522438'], '#8c7480', '#2a1626').registrar(cena, 'arma_demonio');
  malho(38, 12, 6.5, ['#b89088', '#805c60', '#543c46', '#36242f']).registrar(cena, 'arma_demonioBruto');
  // Os chefes da Caçada.
  malho(50, 15, 8.5, ['#d8e0c8', '#98a488', '#66705c', '#40483e']).registrar(cena, 'arma_cascoVelho');
  galho().registrar(cena, 'arma_maeRaiz');
  laminaGrande(48, 6, ['#fff8c0', '#ffb038', '#e85c28', '#8c2430'], '#5c4448', '#2c1c24').registrar(cena, 'arma_tresBrasas');
  sombrinha().registrar(cena, 'arma_sanguessuga');
  leque().registrar(cena, 'arma_milCaras');
  tenaz().registrar(cena, 'arma_lacraia');
  malho(40, 11, 8, ['#fff4dc', '#e8c8a0', '#b08860', '#704c40']).registrar(cena, 'arma_tambor');
  coluna(['#f0ffd0', '#a8d860', '#5c9440', '#30542c']).registrar(cena, 'coluna_raiz');
  coluna(['#fff4ff', '#d8a8ff', '#8c58e0', '#4c2c8c']).registrar(cena, 'coluna_lua');
  brasa().registrar(cena, 'brasa');
  lotus().registrar(cena, 'lotus');
  coluna(['#fff6c0', '#ffc04a', '#f0702c', '#a83434']).registrar(cena, 'coluna_fogo');
  coluna(['#f0fff0', '#9cf0d0', '#48b0a0', '#20686c']).registrar(cena, 'coluna_agua');
  coluna(['#ffe0dc', '#ff6a5e', '#d8323c', '#8c1c2c']).registrar(cena, 'coluna_sangue');
  lampiaoDoMangue(true).registrar(cena, 'luz_mangue');
  lampiaoDoMangue(false).registrar(cena, 'luz_mangue_apagada');
  laminaGrande(44, 6, ['#f4eef8', '#b9b2c8', '#857d98', '#58506c'], '#c79a52', '#4b7566').registrar(cena, 'arma_elite');
  laminaGrande(66, 10, ['#ffffff', '#cbd3e6', '#8e97b5', '#5c6286'], '#f5c65a', '#6a43a2').registrar(cena, 'arma_capitao');
  laminaGrande(50, 5, ['#ffd0c8', '#ff6a5e', '#d8323c', '#8c1c2c'], '#e8b95c', '#3a3450').registrar(cena, 'arma_rubro');
  cascaDeRio().registrar(cena, 'material_casca');
  dente(['#fffdf0', '#f0e4b8', '#c8a868', '#8c6c3c'], '#ffe04a', 0).registrar(cena, 'material_dente');
  dente(['#c8f8ec', '#8c7cc8', '#58488c', '#342856'], '#6ce0d0', 4).registrar(cena, 'material_presa');
  carvaoSemFim().registrar(cena, 'material_carvao');
  oleoDeVagalume().registrar(cena, 'material_oleo');
  forja().registrar(cena, 'forja');
  monte().registrar(cena, 'monte');
  cadeado().registrar(cena, 'cadeado');
  bandeira().registrar(cena, 'bandeira');
  bolsa().registrar(cena, 'icone_bolsa');
  engrenagem().registrar(cena, 'icone_engrenagem');
  luzDaPassagem(cena);
}

/** Broto de glicínia: um arbusto pequeno com cachos pendurados. */
function planta(): Folha {
  const f = new Folha(30, 28);
  f.membro(15, 26, 14, 14, 2, 1.3, MADEIRA);
  f.membro(14, 17, 7, 11, 1.2, 0.8, MADEIRA);
  f.membro(14, 16, 22, 10, 1.2, 0.8, MADEIRA);
  for (const [x, y, n] of [[5, 12, 9], [10, 13, 11], [20, 13, 11], [25, 11, 9]]) {
    for (let i = 0; i < n; i++) {
      const meia = Math.max(0, Math.round(2 * (1 - i / n)));
      for (let d = -meia; d <= meia; d++) f.ponto(x + d, y + i, (i + d) % 3 === 0 ? '#e2ccff' : i > n / 2 ? '#8557cf' : '#a97cec');
    }
  }
  f.tufo(9, 8, 7, 5, ['#f8f0ff', '#dcc2ff', '#bb94f5', '#9468dc'], 3);
  f.tufo(20, 8, 7, 5, ['#f8f0ff', '#dcc2ff', '#bb94f5', '#9468dc'], 8);
  f.tufo(15, 5, 7, 4, ['#ffffff', '#eadaff', '#c6a2f7', '#a67be6'], 12);
  for (const [x, y, d] of [[12, 24, -1], [18, 25, 1]]) {
    for (let i = 0; i < 5; i++) f.caixa(x + d * i, y - (i > 2 ? 2 : i), 2, 2, i > 2 ? '#3f9b4d' : '#256b45');
  }
  f.contornar();
  return f;
}

function santuario(): Folha {
  const f = new Folha(62, 66);
  for (const x of [15, 46]) {
    f.membro(x, 16, x, 60, 3.2, 3.6, VERMELHO);
    f.caixa(x - 4, 57, 9, 5, PEDRA[1]);
    f.caixa(x - 5, 60, 11, 4, PEDRA[2]);
    f.caixa(x - 5, 60, 11, 1, PEDRA[0]);
  }
  f.caixa(8, 23, 46, 4, VERMELHO[1]);
  f.caixa(8, 23, 46, 1, VERMELHO[0]);
  f.caixa(8, 26, 46, 1, VERMELHO[3]);
  // Viga de cima curvada, com telhado escuro.
  for (let x = 1; x < 61; x++) {
    const sobe = Math.round(((x - 30.5) / 30) ** 2 * 5);
    f.caixa(x, 10 - sobe, 1, 5, VERMELHO[x < 30 ? 1 : 2]);
    f.ponto(x, 10 - sobe, VERMELHO[0]);
    f.caixa(x, 7 - sobe, 1, 3, '#3b3556');
    f.ponto(x, 7 - sobe, '#6d6593');
  }
  f.caixa(27, 14, 8, 10, '#e8b95c');
  f.caixa(28, 15, 6, 8, '#4a3560');
  f.caixa(30, 17, 2, 4, '#ffe9a8');
  // Corda com papéis brancos.
  for (let x = 18; x < 44; x++) {
    const cai = Math.round((1 - ((x - 31) / 13) ** 2) * 4);
    f.caixa(x, 28 + cai, 1, 2, x % 3 ? '#efe2c6' : '#c4a878');
  }
  for (const x of [23, 31, 38]) {
    f.caixa(x, 32, 2, 3, '#ffffff');
    f.caixa(x + 1, 35, 2, 3, '#dfe6f2');
  }
  f.contornar();
  return f;
}

/** Lampião de papel pendurado em um poste torto. */
function lampiao(aceso: boolean): Folha {
  const f = new Folha(24, 48);
  f.membro(6, 45, 7, 10, 1.9, 1.5, MADEIRA);
  f.membro(7, 9, 17, 6, 1.4, 1.1, MADEIRA);
  f.caixa(3, 43, 7, 3, PEDRA[1]);
  f.caixa(2, 44, 9, 2, PEDRA[2]);
  f.caixa(16, 7, 1, 4, '#472b2a');
  const papel: Tons = aceso ? ['#fff8d6', '#ffe08a', '#ffbf5a', '#e8913f'] : ['#8d88a6', '#6f6a8a', '#565270', '#403c58'];
  f.membro(16, 15, 16, 20, 4.3, 4.3, papel);
  for (const y of [14, 17, 20]) f.caixa(12, y, 9, 1, papel[2]);
  f.caixa(13, 10, 7, 2, '#3b3556');
  f.caixa(13, 24, 7, 2, '#3b3556');
  f.caixa(16, 26, 1, 4, aceso ? '#d24a42' : '#565270');
  f.contornar();
  return f;
}

/** Lâmina gasta e dentada dos renegados. */
function laminaInimiga(): Folha {
  const f = new Folha(30, 12);
  for (let i = 0; i < 19; i++) {
    const dente = i % 5 === 3 ? 1 : 0;
    const grossura = i > 16 ? 19 - i : 4 - dente;
    const sobe = Math.round((i / 19) ** 2 * 2);
    for (let g = 0; g < grossura; g++) f.ponto(9 + i, 4 - sobe + g, g === 0 ? '#6b6578' : g === grossura - 1 ? '#dcd5dc' : '#9d95a8');
  }
  f.caixa(7, 3, 2, 6, '#6b5140');
  for (let i = 0; i < 5; i++) f.caixa(2 + i, 5, 1, 2, i % 2 ? '#8f2f35' : '#5b2229');
  f.contornar();
  return f;
}

/** Lâminas pesadas dos guerreiros: engrossam perto da ponta e têm o fio claro. */
function laminaGrande(comprimento: number, grossura: number, aco: Tons, guarda: string, cabo: string): Folha {
  const f = new Folha(comprimento + 4, grossura * 2 + 6);
  const meio = Math.round(f.altura / 2);
  const inicio = Math.round(comprimento * 0.24);
  const lamina = comprimento - inicio;
  for (let i = 0; i < lamina; i++) {
    const t = i / lamina;
    const sobe = Math.round(t * t * grossura * 0.8);
    const ponta = t > 0.8 ? 1 - ((t - 0.8) / 0.2) ** 1.6 : 1;
    const alto = Math.max(1, Math.round(grossura * (0.72 + t * 0.4) * ponta));
    for (let g = 0; g < alto; g++) {
      const p = g / alto;
      const cor = p > 0.8 ? 0 : p > 0.45 ? 1 : p > 0.18 ? 2 : 3;
      f.ponto(inicio + i, meio - Math.round(grossura / 2) - sobe + g + Math.round((1 - ponta) * grossura * 0.2), aco[cor]);
    }
  }
  f.caixa(inicio - 2, meio - Math.round(grossura * 0.8), 2, Math.round(grossura * 1.6), guarda);
  for (let i = 2; i < inicio - 2; i++) f.caixa(i, meio - 1, 1, 3, i % 3 ? cabo : guarda);
  f.contornar();
  return f;
}

/** Placa curva da armadura do Lanceiro, com musgo. */
function cascaDeRio(): Folha {
  const f = new Folha(24, 24);
  f.membro(12, 6, 12, 17, 5.5, 8, ['#c8b48c', '#94805c', '#66583f', '#443a2c']);
  for (const [x0, y0, x1, y1] of [[12, 3, 12, 22], [8, 8, 6, 20], [16, 8, 18, 20]]) f.membro(x0, y0, x1, y1, 0.6, 0.5, ['#3c3226']);
  f.tufo(9, 6, 5, 3, ['#b8e08c', '#74b060', '#437a48', '#2c5438'], 5);
  f.tufo(17, 17, 3, 2, ['#b8e08c', '#74b060', '#437a48', '#2c5438'], 9);
  f.contornar();
  return f;
}

/** Dente de lobo; `curva` entorta a ponta. */
function dente(tons: Tons, brilho: string, curva: number): Folha {
  const f = new Folha(24, 24);
  for (let i = 0; i < 8; i++) {
    const t = i / 8;
    f.membro(9 + t * 3 + Math.sin(t * Math.PI) * curva, 6 + i * 2, 10 + t * 3 + Math.sin(t * Math.PI) * curva, 8 + i * 2, 5 - i * 0.6, 4.5 - i * 0.6, tons);
  }
  f.membro(5, 5, 14, 5, 2.4, 2.4, ['#a86c70', '#80485a', '#563048']);
  for (const [x, y] of [[19, 6], [4, 15], [18, 18]]) {
    f.caixa(x, y - 1, 1, 3, brilho);
    f.caixa(x - 1, y, 3, 1, brilho);
  }
  f.contornar();
  return f;
}

function carvaoSemFim(): Folha {
  const f = new Folha(24, 24);
  for (const [cor, raio, topo] of [['#a83434', 4, 5], ['#f0702c', 3, 6], ['#ffd060', 1.8, 8]] as const) {
    for (const [x, sobe] of [[8, 3], [13, 0], [17, 4]]) f.membro(x, 14, x, topo + sobe, raio, 0.6, [cor]);
  }
  f.membro(8, 17, 16, 17, 5, 5, ['#8c7c88', '#544858', '#372c3e', '#221a2a']);
  for (const [x, y, l] of [[6, 16, 4], [10, 18, 3], [15, 15, 3], [16, 19, 2]]) f.caixa(x, y, l, 1, '#ff9a3c');
  f.contornar();
  return f;
}

function oleoDeVagalume(): Folha {
  const f = new Folha(24, 24);
  f.membro(12, 15, 12, 15, 7, 7, ['#eafff0', '#a8e0c0', '#68a890', '#3c6c60']);
  f.membro(12, 17, 12, 17, 5, 4.6, ['#fdffb0', '#d8f060', '#9cc040', '#5c8c38']);
  f.caixa(10, 4, 5, 6, '#a8d8c4');
  f.caixa(9, 2, 7, 3, '#b07a56');
  f.caixa(9, 2, 7, 1, '#d8a070');
  for (const [x, y] of [[9, 16], [14, 14], [13, 19]]) f.caixa(x, y, 2, 2, '#ffffff');
  f.caixa(7, 11, 1, 4, '#ffffff');
  f.contornar();
  return f;
}

/** Fornalha de barro acesa, com a bigorna na frente. */
function forja(): Folha {
  const f = new Folha(66, 58);
  const barro: Tons = ['#d8a888', '#a87460', '#784c48', '#503238'];
  const ferro: Tons = ['#dfe3ee', '#989eb8', '#646a88', '#40445e'];
  f.membro(19, 18, 19, 5, 5, 4, barro);
  f.caixa(13, 2, 13, 3, '#503238');
  f.membro(19, 30, 19, 47, 13, 15, barro);
  f.membro(19, 46, 19, 40, 8, 7, ['#2a1626']);
  for (const [cor, raio] of [['#d8482c', 6.5], ['#ff9a3c', 4.5], ['#fff0a0', 2.4]] as const) f.membro(19, 48, 19, 42, raio, raio * 0.5, [cor]);
  for (let i = 0; i < 4; i++) f.caixa(5 + i * 7, 53, 7, 3, PEDRA[i % 2 ? 1 : 2]);
  f.caixa(42, 46, 14, 10, MADEIRA[2]);
  f.caixa(42, 46, 14, 2, MADEIRA[0]);
  f.caixa(46, 40, 7, 6, ferro[2]);
  f.caixa(40, 35, 20, 5, ferro[1]);
  f.caixa(40, 35, 20, 1, ferro[0]);
  f.membro(60, 37, 64, 36, 2, 0.8, ferro);
  // Lâmina em brasa esperando o martelo.
  f.caixa(41, 33, 16, 2, '#ff9a3c');
  f.caixa(43, 33, 11, 1, '#fff0a0');
  f.contornar();
  return f;
}

/** Terra remexida no pé das armas fincadas. */
function monte(): Folha {
  const f = new Folha(16, 7);
  f.membro(5, 5, 11, 5, 2.6, 2.6, ['#c89c70', '#946c50', '#684838']);
  f.contornar();
  return f;
}

/** Baú de madeira com cantos de metal: acorrentado, brilhando ou já vazio. */
function bau(estado: 'guardado' | 'pronto' | 'aberto'): Folha {
  const f = new Folha(38, 36);
  const ouro: Tons = ['#fff0a8', '#e8b95c', '#a87434'];
  const aberto = estado === 'aberto';
  const topo = aberto ? 3 : 10;
  for (let j = 0; j < 10; j++) {
    const curva = Math.round(3 * (1 - Math.sqrt(1 - ((9 - j) / 10) ** 2)));
    for (let i = 4 + curva; i < 34 - curva; i++) f.ponto(i, topo + j, aberto ? (j > 6 ? MADEIRA[2] : MADEIRA[3]) : VERMELHO[j < 3 ? 0 : j < 7 ? 1 : 2]);
  }
  if (aberto) f.caixa(5, 13, 28, 7, '#2a1626');
  for (let j = 20; j < 33; j++) for (let i = 4; i < 34; i++) f.ponto(i, j, VERMELHO[j % 5 === 4 ? 3 : i < 12 ? 1 : 2]);
  for (const x of [4, 30]) {
    f.caixa(x, aberto ? 20 : 13, 4, aberto ? 13 : 20, ouro[1]);
    f.caixa(x, aberto ? 20 : 13, 1, aberto ? 13 : 20, ouro[0]);
  }
  f.caixa(4, 19, 30, 2, ouro[1]);
  f.caixa(4, 31, 30, 2, ouro[2]);
  if (!aberto) {
    f.caixa(16, 17, 7, 8, ouro[1]);
    f.caixa(16, 17, 7, 1, ouro[0]);
    f.caixa(19, 20, 1, 3, '#3b2a2a');
  }
  if (estado === 'guardado') {
    // Corrente cruzada.
    for (let i = 0; i < 28; i++) for (const y of [13 + i * 0.6, 30 - i * 0.6]) f.caixa(5 + i, y, 1, 2, PEDRA[i % 4 < 2 ? 0 : 2]);
  }
  f.contornar();
  if (estado === 'pronto') for (const [x, y] of [[7, 5], [19, 2], [31, 6]]) {
    f.caixa(x - 2, y, 5, 1, '#fff6c8');
    f.caixa(x, y - 2, 1, 5, '#ffffff');
  }
  return f;
}

/** Degraus de pedra que entram no mato do fundo ou descem pela beira. */
function escada(sobe: boolean): Folha {
  const f = new Folha(48, 46);
  const degraus = 6;
  for (let d = 0; d < degraus; d++) {
    // O degrau mais longe é mais estreito e mais escuro.
    const longe = sobe ? degraus - 1 - d : d;
    const largo = Math.round(40 - (sobe ? longe * 2.6 : d * 1.2));
    const x = 24 - largo / 2;
    const y = 3 + d * 7;
    const escuro = Math.min(2, Math.floor(longe / 2.2));
    for (let i = 0; i < largo; i++) {
      const falha = Math.sin(i * 1.9 + d * 2.3) > 0.86 ? 1 : 0;
      f.caixa(x + i, y, 1, 4, PEDRA[Math.min(3, escuro + falha)]);
      f.caixa(x + i, y + 4, 1, 3, PEDRA[Math.min(3, escuro + 1 + falha)]);
    }
    f.caixa(x, y + 6, largo, 1, '#3c4058');
  }
  f.contornar();
  return f;
}

function cadeado(): Folha {
  const f = new Folha(16, 18);
  for (let a = Math.PI; a <= Math.PI * 2; a += 0.1) {
    f.caixa(8 + Math.cos(a) * 4 - 1, 7 + Math.sin(a) * 4 - 1, 2, 2, Math.cos(a) < 0 ? '#dfe3ee' : '#858ca6');
  }
  f.caixa(3, 6, 2, 3, '#dfe3ee');
  f.caixa(11, 6, 2, 3, '#858ca6');
  f.caixa(2, 8, 12, 8, '#e8b95c');
  f.caixa(2, 8, 12, 2, '#ffe7a0');
  f.caixa(2, 14, 12, 2, '#a87434');
  f.caixa(7, 10, 2, 4, '#3b2a2a');
  f.contornar();
  return f;
}

/** Estandarte rasgado que marca onde um grupo vai voltar. */
function bandeira(): Folha {
  const f = new Folha(24, 40);
  f.membro(12, 38, 12, 3, 1.2, 1, MADEIRA);
  f.caixa(4, 4, 17, 2, MADEIRA[1]);
  f.caixa(4, 4, 17, 1, MADEIRA[0]);
  for (let x = 5; x < 20; x++) {
    const fim = 27 + Math.round(Math.sin(x * 1.9) * 2 + Math.sin(x * 0.7) * 2);
    for (let y = 6; y < fim; y++) {
      f.ponto(x, y, y < 8 ? '#2d2640' : x < 8 ? '#6d6390' : x < 16 ? '#524a72' : '#3d3658');
    }
  }
  for (const y of [9, 23]) f.caixa(6, y, 13, 1, '#8a7fb0');
  f.contornar();
  return f;
}

function bolsa(): Folha {
  const f = new Folha(28, 28);
  f.membro(14, 18, 14, 18, 9.4, 9.4, ['#ffd873', '#f5a83c', '#d97f2c', '#a85724']);
  f.membro(10, 21, 18, 21, 5.5, 5.5, ['#f5a83c', '#e8902f', '#c56c28', '#a85724']);
  f.membro(9, 6, 14, 10, 3, 2, ['#ffe7a0', '#f5b84c', '#d98a30']);
  f.membro(19, 6, 14, 10, 3, 2, ['#f5b84c', '#d98a30', '#b56a28']);
  f.caixa(9, 10, 10, 2, '#b8323a');
  f.caixa(9, 10, 10, 1, '#f0705a');
  f.contornar();
  return f;
}

function engrenagem(): Folha {
  const f = new Folha(22, 22);
  const aco: Tons = ['#e6e8f2', '#b3b9cc', '#858ca6', '#5d6280'];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    f.membro(11, 11, 11 + Math.cos(a) * 8, 11 + Math.sin(a) * 8, 1.6, 1.6, aco);
  }
  f.membro(11, 11, 11, 11, 6.6, 6.6, aco);
  f.membro(11, 11, 11, 11, 2.8, 2.8, ['#2b2438']);
  f.contornar();
  return f;
}

/** Coluna de luz entre os lampiões: clara no chão, some para cima. */
function luzDaPassagem(cena: Phaser.Scene): void {
  const textura = cena.textures.createCanvas('luz_passagem', 30, 74)!;
  const ctx = textura.getContext();
  for (let y = 0; y < 74; y++) {
    for (let x = 0; x < 30; x++) {
      const lado = 1 - Math.abs(x - 14.5) / 15;
      const faixa = Math.floor(lado * 4) / 4;
      ctx.fillStyle = `rgba(255, 246, 200, ${(0.12 + faixa * 0.62) * (0.45 + (y / 74) * 0.55)})`;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  textura.refresh();
}

/** Hastes finas com espigas marrons, o broto do brejo. */
function tufoDeJunco(): Folha {
  const f = new Folha(30, 36);
  const hastes = [[5, 8, -4], [9, 4, -2], [13, 1, -1], [17, 3, 1], [21, 6, 2], [25, 11, 4], [11, 13, -3], [19, 14, 3]];
  for (const [x, topo, verga] of hastes) {
    const alto = 33 - topo;
    for (let n = 0; n < alto; n++) {
      const t = n / alto;
      const px = 15 + (x - 15) * (0.45 + t * 0.55) + (verga * t * t) / 2;
      f.caixa(px, 33 - n, t < 0.5 ? 2 : 1, 1, t > 0.7 ? '#f4e07a' : t > 0.35 ? '#c0ab48' : '#85803c');
    }
    const px = Math.round(15 + (x - 15) + verga / 2);
    f.caixa(px - 1, topo, 3, 7, '#a0643c');
    f.caixa(px - 1, topo, 1, 7, '#c98a54');
    f.caixa(px + 1, topo + 1, 1, 6, '#6e412c');
  }
  f.tufo(15, 32, 11, 4, ['#f4e07a', '#c9b14c', '#968a3e', '#5f5c34'], 21);
  f.contornar();
  return f;
}

/** Lança com fita perto da ponta. */
function lanca(comprimento: number, aco: Tons, fita: string, ponta: number): Folha {
  const f = new Folha(comprimento + 4, ponta * 2 + 5);
  const meio = Math.floor(f.altura / 2);
  const cabo = comprimento - ponta * 2;
  f.caixa(2, meio - 1, cabo, 1, MADEIRA[0]);
  f.caixa(2, meio, cabo, 1, MADEIRA[1]);
  f.caixa(2, meio + 1, cabo, 1, MADEIRA[3]);
  for (let i = 0; i < ponta * 2; i++) {
    const t = i / (ponta * 2);
    const meia = Math.round(ponta * 0.75 * (t < 0.3 ? 0.4 + t * 2 : (1 - t) * 1.43));
    for (let g = -meia; g <= meia; g++) f.ponto(cabo + 2 + i, meio + g, aco[g < 0 ? 0 : g === 0 ? 1 : 2]);
  }
  f.caixa(cabo - 1, meio - 2, 3, 5, fita);
  for (let i = 0; i < ponta; i++) f.caixa(cabo - 1 - i * 0.4, meio + 2 + i * 0.6, 2, 1, fita);
  f.contornar();
  return f;
}

/** Cabo comprido com uma cabeça pesada de dois aros. */
function malho(comprimento: number, cabeca: number, raio: number, tons: Tons): Folha {
  const f = new Folha(comprimento + 4, Math.ceil(raio) * 2 + 6);
  const meio = Math.floor(f.altura / 2);
  const inicio = comprimento - cabeca - 2;
  f.membro(3, meio, inicio, meio, 1.4, 1.6, MADEIRA);
  f.caixa(2, meio - 1, 3, 3, tons[1]);
  // Cabeça em barril, com aro claro nas duas pontas.
  for (let i = 0; i < cabeca; i++) {
    const t = i / (cabeca - 1);
    const meia = Math.round(raio * (0.82 + Math.sin(t * Math.PI) * 0.18));
    const aro = i < 2 || i > cabeca - 3;
    for (let g = -meia; g <= meia; g++) {
      const p = (g + meia) / (meia * 2);
      const cor = p < 0.2 ? 0 : p < 0.5 ? 1 : p < 0.8 ? 2 : 3;
      f.ponto(inicio + i, meio + g, tons[aro ? Math.max(0, cor - 1) : Math.min(3, cor + (i % 5 === 4 ? 1 : 0))]);
    }
  }
  f.contornar();
  return f;
}

/** Arco armado, apontado para a direita. */
function arco(): Folha {
  const f = new Folha(18, 40);
  for (let y = 3; y < 37; y++) {
    const t = (y - 20) / 17;
    const x = 13 - t * t * 9;
    f.caixa(x - 1, y, 3, 1, Math.abs(t) > 0.85 ? '#ffe45c' : y < 20 ? '#a9744c' : '#7c5038');
    f.ponto(4, y, '#e9e2d0');
  }
  f.caixa(11, 17, 4, 6, '#3a3450');
  f.caixa(11, 17, 1, 6, '#ffe45c');
  f.contornar();
  return f;
}

function flecha(): Folha {
  const f = new Folha(26, 7);
  f.caixa(4, 3, 16, 1, '#d8b48a');
  for (const [x, y] of [[2, 1], [3, 2], [2, 5], [3, 4], [5, 2], [5, 4]]) f.caixa(x, y, 3, 1, '#ffe45c');
  f.mapa(19, 1, ['##...', '####.', '#####', '####.', '##...'], { '#': '#f0f4ff' });
  f.contornar();
  return f;
}

/** Cardo da serra: bola de espinhos com um tufo amarelo que estala. */
function cardo(): Folha {
  const f = new Folha(30, 32);
  const verde: Tons = ['#a9c08a', '#7a9470', '#56705c', '#3c5049'];
  const amarelo: Tons = ['#fffbd0', '#ffe45c', '#e8b52c', '#b07c1c'];
  for (const [x, topo] of [[8, 15], [22, 13], [15, 8]]) {
    f.membro(15, 30, x, topo + 5, 1.5, 1, verde);
    f.membro(x, topo + 2, x, topo + 2, 3.6, 3.6, verde);
    for (let i = -3; i <= 3; i++) for (let n = 0; n < 6 - Math.abs(i); n++) f.ponto(x + i * (1 + n * 0.12), topo - n, amarelo[Math.min(3, Math.floor((5 - n) / 2) + (i > 1 ? 1 : 0))]);
  }
  for (const d of [-1, 1]) {
    for (let i = 0; i < 10; i++) f.caixa(15 + d * i, 29 - Math.sin(i / 4) * 5, 2, i > 7 ? 1 : 2, verde[i % 4 === 0 ? 0 : 1]);
  }
  f.contornar();
  return f;
}

/** Cogumelos que brilham como lampião. */
function cogumelo(): Folha {
  const f = new Folha(30, 28);
  const chapeu: Tons = ['#eaffff', '#8ff0e4', '#48bcc4', '#2a7c98'];
  for (const [x, y, r] of [[8, 14, 5], [22, 16, 4.4], [15, 7, 7]]) {
    f.membro(x + (15 - x) * 0.3, 26, x, y + 2, 2, 1.7, ['#f4f0dc', '#d4ccb4', '#a49a88']);
    for (let j = -Math.round(r * 0.8); j <= 1; j++) {
      const meia = Math.round(r * 1.25 * Math.sqrt(Math.max(0, 1 - (j / r) ** 2)));
      for (let i = -meia; i <= meia; i++) f.ponto(x + i, y + j, chapeu[j === 1 ? 3 : i < -meia * 0.3 && j < -1 ? 0 : i < meia * 0.5 ? 1 : 2]);
    }
    f.caixa(x + r * 0.3, y - 3, 2, 1, '#ffffff');
    f.caixa(x - r * 0.6, y - 1, 1, 1, '#ffffff');
  }
  f.contornar();
  return f;
}

/** Raio que cai do céu; o pé do desenho é onde ele bate. */
function raio(): Folha {
  const f = new Folha(34, 130);
  const nos = [[20, 0], [12, 24], [21, 44], [11, 70], [19, 92], [16, 128]];
  for (const [r0, r1, cor] of [[4.4, 3, '#ffd23c'], [2.6, 1.6, '#fff3a8'], [1.2, 0.8, '#ffffff']] as const) {
    for (let i = 1; i < nos.length; i++) f.membro(nos[i - 1][0], nos[i - 1][1], nos[i][0], nos[i][1], r0, r1, [cor]);
  }
  f.membro(11, 70, 3, 86, 1.2, 0.5, ['#fff3a8']);
  f.membro(21, 44, 30, 58, 1.2, 0.5, ['#fff3a8']);
  return f;
}

/** Teia deitada no chão. */
function teia(): Folha {
  const f = new Folha(66, 46);
  const em = (a: number, d: number): [number, number] => [33 + Math.cos(a) * 31 * d, 23 + Math.sin(a) * 21 * d];
  const linha = ([x0, y0]: [number, number], [x1, y1]: [number, number], cor: string) => {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
    for (let i = 0; i <= n; i++) f.ponto(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, cor);
  };
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const b = ((i + 1) / 10) * Math.PI * 2;
    linha(em(a, 0), em(a, 1), '#d8ccff');
    for (const d of [0.28, 0.5, 0.74, 0.96]) linha(em(a, d), em(b, d), '#ffffff');
  }
  return f;
}

function livro(): Folha {
  const f = new Folha(28, 28);
  f.caixa(5, 4, 18, 21, '#2f5f7c');
  f.caixa(5, 4, 3, 21, '#1f4258');
  f.caixa(8, 4, 15, 1, '#5c97b8');
  f.caixa(7, 22, 16, 2, '#f3e6c8');
  f.caixa(7, 24, 16, 1, '#c9b48c');
  for (const y of [7, 13, 19]) f.caixa(4, y, 4, 1, '#ffe7a0');
  f.caixa(13, 7, 6, 11, '#f7ecd0');
  f.caixa(15, 9, 2, 4, '#2a2338');
  f.caixa(15, 14, 2, 2, '#b8323a');
  f.contornar();
  return f;
}

/** Vidrinho de tinta. */
function tinta(tons: Tons): Folha {
  const f = new Folha(16, 18);
  f.caixa(6, 2, 4, 3, '#b07a56');
  f.caixa(6, 5, 4, 2, '#dfe8f4');
  f.membro(8, 11, 8, 11, 5, 5, tons);
  f.caixa(5, 9, 2, 3, '#ffffff');
  f.contornar();
  return f;
}

function elmoGuardado(e: Parameters<typeof cabecaDeElmo>[1]): Folha {
  const f = new Folha(34, 34);
  cabecaDeElmo(1.5, e, true)(f, 15, 29);
  f.contornar();
  return f;
}

/** Tronco com aros de ferro, a arma do Couraçado. */
function marreta(): Folha {
  const f = new Folha(44, 20);
  f.membro(3, 10, 24, 10, 1.5, 1.8, MADEIRA);
  f.membro(26, 10, 38, 10, 6, 7, ['#c48f62', '#98694a', '#70493a', '#4a302c']);
  for (const x of [25, 36]) {
    f.caixa(x, 3, 3, 14, PEDRA[1]);
    f.caixa(x, 3, 3, 2, PEDRA[0]);
    f.caixa(x, 14, 3, 3, PEDRA[3]);
  }
  f.contornar();
  return f;
}

/** Peito de armadura com ombreiras; `friso` é o cordão e `joia`, o centro. */
function couraca(tons: Tons, friso: string, joia: string): Folha {
  const f = new Folha(34, 34);
  for (let y = 5; y < 31; y++) {
    const meia = y < 9 ? 8 : y < 21 ? 9.5 - (y - 9) * 0.22 : 7 + (y - 21) * 0.4;
    for (let x = -Math.round(meia); x <= meia; x++) {
      if (y < 8 && Math.abs(x) < 4) continue;
      const lado = x / meia;
      const fila = (y - 5) % 5 === 4;
      f.ponto(17 + x, y, fila && x % 3 !== 0 ? friso : tons[lado < -0.4 ? 0 : lado < 0.25 ? 1 : lado < 0.75 ? 2 : 3]);
    }
  }
  // Ombreiras: placas soltas, mais largas embaixo, com a borda dourada.
  for (const d of [-1, 1]) {
    for (let y = 0; y < 10; y++) {
      const meia = 2 + y * 0.25;
      for (let x = -meia; x <= meia; x++) f.ponto(17 + d * (11 + y * 0.15) + x, 5 + y, y === 0 || y === 9 ? friso : y === 5 ? tons[3] : tons[x < 0 ? 1 : 2]);
    }
  }
  f.membro(17, 14, 17, 14, 3, 3, [friso, friso]);
  f.membro(17, 14, 17, 14, 1.7, 1.7, [joia]);
  f.contornar();
  return f;
}

/** Remo comprido com a pá afiada. */
function remo(): Folha {
  const f = new Folha(96, 17);
  f.membro(3, 8, 68, 8, 1.4, 1.6, MADEIRA);
  for (let i = 0; i < 26; i++) {
    const meia = i < 6 ? 2 + i * 0.7 : i > 20 ? 6 - (i - 20) : 6;
    for (let g = -Math.round(meia); g <= meia; g++) f.ponto(67 + i, 8 + g, Math.abs(g) >= meia - 1 ? '#d8f0e0' : g < 0 ? '#5f9484' : '#3c6a62');
  }
  f.caixa(63, 5, 3, 7, '#ffd070');
  f.contornar();
  return f;
}

function ancora(): Folha {
  const f = new Folha(50, 28);
  const ferro: Tons = ['#b8d0cc', '#7c9c9c', '#50706f', '#344c50'];
  f.membro(4, 14, 40, 14, 1.8, 2.4, ferro);
  f.membro(14, 9, 14, 19, 1.5, 1.5, ferro);
  for (const d of [-1, 1]) {
    f.membro(41, 14, 37, 14 + d * 8, 2.4, 2, ferro);
    f.membro(37, 14 + d * 8, 30, 14 + d * 10, 2, 0.8, ferro);
  }
  for (const [x, y] of [[24, 12], [33, 15], [39, 12]]) f.membro(x, y, x, y, 1.3, 1.3, ['#8cd0a0', '#4f9c74']);
  f.contornar();
  return f;
}

function zarabatana(): Folha {
  const f = new Folha(34, 8);
  for (let i = 0; i < 29; i++) f.caixa(2 + i, 2, 1, 4, i % 9 === 0 ? '#ffd070' : i % 9 === 1 ? '#5c4c36' : '#94a868');
  f.caixa(2, 2, 29, 1, '#c8d890');
  f.caixa(2, 5, 29, 1, '#5f7448');
  f.contornar();
  return f;
}

function dardo(): Folha {
  const f = new Folha(18, 7);
  f.caixa(6, 3, 9, 1, '#f0f4e0');
  f.caixa(2, 2, 4, 3, '#ff9a5c');
  f.caixa(2, 3, 3, 1, '#ffe08a');
  f.contornar();
  return f;
}

/** Flor de brasa: pétalas em chama sobre um caule de carvão. */
function brasa(): Folha {
  const f = new Folha(30, 32);
  const carvao: Tons = ['#8c5a5a', '#5c3844', '#3c2432', '#281824'];
  const chama: Tons = ['#fff6c0', '#ffc04a', '#f0702c', '#b83c38'];
  for (const [x, y, k] of [[8, 17, 0.75], [23, 16, 0.8], [15, 11, 1.1]]) {
    f.membro(15, 29, x, y + 4, 1.7, 1.1, carvao);
    for (const d of [-1.6, -0.8, 0.8, 1.6, 0]) f.membro(x + d * 2 * k, y + 2, x + d * 3.4 * k, y - (8 - Math.abs(d) * 2.4) * k, 2.4 * k, 0.4, chama.slice(d === 0 ? 0 : 1));
    f.membro(x, y + 1, x, y - 2 * k, 1.5 * k, 0.6, ['#fffbe0', '#ffe08a']);
  }
  for (const d of [-1, 1]) f.membro(15, 28, 15 + d * 8, 26, 2, 0.8, ['#d85038', '#a8323a', '#782438']);
  f.contornar();
  return f;
}

/** Lótus fechada com uma luz dentro. */
function lotus(): Folha {
  const f = new Folha(32, 28);
  const folha: Tons = ['#7fd0a4', '#3f9478', '#28685a', '#184440'];
  const petala: Tons = ['#fff0f0', '#f8b8c8', '#d07c9c', '#94507c'];
  for (let y = 21; y < 27; y++) {
    const meia = Math.round(13 * Math.sqrt(Math.max(0, 1 - ((y - 23.5) / 3.4) ** 2)));
    for (let x = -meia; x <= meia; x++) f.ponto(16 + x, y, folha[y < 23 ? (x < 0 ? 0 : 1) : x < 3 ? 1 : 2]);
  }
  for (const d of [-2, 2, -1, 1]) f.membro(16 + d * 1.5, 21, 16 + d * 5, 13 - (2 - Math.abs(d)) * 3, 3, 0.7, petala);
  f.membro(16, 18, 16, 13, 4.2, 3.4, ['#fffbe0', '#ffe08a', '#f0a848']);
  f.membro(16, 21, 16, 9, 2.6, 0.5, petala);
  f.membro(13.5, 21, 11, 13, 2.4, 0.5, petala);
  f.membro(18.5, 21, 21, 13, 2.4, 0.5, petala.slice(1));
  f.contornar();
  return f;
}

/** Jato que sobe do chão; o pé do desenho é onde ele nasce. */
function coluna(tons: Tons): Folha {
  const f = new Folha(44, 84);
  for (const [dx, topo, r0] of [[-9, 40, 6], [9, 34, 6], [0, 10, 9]]) {
    for (let i = 3; i >= 0; i--) f.membro(22 + dx, 78, 22 + dx * 1.3, topo + (3 - i) * 0 + i * 2, r0 * (0.35 + i * 0.22), 1 + i * 0.8, [tons[i]]);
  }
  for (const [x, y] of [[8, 30], [35, 24], [14, 14], [31, 8], [5, 52], [39, 48]]) f.caixa(x, y, 3, 3, tons[1]);
  return f;
}

/** Galho torto com uma flor acesa na ponta. */
function galho(): Folha {
  const f = new Folha(62, 26);
  const casca: Tons = ['#c89868', '#8c6444', '#5c4034', '#3c2828'];
  f.membro(3, 15, 22, 12, 1.6, 2, casca);
  f.membro(22, 12, 42, 14, 2, 1.8, casca);
  f.membro(30, 12, 38, 5, 1.2, 0.6, casca);
  f.membro(36, 14, 46, 21, 1.2, 0.5, casca);
  for (const [x, y] of [[38, 5], [27, 9], [46, 21], [20, 15]]) f.membro(x, y, x + 3, y - 1, 1.8, 0.6, ['#c8f088', '#74b850', '#40783c']);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    f.membro(48, 13, 48 + Math.cos(a) * 6, 13 + Math.sin(a) * 6, 1.6, 2.2, ['#ffe0f0', '#ff98c0', '#c85890']);
  }
  f.membro(48, 13, 48, 13, 2.6, 2.6, ['#fffbd0', '#ffd860']);
  f.contornar();
  return f;
}

/** Sombrinha fechada, de ponta afiada. */
function sombrinha(): Folha {
  const f = new Folha(74, 18);
  f.membro(3, 9, 26, 9, 1, 1, ['#e8c890', '#a87848', '#6c4838']);
  for (let i = 0; i < 38; i++) {
    const t = i / 37;
    const r = t < 0.2 ? 2 + t * 18 : 5.6 * (1 - (t - 0.2) / 0.8) + 1;
    for (let j = -Math.round(r); j <= r; j++) {
      const dobra = Math.sin(j * 1.5 + i * 0.12);
      f.ponto(24 + i, 9 + j, ['#ff8c94', '#d83c50', '#94203c', '#5c142c'][dobra > 0.5 ? 0 : dobra > -0.2 ? 1 : j > 2 ? 3 : 2]);
    }
    if (i === 6 || i === 7) f.caixa(24 + i, 9 - Math.round(r), 1, Math.round(r) * 2 + 1, '#ffe8b0');
  }
  f.membro(61, 9, 71, 9, 1.3, 0.4, ['#ffffff', '#c8d0e8', '#8088a8']);
  f.contornar();
  return f;
}

/** Leque de ferro aberto. */
function leque(): Folha {
  const f = new Folha(42, 44);
  const [cx, cy] = [6, 22];
  for (let y = 0; y < 44; y++) {
    for (let x = 0; x < 42; x++) {
      const r = Math.hypot(x - cx, y - cy);
      const a = Math.atan2(y - cy, x - cx);
      if (r > 33 || Math.abs(a) > 0.68) continue;
      const vareta = Math.abs(((a + 0.68) / 0.17) % 1) < 0.22;
      if (r < 14 && !vareta) continue;
      f.ponto(x, y, r > 30 ? '#ffffff' : r > 28 ? '#ffd860' : vareta ? '#4c3870' : r > 22 && Math.hypot(x - 28, y - 22) < 5 ? '#ffe890' : a < 0 ? '#a070d8' : '#7048a8');
    }
  }
  f.membro(3, 22, 10, 22, 2, 1.6, ['#ffe890', '#c89840', '#7c5430']);
  f.contornar();
  return f;
}

/** Pinça de lacraia presa num cabo. */
function tenaz(): Folha {
  const f = new Folha(52, 28);
  const casco: Tons = ['#ffb868', '#e06838', '#94302c', '#5c1c28'];
  f.membro(3, 14, 18, 14, 1.8, 2, ['#8c5c50', '#5c3838', '#3c2028']);
  f.membro(20, 14, 24, 14, 4.4, 4.4, casco);
  for (const s of [-1, 1]) {
    f.membro(25, 14 + s * 3, 34, 14 + s * 9, 2.8, 2.8, casco);
    f.membro(34, 14 + s * 9, 43, 14 + s * 7, 2.6, 1.6, casco);
    f.membro(43, 14 + s * 7, 49, 14 + s * 2, 1.4, 0.4, ['#fff4d0', '#e0c080', '#a87848']);
  }
  f.contornar();
  return f;
}

/** Lampião de pedra da missão de Umi. */
function lampiaoDoMangue(aceso: boolean): Folha {
  const f = new Folha(28, 44);
  f.caixa(7, 38, 14, 5, PEDRA[2]);
  f.caixa(7, 38, 14, 1, PEDRA[0]);
  f.caixa(11, 24, 6, 14, PEDRA[1]);
  f.caixa(15, 24, 2, 14, PEDRA[3]);
  f.caixa(7, 21, 14, 3, PEDRA[1]);
  f.caixa(8, 11, 12, 10, PEDRA[2]);
  f.caixa(10, 13, 8, 7, aceso ? '#ffe08a' : '#1c2c30');
  if (aceso) f.membro(14, 18, 14, 14, 2, 0.8, ['#ffffff', '#fff6d0']);
  f.caixa(13, 13, 1, 7, PEDRA[3]);
  for (let y = 0; y < 7; y++) f.caixa(14 - 4 - y, 4 + y, 8 + y * 2, 1, y < 2 ? PEDRA[0] : y < 5 ? PEDRA[1] : PEDRA[3]);
  f.caixa(12, 1, 4, 3, PEDRA[1]);
  for (const [x, y] of [[8, 40], [17, 36], [6, 22]]) f.caixa(x, y, 3, 2, '#4f9c74');
  f.contornar();
  return f;
}
