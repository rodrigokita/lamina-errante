import { deCodigo, paraCodigo, type Salvamento } from '../sistemas/salvar';
import { mudarPreferencia, preferencias, type Preferencias } from '../preferencias';
import { atualizarSom } from '../som/som';
import { abrirModal, avisar, botao, criar } from './dom';

interface Acoes {
  progresso: () => Salvamento;
  trocar: (salvo: Salvamento) => Promise<void>;
  recomecar: () => Promise<void>;
  destravar: () => void;
}

export function abrirConfiguracoes(acoes: Acoes): void {
  const { caixa, fechar } = abrirModal('Configurações');
  const irPara = (abrir: () => void) => () => {
    fechar();
    abrir();
  };
  const opcoes = criar('div', 'opcoes');
  opcoes.append(chave('Música', 'musica'), chave('Efeitos', 'efeitos'), chave('Tremor', 'tremor'));
  caixa.append(
    opcoes,
    criar('p', '', 'O jogo salva sozinho neste navegador. Limpar os dados do navegador apaga o progresso, então guarde um código de vez em quando.'),
    botao('Exportar progresso', irPara(() => exportar(acoes))),
    botao('Importar progresso', irPara(() => importar(acoes))),
    botao('Destravar personagem', () => {
      fechar();
      acoes.destravar();
    }),
    botao('Recomeçar do zero', irPara(() => recomecar(acoes)), 'perigo'),
    botao('Voltar ao jogo', fechar, 'fraco'),
  );
}

function chave(nome: string, qual: keyof Preferencias): HTMLButtonElement {
  const b = botao('', () => {
    mudarPreferencia(qual, !preferencias[qual]);
    atualizarSom();
    mostrar();
  });
  const mostrar = () => {
    const ligada = preferencias[qual];
    b.textContent = `${nome}: ${ligada ? 'sim' : 'não'}`;
    b.setAttribute('aria-pressed', String(ligada));
  };
  mostrar();
  return b;
}

function exportar(acoes: Acoes): void {
  const { caixa, fechar } = abrirModal('Exportar progresso');
  const campo = criar('textarea');
  campo.readOnly = true;
  campo.value = paraCodigo(acoes.progresso());
  caixa.append(
    criar('p', '', 'Copie este código e guarde nas Notas do celular.'),
    campo,
    botao('Copiar código', async () => {
      try {
        await navigator.clipboard.writeText(campo.value);
        avisar('Código copiado!');
      } catch {
        campo.focus();
        campo.select();
        avisar('Segure o dedo no texto e toque em Copiar.');
      }
    }),
    botao('Voltar ao jogo', fechar, 'fraco'),
  );
}

function importar(acoes: Acoes): void {
  const { caixa, fechar } = abrirModal('Importar progresso');
  const campo = criar('textarea');
  campo.placeholder = 'Cole o código aqui';
  const erro = criar('p', 'erro');
  caixa.append(
    criar('p', '', 'O progresso deste aparelho será trocado pelo do código.'),
    campo,
    erro,
    botao('Trocar progresso', async () => {
      const salvo = deCodigo(campo.value);
      if (!salvo) {
        erro.textContent = 'Este código não funcionou. Confira se copiou inteiro.';
        return;
      }
      await executar(() => acoes.trocar(salvo), erro);
    }, 'perigo'),
    botao('Cancelar', fechar, 'fraco'),
  );
}

function recomecar(acoes: Acoes): void {
  const { caixa, fechar } = abrirModal('Recomeçar do zero?');
  const erro = criar('p', 'erro');
  caixa.append(
    criar('p', '', 'Todo o progresso será apagado e não dá para desfazer.'),
    erro,
    botao('Apagar e recomeçar', () => executar(acoes.recomecar, erro), 'perigo'),
    botao('Cancelar', fechar),
  );
}

async function executar(acao: () => Promise<void>, erro: HTMLElement): Promise<void> {
  try {
    await acao();
  } catch {
    erro.textContent = 'O navegador não deixou gravar. Tente de novo.';
  }
}
