/** Grava o progresso no aparelho (IndexedDB), sempre com o anterior de reserva. */
import { conferir, type Salvamento } from './sistemas/salvar';

const BANCO = 'lamina-errante';
const GAVETA = 'progresso';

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
    const atual = gaveta.get('atual');
    atual.onsuccess = () => {
      // Só vira reserva o que está inteiro.
      if (conferir(atual.result)) gaveta.put(atual.result, 'anterior');
      else if (atual.result) gaveta.put(atual.result, 'estragado');
      gaveta.put(salvo, 'atual');
    };
    troca.oncomplete = () => certo();
    troca.onerror = troca.onabort = () => errado(troca.error);
  });
}

export async function ler(): Promise<Salvamento | null> {
  const banco = await abrir();
  const pegar = (chave: string) =>
    new Promise<unknown>((certo, errado) => {
      const pedido = banco.transaction(GAVETA).objectStore(GAVETA).get(chave);
      pedido.onsuccess = () => certo(pedido.result);
      pedido.onerror = () => errado(pedido.error);
    });
  return conferir(await pegar('atual')) ?? conferir(await pegar('anterior'));
}

export async function apagar(): Promise<void> {
  const banco = await abrir();
  await new Promise<void>((certo, errado) => {
    const troca = banco.transaction(GAVETA, 'readwrite');
    troca.objectStore(GAVETA).clear();
    troca.oncomplete = () => certo();
    troca.onerror = () => errado(troca.error);
  });
}
