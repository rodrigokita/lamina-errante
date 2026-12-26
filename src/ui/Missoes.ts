/** Janelas das caçadas de Kiba e da forja de Dona Tomo. */
import { ARMAS } from '../dados/armas';
import { INIMIGOS } from '../dados/inimigos';
import { ARMA_DA_FORJA, MATERIAIS, RASTROS, type IdRastro } from '../dados/missoes';
import { REGIOES, type IdSala } from '../dados/regioes';
import type { Premio } from '../dados/tipos';
import type { Mundo } from '../sistemas/estado';
import { ondeEstaMaterial, temMaterial } from '../sistemas/missoes';
import { formatar } from '../sistemas/numeros';
import { linha } from './Arenas';
import { abrirModal, botao, criar } from './dom';
import { iconeDoPremio } from './icones';
import { vitrine } from './Vitrine';
import { imagem } from './imagens';

const NOME_DO_TIPO = { corte: 'corte', perfuracao: 'perfuração', impacto: 'impacto' } as const;

function nomeDoPremio(premio: Premio): string {
  if (premio.atributo === 'regeneracao') return 'regeneração';
  return 'tipo' in premio ? `${premio.atributo} de ${NOME_DO_TIPO[premio.tipo]}` : premio.atributo;
}

export function abrirRastro(mundo: Mundo, rastro: IdRastro, mostrarNoMapa: (sala: IdSala) => void): void {
  const { titulo, etapas, recompensa } = RASTROS[rastro];
  const { estado, vencidos, sala } = mundo[rastro];
  const { caixa, fechar } = abrirModal(titulo);
  const fim = criar('div', 'premios');
  fim.append(criar('strong', '', estado === 'feita' ? 'Caçada completa!' : 'Recompensa final'));
  linha(fim, rastro === 'sombras' ? 'material_presa' : 'cadeado', recompensa);
  const barra = criar('div', 'andamento');
  const cheio = criar('div');
  cheio.style.width = `${(vencidos / etapas.length) * 100}%`;
  barra.append(cheio, criar('span', '', `${vencidos} de ${etapas.length}`));

  const lista = criar('div', 'etapas');
  etapas.forEach(({ especie, premio }, i) => {
    const agora = i === vencidos;
    const item = criar('div', `etapa ${i < vencidos ? 'feita' : agora ? 'agora' : 'trancada'}`);
    const texto = criar('div', 'texto');
    const ganho = criar('span', 'ganho');
    ganho.append(imagem(iconeDoPremio(premio), 1.4), `+${formatar(premio.valor)} de ${nomeDoPremio(premio)}`);
    texto.append(criar('strong', '', `${i + 1}. ${INIMIGOS[especie].nome}`), ganho);
    item.append(texto);
    if (i < vencidos) item.append(criar('span', 'marca', '✓'));
    else if (agora && sala) {
      item.append(botao(`Ver na ${sala}`, () => {
        fechar();
        mostrarNoMapa(sala);
      }, 'pequeno'));
    } else item.append(imagem('cadeado', 1.3));
    lista.append(item);
  });
  caixa.append(fim, barra, lista);
}

export function abrirForja(mundo: Mundo, mostrarNoMapa: (sala: IdSala) => void, irParaCacada: () => void): void {
  const { entregues, estado } = mundo.forja;
  const { caixa, fechar } = abrirModal('Forja');
  const painel = criar('div', 'premios');
  painel.append(criar('strong', '', estado === 'feita' ? 'Lâmina pronta!' : `Materiais: ${entregues.length} de ${MATERIAIS.length}`));
  painel.append(criar('span', '', ARMAS[ARMA_DA_FORJA].nome), vitrine(ARMA_DA_FORJA));
  painel.append(criar('p', '', estado === 'feita' ? 'O topo da Torre está aberto para você.' : 'É a única que abre a última escada da Torre.'));

  const lista = criar('div', 'etapas');
  for (const { id, nome, regiao, como } of MATERIAIS) {
    const entregue = entregues.includes(id);
    const sala = entregue ? null : ondeEstaMaterial(mundo, id);
    const item = criar('div', `etapa ${entregue ? 'feita' : sala ? 'agora' : 'trancada'}`);
    const texto = criar('div', 'texto');
    const naMao = !entregue && temMaterial(mundo, id);
    texto.append(
      criar('strong', '', nome),
      criar('span', '', entregue ? 'Na bancada.' : naMao ? 'Você já tem: leve a Dona Tomo.' : sala ? como : `Está em: ${REGIOES[regiao].nome}`),
    );
    item.append(imagem(`material_${id}`, 1.6), texto);
    if (entregue) item.append(criar('span', 'marca', '✓'));
    else if (sala && !naMao) {
      item.append(botao('Onde', () => {
        fechar();
        mostrarNoMapa(sala);
      }, 'pequeno'));
    } else if (!sala) item.append(imagem('cadeado', 1.3));
    lista.append(item);
  }
  caixa.append(painel, lista);
  if (mundo.pertoDe === 'tomo') {
    caixa.append(botao('Caçada Sombria', () => {
      fechar();
      irParaCacada();
    }));
  }
}
