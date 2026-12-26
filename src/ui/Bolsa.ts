import { ARMAS, RARIDADES, type IdArma } from '../dados/armas';
import type { TipoDano } from '../dados/tipos';
import { dpsDoHeroi, equipar, golpeDaArma } from '../sistemas/armas';
import { ataqueDaArma } from '../sistemas/combate';
import type { Heroi } from '../sistemas/estado';
import { formatar } from '../sistemas/numeros';
import { abrirModal, botao, criar } from './dom';
import { ICONE_TIPO } from './icones';
import { imagem } from './imagens';

const NOME_TIPO: Record<TipoDano, string> = { corte: 'Corte', perfuracao: 'Perfuração', impacto: 'Impacto' };
const TIPOS = Object.keys(NOME_TIPO) as TipoDano[];

export function abrirBolsa(heroi: Heroi, aoMudar: () => void): void {
  const { caixa, fechar } = abrirModal('Bolsa');
  const conteudo = criar('div', 'rolavel');
  caixa.append(conteudo, botao('Voltar ao jogo', fechar));
  let escolhida: IdArma = heroi.espacos.find((e) => e.arma)!.arma!;

  const desenhar = () => {
    conteudo.replaceChildren(
      resumo(heroi),
      grade(heroi, escolhida, (id) => {
        escolhida = id;
        desenhar();
      }),
      detalhe(heroi, escolhida, () => {
        aoMudar();
        desenhar();
      }),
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
  painel.append(criar('small', '', 'Dano absorvido'));
  linha(TIPOS.map((t) => [ICONE_TIPO[t], formatar(atributos.dano[t])]));
  painel.append(criar('small', '', 'Defesa contra'));
  linha(TIPOS.map((t) => [ICONE_TIPO[t], formatar(atributos.defesa[t])]));
  return painel;
}

function grade(heroi: Heroi, escolhida: IdArma, aoEscolher: (id: IdArma) => void): HTMLElement {
  const g = criar('div', 'grade');
  for (const id of Object.keys(heroi.armas) as IdArma[]) {
    const dados = ARMAS[id];
    const peca = botao('', () => aoEscolher(id), `peca${id === escolhida ? ' escolhida' : ''}`);
    peca.style.backgroundColor = RARIDADES[dados.raridade].cor;
    peca.setAttribute('aria-label', dados.nome);
    const tipo = imagem(ICONE_TIPO[dados.tipo], 1.2);
    tipo.classList.add('tipo');
    const desenho = imagem(`arma_${id}`, 1.8);
    desenho.classList.add('arma');
    peca.append(desenho, tipo, criar('span', 'copias', `x${heroi.armas[id]}`));
    const espaco = heroi.espacos.findIndex((e) => e.arma === id);
    if (espaco >= 0) peca.append(criar('span', 'equipada', String(espaco + 1)));
    g.append(peca);
  }
  return g;
}

function detalhe(heroi: Heroi, id: IdArma, aoMudar: () => void): HTMLElement {
  const dados = ARMAS[id];
  const copias = heroi.armas[id]!;
  const painel = criar('div', 'papel');
  painel.append(
    criar('h3', '', dados.nome),
    criar('p', '', `${RARIDADES[dados.raridade].nome} · ${NOME_TIPO[dados.tipo]} · ${copias} ${copias === 1 ? 'cópia' : 'cópias'}`),
  );
  const tabela = criar('dl');
  const linha = (nome: string, valor: string) => tabela.append(criar('dt', '', nome), criar('dd', '', valor));
  const ataque = ataqueDaArma(copias, dados.danoPorCopia);
  linha('Ataque da arma', formatar(ataque));
  linha('Com mais uma cópia', formatar(ataque + dados.danoPorCopia));
  linha('Golpe (arma + absorvido)', formatar(golpeDaArma(heroi, id)));
  linha('Tempo entre golpes', `${formatar(dados.recarga)} s`);
  painel.append(tabela);

  const acoes = criar('div', 'acoes');
  heroi.espacos.forEach((espaco, i) => {
    const aqui = espaco.arma === id;
    const texto = aqui ? `No espaço ${i + 1}` : `Pôr no espaço ${i + 1}`;
    const b = botao(texto, () => {
      if (equipar(heroi, id, i)) aoMudar();
    });
    b.disabled = aqui;
    acoes.append(b);
  });
  painel.append(acoes);
  return painel;
}
