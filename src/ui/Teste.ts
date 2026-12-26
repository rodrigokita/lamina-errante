/** Janela do modo de teste: pula para qualquer parte do jogo. */
import { PONTOS_DE_TESTE, type PontoDeTeste } from '../sistemas/teste';
import { executar } from './Configuracoes';
import { abrirModal, botao, criar } from './dom';

interface Acoes {
  emTeste: boolean;
  comecar: (ponto: PontoDeTeste) => Promise<void>;
  sair: () => Promise<void>;
}

export function abrirTeste({ emTeste, comecar, sair }: Acoes): void {
  const { caixa } = abrirModal('Modo de teste');
  const erro = criar('p', 'erro');
  caixa.append(criar('p', '', 'Você joga uma partida separada, já forte. Seu progresso fica guardado e volta quando você sair.'));
  if (emTeste) caixa.append(botao('Sair do teste', () => executar(sair, erro)));
  const rolavel = criar('div', 'rolavel');
  for (const [titulo, pontos] of Object.entries(PONTOS_DE_TESTE)) {
    const grade = criar('div', 'gradeDeTeste');
    for (const [nome, ponto] of pontos) grade.append(botao(nome, () => executar(() => comecar(ponto), erro), 'pequeno'));
    rolavel.append(criar('h3', '', titulo), grade);
  }
  caixa.append(rolavel, erro);
}
