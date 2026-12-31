/** Grava o progresso no aparelho (IndexedDB), sempre com o anterior de reserva. */
import { conferir, type Salvamento } from './sistemas/salvar';

const BANCO = 'lamina-errante';
const GAVETA = 'progresso';

/** Partida de mentira do modo de teste. Enquanto ela existir, a de verdade fica parada em 'atual'. */
const TESTE = 'teste';
const ANTES_DA_8 = 'antesDaVersao8';
let emTeste = false;

export interface Leitura {
  salvo: Salvamento | null;
  teste: boolean;
}

let conexao: Promise<IDBDatabase> | null = null;

function abrir(): Promise<IDBDatabase> {
  conexao ??= new Promise<IDBDatabase>((certo, errado) => {
    const pedido = indexedDB.open(BANCO, 1);
    pedido.onupgradeneeded = () => pedido.result.createObjectStore(GAVETA);
    pedido.onsuccess = () => {
      // O iPhone pode fechar o banco com o jogo em segundo plano: abre de novo depois.
      pedido.result.onclose = () => (conexao = null);
      certo(pedido.result);
    };
    pedido.onerror = () => errado(pedido.error);
  }).catch((erro) => {
    conexao = null;
    throw erro;
  });
  return conexao;
}

export async function gravar(salvo: Salvamento): Promise<void> {
  try {
    await tentarGravar(salvo);
  } catch {
    conexao = null;
    await tentarGravar(salvo);
  }
}

async function tentarGravar(salvo: Salvamento): Promise<void> {
  const banco = await abrir();
  await new Promise<void>((certo, errado) => {
    const troca = banco.transaction(GAVETA, 'readwrite');
    const gaveta = troca.objectStore(GAVETA);
    troca.oncomplete = () => certo();
    troca.onerror = troca.onabort = () => errado(troca.error);
    if (emTeste) {
      gaveta.put(salvo, TESTE);
      return;
    }
    const atual = gaveta.get('atual');
    atual.onsuccess = () => {
      // Só vira reserva o que está inteiro.
      if (conferir(atual.result)) gaveta.put(atual.result, 'anterior');
      else if (atual.result) gaveta.put(atual.result, 'estragado');
      gaveta.put(salvo, 'atual');
    };
  });
}

export async function ler(): Promise<Leitura> {
  const banco = await abrir();
  const pegar = (chave: string) =>
    new Promise<unknown>((certo, errado) => {
      const pedido = banco.transaction(GAVETA).objectStore(GAVETA).get(chave);
      pedido.onsuccess = () => certo(pedido.result);
      pedido.onerror = () => errado(pedido.error);
    });
  await guardarAntigo(await pegar('atual'), await pegar(ANTES_DA_8));
  const teste = conferir(await pegar(TESTE));
  emTeste = teste !== null;
  return { salvo: teste ?? conferir(await pegar('atual')) ?? conferir(await pegar('anterior')), teste: emTeste };
}

/** Os números mudaram na versão 8. O progresso de antes fica guardado inteiro, uma vez só, caso a conversão dê errado. */
async function guardarAntigo(atual: unknown, guardado: unknown): Promise<void> {
  const versao = (atual as Salvamento | undefined)?.versao;
  if (guardado || !versao || versao >= 8) return;
  await mexer((gaveta) => gaveta.put(atual, ANTES_DA_8)).catch(() => {});
}

async function mexer(fazer: (gaveta: IDBObjectStore) => void): Promise<void> {
  const banco = await abrir();
  await new Promise<void>((certo, errado) => {
    const troca = banco.transaction(GAVETA, 'readwrite');
    fazer(troca.objectStore(GAVETA));
    troca.oncomplete = () => certo();
    troca.onerror = troca.onabort = () => errado(troca.error);
  });
}

/** Recomeça do zero a partida que está aberta: no teste, só a de mentira. */
export const apagar = (): Promise<void> => (emTeste ? terminarTeste() : mexer((gaveta) => gaveta.clear()));

export const comecarTeste = (salvo: Salvamento): Promise<void> => mexer((gaveta) => gaveta.put(salvo, TESTE));

export const terminarTeste = (): Promise<void> => mexer((gaveta) => gaveta.delete(TESTE));
