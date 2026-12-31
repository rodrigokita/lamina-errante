import { deCodigo, paraCodigo, type Salvamento } from '../sistemas/salvar';
import { mudarPreferencia, preferencias, type Preferencias } from '../preferencias';
import { atualizarSom } from '../som/som';
import { abrirModal, avisar, botao, criar } from './dom';

interface Acoes {
  progresso: () => Salvamento;
  trocar: (salvo: Salvamento) => Promise<void>;
  recomecar: () => Promise<void>;
  destravar: () => void;
  moverControle: () => void;
  /** Nulo dentro do teste: lá não se mexe no progresso. */
  testar: (() => void) | null;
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
    criar('p', '', acoes.testar
      ? 'O jogo salva sozinho. Guarde um código de vez em quando: limpar o navegador apaga tudo.'
      : 'Você está no modo de teste. Seu progresso de verdade está guardado.'),
  );
  caixa.append(botao('Mudar o controle de lugar', irPara(acoes.moverControle)));
  const destravar = botao('Destravar personagem', irPara(acoes.destravar));
  if (!acoes.testar) {
    caixa.append(destravar);
    return;
  }
  caixa.append(
    lado(botao('Exportar progresso', irPara(() => exportar(acoes))), botao('Importar progresso', irPara(() => importar(acoes)))),
    lado(botao('Modo de teste', irPara(acoes.testar)), destravar),
    botao('Recomeçar do zero', irPara(() => recomecar(acoes)), 'perigo'),
  );
}

function lado(...botoes: HTMLElement[]): HTMLElement {
  const fila = criar('div', 'opcoes');
  fila.append(...botoes);
  return fila;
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
  const { caixa } = abrirModal('Exportar progresso');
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
  );
}

function importar(acoes: Acoes): void {
  const { caixa } = abrirModal('Importar progresso');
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
  );
}

function recomecar(acoes: Acoes): void {
  const { caixa } = abrirModal('Recomeçar do zero?');
  const erro = criar('p', 'erro');
  caixa.append(
    criar('p', '', 'Todo o progresso será apagado e não dá para desfazer.'),
    erro,
    botao('Apagar e recomeçar', () => executar(acoes.recomecar, erro), 'perigo'),
  );
}

export async function executar(acao: () => Promise<void>, erro: HTMLElement): Promise<void> {
  try {
    await acao();
  } catch {
    erro.textContent = 'O navegador não deixou gravar. Tente de novo.';
  }
}
