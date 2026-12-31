import { ARMAS, EVOLUCAO, HABILIDADES, RARIDADES, type IdArma, type IdHabilidade } from '../dados/armas';
import { listar, ondeCai } from '../dados/ondeCai';
import { PECAS, type IdPeca, type LugarPeca } from '../dados/pecas';
import type { TipoDano } from '../dados/tipos';
import {
  copiasDepoisDeEvoluir,
  copiasParaEvoluir,
  danoPorCopia,
  dpsDoHeroi,
  equipar,
  evoluir,
  golpeDaArma,
  habilidadeAberta,
  lugarAberto,
  melhorCombinacao,
  podeEvoluir,
  recargaDaArma,
  vestir,
} from '../sistemas/armas';
import { ataqueDaArma } from '../sistemas/combate';
import type { Heroi, Mundo } from '../sistemas/estado';
import { bonus, defesaDoHeroi, vidaMaxima } from '../sistemas/livro';
import { formatar } from '../sistemas/numeros';
import { tocar } from '../som/som';
import { abrirModal, avisar, botao, criar } from './dom';
import { ICONE_TIPO } from './icones';
import { imagem } from './imagens';
import { paginasDoLivro } from './Livro';
import { vitrine } from './Vitrine';

const NOME_TIPO: Record<TipoDano, string> = { corte: 'Corte', perfuracao: 'Perfuração', impacto: 'Impacto' };
const TIPOS = Object.keys(NOME_TIPO) as TipoDano[];
/** Tempo com o dedo parado para prender ou soltar um espaço. */
const TEMPO_SEGURAR = 450;

export type Aba = 'armas' | 'armadura' | 'livro';
const ABAS: Record<Aba, string> = { armas: 'Armas', armadura: 'Armadura', livro: 'Livro' };

export function abrirBolsa(mundo: Mundo, aoMudar: () => void, aba: Aba = 'armas'): void {
  const { heroi } = mundo;
  const { caixa } = abrirModal('Bolsa');
  const abas = criar('div', 'filtros abas');
  const conteudo = criar('div', 'rolavel');
  caixa.append(abas, conteudo);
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
    abas.replaceChildren(
      ...(Object.keys(ABAS) as Aba[]).map((id) => {
        const b = botao(ABAS[id], () => {
          aba = id;
          desenhar();
          conteudo.scrollTop = 0;
        }, 'pequeno');
        b.setAttribute('aria-pressed', String(id === aba));
        return b;
      }),
    );
    if (aba === 'livro') {
      conteudo.replaceChildren(...paginasDoLivro(mundo, mudou));
      return;
    }
    if (aba === 'armadura') {
      const espelho = criar('div', 'espelho');
      espelho.append(imagem('heroi_vestido', 3));
      conteudo.replaceChildren(espelho, resumo(heroi), ...armadura(heroi, mudou));
      return;
    }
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
  /** O terceiro valor é o que vem de peças e técnicas: fica em verde ao lado. */
  const linha = (itens: [icone: string | null, texto: string, extra?: number][]) => {
    const l = criar('div', 'linha');
    for (const [icone, texto, extra] of itens) {
      const item = criar('span');
      if (icone) item.append(imagem(icone, 1.5));
      item.append(texto);
      if (extra) item.append(criar('span', 'extra', ` +${formatar(extra)}`));
      l.append(item);
    }
    painel.append(l);
  };
  linha([
    [null, `Dano por segundo ${formatar(dpsDoHeroi(heroi))}`],
    ['icone_vida', formatar(atributos.vida), vidaMaxima(heroi) - atributos.vida],
    ['icone_regeneracao', formatar(atributos.regeneracao), atributos.regeneracao * bonus(heroi, 'regeneracao')],
  ]);
  linha([[null, 'Dano'], ...TIPOS.map((t): [string, string] => [ICONE_TIPO[t], formatar(atributos.dano[t])])]);
  linha([[null, 'Defesa'], ...TIPOS.map((t): [string, string, number] => [ICONE_TIPO[t], formatar(atributos.defesa[t]), defesaDoHeroi(heroi, t) - atributos.defesa[t]])]);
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
  const desenho = imagem(`arma_${id}`, 1.6, 66);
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
    vitrine(id),
    criar('h3', '', dados.nome),
    criar('div', 'estrelas', '★'.repeat(estrelas) + '☆'.repeat(EVOLUCAO.maximo - estrelas)),
    criar('p', '', `${RARIDADES[dados.raridade].nome} · ${NOME_TIPO[dados.tipo]} · ${copias} ${copias === 1 ? 'cópia' : 'cópias'}`),
  );
  const tabela = criar('dl');
  const linha = (nome: string, valor: string) => tabela.append(criar('dt', '', nome), criar('dd', '', valor));
  const ataque = ataqueDaArma(copias, porCopia);
  linha('Ataque da arma', formatar(ataque));
  linha('Cada cópia vale', formatar(porCopia));
  linha('Dano por golpe', formatar(golpeDaArma(heroi, id)));
  linha('Tempo entre golpes', `${formatar(recargaDaArma(heroi, id))} s`);
  linha('Dano por segundo', formatar(golpeDaArma(heroi, id) / recargaDaArma(heroi, id)));
  painel.append(tabela, habilidade(heroi, id, dados.habilidade));
  if (dados.segunda) painel.append(habilidade(heroi, id, dados.segunda));

  if (estrelas < EVOLUCAO.maximo) {
    const depois = ataqueDaArma(copiasDepoisDeEvoluir(heroi, id), porCopia * EVOLUCAO.multiplicador);
    const pode = podeEvoluir(heroi, id);
    const b = botao(
      pode ? `Evoluir: ataque ${formatar(ataque)} → ${formatar(depois)}` : `Evoluir: ${copias} de ${copiasParaEvoluir(id)} cópias`,
      () => {
        if (!evoluir(heroi, id)) return;
        tocar('evoluir');
        avisar(estrelas === 0 ? `${dados.nome} evoluiu! Habilidade ${HABILIDADES[dados.segunda ?? dados.habilidade].nome} liberada.` : `${dados.nome} evoluiu!`, 4);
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

const COMO_ABRE: Record<LugarPeca, string> = {
  cabeca: 'O espaço da cabeça abre quando você vencer a chefe da Região 4. As cópias já ficam guardadas.',
  corpo: 'O espaço do corpo abre quando você vencer o chefe da Região 5.',
};

/** Todas as peças que já ganhou, com o botão de vestir. */
function armadura(heroi: Heroi, mudou: () => void): HTMLElement[] {
  const ids = (Object.keys(PECAS) as IdPeca[]).filter((id) => heroi.pecas[id]);
  const paineis = ids.map((id) => {
    const dados = PECAS[id];
    const copias = heroi.pecas[id]!;
    const painel = criar('div', 'papel elmoDaBolsa');
    const quadro = criar('div', 'quadro');
    quadro.style.backgroundColor = RARIDADES[dados.raridade].cor;
    quadro.append(imagem(`peca_${id}`, 2.2));
    const texto = criar('div');
    texto.append(
      criar('h3', '', dados.nome),
      criar('p', '', `${RARIDADES[dados.raridade].nome} · ${copias} ${copias === 1 ? 'cópia' : 'cópias'}`),
      criar('p', 'defende', `+${formatar(dados.defesaPorCopia * copias)} de defesa contra ${NOME_TIPO[dados.tipo].toLowerCase()}`),
      criar('p', '', `Mais cópias: ${lugares(id)}`),
    );
    const vestido = heroi[dados.lugar] === id;
    const b = botao(vestido ? 'Vestido' : 'Vestir', () => {
      if (vestir(heroi, id)) mudou();
    });
    b.disabled = vestido || !lugarAberto(heroi, dados.lugar);
    painel.append(quadro, texto, b);
    return painel;
  });
  for (const lugar of ['cabeca', 'corpo'] as const) {
    if (!lugarAberto(heroi, lugar)) paineis.push(criar('div', 'madeira', COMO_ABRE[lugar]));
  }
  return [...paineis, ...faltam(heroi)];
}

/** O hífen que não quebra a linha mantém "5-2" inteiro nas telas estreitas. */
const lugares = (id: IdPeca) => listar(ondeCai(id)).replaceAll('-', '\u2011');

/** As peças que ainda não achou, na ordem em que aparecem no jogo, e onde procurar. */
function faltam(heroi: Heroi): HTMLElement[] {
  return (Object.keys(PECAS) as IdPeca[]).filter((id) => !heroi.pecas[id]).map((id) => {
    const { nome, raridade, tipo } = PECAS[id];
    const painel = criar('div', 'papel elmoDaBolsa falta');
    const quadro = criar('div', 'quadro');
    quadro.append(imagem(`peca_${id}`, 2.2));
    const texto = criar('div');
    texto.append(
      criar('h3', '', nome),
      criar('p', '', `${RARIDADES[raridade].nome} · defende de ${NOME_TIPO[tipo].toLowerCase()}`),
      criar('p', '', `Onde achar: ${lugares(id)}`),
    );
    painel.append(quadro, texto);
    return painel;
  });
}

function habilidade(heroi: Heroi, id: IdArma, qual: IdHabilidade): HTMLElement {
  const { nome, efeito } = HABILIDADES[qual];
  const aberta = habilidadeAberta(heroi, id, qual);
  const caixa = criar('div', `habilidade${aberta ? '' : ' fechada'}`);
  if (!aberta) caixa.append(imagem('cadeado', 1), ' ');
  caixa.append(criar('strong', '', nome), `: ${efeito}`);
  if (!aberta) caixa.append(' Abre na primeira estrela.');
  return caixa;
}
