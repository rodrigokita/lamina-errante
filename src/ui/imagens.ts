import type Phaser from 'phaser';
import { criar, telas } from './dom';

const prontas = new Map<string, string>();
let texturas: Phaser.Textures.TextureManager;

export function usarTexturas(gerente: Phaser.Textures.TextureManager): void {
  texturas = gerente;
}

/** Chamar quando o desenho de uma textura mudar. */
export function esquecer(...nomes: string[]): void {
  for (const nome of nomes) prontas.delete(nome);
}

function endereco(nome: string): string {
  let pronto = prontas.get(nome);
  if (!pronto) {
    pronto = (texturas.get(nome).getSourceImage() as HTMLCanvasElement).toDataURL();
    prontas.set(nome, pronto);
  }
  return pronto;
}

/** Deixa madeira, papel e pincelada disponíveis para o CSS. */
export function vestirTelas(): void {
  for (const nome of ['madeira', 'papel', 'pincelada']) {
    telas().style.setProperty(`--${nome}`, `url(${endereco(`ui_${nome}`)})`);
  }
}

/** A mesma imagem do atlas, para usar nas telas em HTML. */
export function imagem(nome: string, escala: number, larguraMaxima = Infinity): HTMLImageElement {
  const fonte = texturas.get(nome).getSourceImage() as HTMLCanvasElement;
  escala = Math.min(escala, larguraMaxima / fonte.width);
  const img = criar('img', 'pixel');
  img.src = endereco(nome);
  img.alt = '';
  img.draggable = false;
  img.width = Math.round(fonte.width * escala);
  img.height = Math.round(fonte.height * escala);
  return img;
}
