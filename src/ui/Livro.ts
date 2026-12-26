import { CAMINHOS, type IdCaminho } from '../dados/livro';
import type { Mundo } from '../sistemas/estado';
import { aprender, custoDoCaminho } from '../sistemas/livro';
import { formatar } from '../sistemas/numeros';
import { tocar } from '../som/som';
import { avisar, botao, criar } from './dom';
import { imagem } from './imagens';

/** Página do Livro das Técnicas, dentro da bolsa. */
export function paginasDoLivro(mundo: Mundo, mudou: () => void): HTMLElement[] {
  const topo = criar('div', 'madeira');
  const linha = criar('div', 'linha');
  const tinta = criar('span');
  tinta.append(imagem('icone_tinta', 1.5), `Tinta ${formatar(mundo.tinta)}`);
  linha.append(tinta);
  topo.append(linha);

  if (mundo.livro !== 'restaurado') {
    const vazio = criar('div', 'papel');
    vazio.append(
      criar('h3', '', 'Livro das Técnicas'),
      criar(
        'p',
        '',
        mundo.tintaRara
          ? 'Você tem a Tinta Rara! Leve ao Corujão, na sala 1-3.'
          : mundo.livro === 'apagado'
            ? 'As páginas estão em branco. Um guarda da Região 4 carrega a Tinta Rara que acorda o livro. A tinta comum você já vai juntando.'
            : 'Dizem que um bibliotecário de olhos enormes guarda este livro na sala 1-3.',
      ),
    );
    return [topo, vazio];
  }
  return [topo, ...(Object.keys(CAMINHOS) as IdCaminho[]).map((id) => caminho(mundo, id, mudou))];
}

function caminho(mundo: Mundo, id: IdCaminho, mudou: () => void): HTMLElement {
  const { nome, tecnicas } = CAMINHOS[id];
  const nivel = mundo.heroi.tecnicas[id];
  const pagina = criar('div', 'papel');
  pagina.append(criar('h3', '', `Caminho: ${nome}`));
  const lista = criar('ol', 'tecnicas');
  tecnicas.forEach((t, i) => {
    const item = criar('li', i < nivel ? 'aprendida' : i === nivel ? 'proxima' : '');
    item.append(criar('strong', '', t.nome), criar('span', '', t.efeito));
    lista.append(item);
  });
  pagina.append(lista);
  const custo = custoDoCaminho(mundo.heroi, id);
  const b = botao(
    custo === null ? 'Caminho completo' : `Aprender ${tecnicas[nivel].nome}: ${custo} de tinta`,
    () => {
      if (!aprender(mundo, id)) return;
      tocar('evoluir');
      avisar(`Técnica aprendida: ${tecnicas[nivel].nome}!`, 3);
      mudou();
    },
    'evoluir',
  );
  b.disabled = custo === null || mundo.tinta < custo;
  pagina.append(b);
  return pagina;
}
