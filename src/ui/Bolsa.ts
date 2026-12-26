import { ARMAS, EVOLUCAO, HABILIDADES, RARIDADES, type IdArma } from '../dados/armas';
import type { TipoDano } from '../dados/tipos';
import {
  copiasDepoisDeEvoluir,
  copiasParaEvoluir,
  danoPorCopia,
  dpsDoHeroi,
  equipar,
  evoluir,
  golpeDaArma,
  habilidadeAtiva,
  melhorCombinacao,
  podeEvoluir,
} from '../sistemas/armas';
import { ataqueDaArma } from '../sistemas/combate';
import type { Heroi, Mundo } from '../sistemas/estado';
import { formatar } from '../sistemas/numeros';
import { tocar } from '../som/som';
import { abrirModal, avisar, botao, criar } from './dom';
import { ICONE_TIPO } from './icones';
import { imagem } from './imagens';

const NOME_TIPO: Record<TipoDano, string> = { corte: 'Corte', perfuracao: 'Perfuração', impacto: 'Impacto' };
const TIPOS = Object.keys(NOME_TIPO) as TipoDano[];
/** Tempo com o dedo parado para prender ou soltar um espaço. */
const TEMPO_SEGURAR = 450;

export function abrirBolsa(mundo: Mundo, aoMudar: () => void): void {
  const { heroi } = mundo;
  const { caixa } = abrirModal('Bolsa');
  const conteudo = criar('div', 'rolavel');
  caixa.append(conteudo);
  let escolhida: IdArma = heroi.espacos.find((e) => e.arma)!.arma!;
  let filtro: TipoDano | null = null;

  const escolher = (id: IdArma) => {
    escolhida = id;
    desenhar();
  };
  const mudou = () => {
    aoMudar();
    desenhar();
  };
  const desenhar = () => {
    conteudo.replaceChildren(
      resumo(heroi),
      equipadas(mundo, escolher, mudou),
      criar('small', 'dicaPequena', 'Segure o dedo em um espaço para prender a arma nele.'),
      filtros(filtro, (tipo) => {
        filtro = tipo;
        desenhar();
      }),
      grade(heroi, escolhida, filtro, escolher),
      detalhe(heroi, escolhida, mudou),
    );
  };
  desenhar();
}

function resumo(heroi: Heroi): HTMLElement {
  const { atributos } = heroi;
  const painel = criar('div', 'madeira');
  const linha = (itens: [string | null, string][]) => {
    const l = criar('div', 'linha');
    for (const [icone, texto] of itens) {
      const item = criar('span');
      if (icone) item.append(imagem(icone, 1.5));
      item.append(texto);
      l.append(item);
    }
    painel.append(l);
  };
  linha([
    [null, `Dano por segundo ${formatar(dpsDoHeroi(heroi))}`],
    ['icone_vida', formatar(atributos.vida)],
    ['icone_regeneracao', formatar(atributos.regeneracao)],
  ]);
  linha([[null, 'Dano'], ...TIPOS.map((t): [string, string] => [ICONE_TIPO[t], formatar(atributos.dano[t])])]);
  linha([[null, 'Defesa'], ...TIPOS.map((t): [string, string] => [ICONE_TIPO[t], formatar(atributos.defesa[t])])]);
  return painel;
}

/** Espaços abertos e o botão que arruma tudo para a região. */
function equipadas(mundo: Mundo, escolher: (id: IdArma) => void, mudou: () => void): HTMLElement {
  const { heroi } = mundo;
  const fila = criar('div', 'equipadas');
  heroi.espacos.forEach((espaco, i) => {
    const { arma } = espaco;
    const b = arma ? peca(heroi, arma, () => escolher(arma)) : botao('', () => undefined, 'peca vazia');
    b.append(criar('span', 'equipada', String(i + 1)));
    if (arma) {
      if (espaco.fixo) {
        const cadeado = imagem('cadeado', 1);
        cadeado.classList.add('presa');
        b.append(cadeado);
      }
      aoSegurar(b, () => {
        espaco.fixo = !espaco.fixo;
        tocar('toque');
        avisar(espaco.fixo ? `${ARMAS[arma].nome} presa no espaço ${i + 1}.` : `Espaço ${i + 1} solto.`, 2);
        mudou();
      });
    }
    fila.append(b);
  });
  fila.append(
    botao('Melhor combinação', () => {
      const trocou = melhorCombinacao(mundo);
      avisar(trocou ? 'Armas trocadas para este lugar.' : 'Você já está com a melhor combinação.', 2);
      if (trocou) mudou();
    }, 'melhor'),
  );
  return fila;
}

function aoSegurar(b: HTMLElement, fazer: () => void): void {
  let relogio: ReturnType<typeof setTimeout> | undefined;
  const soltar = () => clearTimeout(relogio);
  b.addEventListener('pointerdown', () => {
    soltar();
    relogio = setTimeout(fazer, TEMPO_SEGURAR);
  });
  for (const evento of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(evento, soltar);
  b.addEventListener('contextmenu', (e) => e.preventDefault());
}

function filtros(atual: TipoDano | null, escolher: (tipo: TipoDano | null) => void): HTMLElement {
  const fila = criar('div', 'filtros');
  for (const tipo of [null, ...TIPOS]) {
    const b = botao(tipo ? '' : 'Todas', () => escolher(tipo), 'pequeno');
    if (tipo) {
      b.append(imagem(ICONE_TIPO[tipo], 1.6));
      b.setAttribute('aria-label', NOME_TIPO[tipo]);
    }
    b.setAttribute('aria-pressed', String(tipo === atual));
    fila.append(b);
  }
  return fila;
}

/** Quadrado da arma: cor da raridade, tipo, cópias e estrelas. */
function peca(heroi: Heroi, id: IdArma, aoTocar: () => void): HTMLButtonElement {
  const dados = ARMAS[id];
  const b = botao('', aoTocar, 'peca');
  b.style.backgroundColor = RARIDADES[dados.raridade].cor;
  b.setAttribute('aria-label', dados.nome);
  const tipo = imagem(ICONE_TIPO[dados.tipo], 1.2);
  tipo.classList.add('tipo');
  const desenho = imagem(`arma_${id}`, 1.6);
  desenho.classList.add('arma');
  b.append(desenho, tipo, criar('span', 'copias', `x${heroi.armas[id]}`));
  return b;
}

function grade(heroi: Heroi, escolhida: IdArma, filtro: TipoDano | null, aoEscolher: (id: IdArma) => void): HTMLElement {
  const g = criar('div', 'grade');
  for (const id of Object.keys(ARMAS) as IdArma[]) {
    if (!heroi.armas[id] || (filtro && ARMAS[id].tipo !== filtro)) continue;
    const b = peca(heroi, id, () => aoEscolher(id));
    b.classList.toggle('escolhida', id === escolhida);
    const estrelas = heroi.estrelas[id];
    if (estrelas) b.append(criar('span', 'estrelasDaPeca', `★${estrelas}`));
    const espaco = heroi.espacos.findIndex((e) => e.arma === id);
    if (espaco >= 0) b.append(criar('span', 'equipada', String(espaco + 1)));
    g.append(b);
  }
  if (!g.childElementCount) g.append(criar('span', 'nenhuma', 'Nenhuma arma deste tipo ainda.'));
  return g;
}

function detalhe(heroi: Heroi, id: IdArma, aoMudar: () => void): HTMLElement {
  const dados = ARMAS[id];
  const copias = heroi.armas[id]!;
  const estrelas = heroi.estrelas[id] ?? 0;
  const porCopia = danoPorCopia(heroi, id);
  const painel = criar('div', 'papel');
  painel.append(
    criar('h3', '', dados.nome),
    criar('div', 'estrelas', '★'.repeat(estrelas) + '☆'.repeat(EVOLUCAO.maximo - estrelas)),
    criar('p', '', `${RARIDADES[dados.raridade].nome} · ${NOME_TIPO[dados.tipo]} · ${copias} ${copias === 1 ? 'cópia' : 'cópias'}`),
  );
  const tabela = criar('dl');
  const linha = (nome: string, valor: string) => tabela.append(criar('dt', '', nome), criar('dd', '', valor));
  const ataque = ataqueDaArma(copias, porCopia);
  linha('Ataque da arma', formatar(ataque));
  linha('Cada cópia vale', formatar(porCopia));
  linha('Golpe (arma + absorvido)', formatar(golpeDaArma(heroi, id)));
  linha('Tempo entre golpes', `${formatar(dados.recarga)} s`);
  painel.append(tabela, habilidade(heroi, id));

  if (estrelas < EVOLUCAO.maximo) {
    const depois = ataqueDaArma(copiasDepoisDeEvoluir(heroi, id), porCopia * EVOLUCAO.multiplicador);
    const pode = podeEvoluir(heroi, id);
    const b = botao(
      pode ? `Evoluir: ataque ${formatar(ataque)} → ${formatar(depois)}` : `Evoluir: ${copias} de ${copiasParaEvoluir(id)} cópias`,
      () => {
        if (!evoluir(heroi, id)) return;
        tocar('evoluir');
        avisar(estrelas === 0 ? `${dados.nome} evoluiu! Habilidade ${HABILIDADES[dados.habilidade].nome} liberada.` : `${dados.nome} evoluiu!`, 4);
        aoMudar();
      },
      'evoluir',
    );
    b.disabled = !pode;
    painel.append(b);
  }

  const acoes = criar('div', 'acoes');
  heroi.espacos.forEach((espaco, i) => {
    const aqui = espaco.arma === id;
    const b = botao(aqui ? `No espaço ${i + 1}` : `Pôr no espaço ${i + 1}`, () => {
      if (equipar(heroi, id, i)) aoMudar();
    });
    b.disabled = aqui;
    acoes.append(b);
  });
  painel.append(acoes);
  return painel;
}

function habilidade(heroi: Heroi, id: IdArma): HTMLElement {
  const { nome, efeito } = HABILIDADES[ARMAS[id].habilidade];
  const aberta = habilidadeAtiva(heroi, id) !== null;
  const caixa = criar('div', `habilidade${aberta ? '' : ' fechada'}`);
  if (!aberta) caixa.append(imagem('cadeado', 1), ' ');
  caixa.append(criar('strong', '', nome), `: ${efeito}`);
  if (!aberta) caixa.append(' Abre na primeira estrela.');
  return caixa;
}
