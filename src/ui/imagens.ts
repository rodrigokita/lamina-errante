import type Phaser from 'phaser';
import { criar } from './dom';

const prontas = new Map<string, string>();
let texturas: Phaser.Textures.TextureManager;

export function usarTexturas(gerente: Phaser.Textures.TextureManager): void {
  texturas = gerente;
}

/** A mesma imagem do atlas, para usar nas telas em HTML. */
export function imagem(nome: string, escala: number): HTMLImageElement {
  const fonte = texturas.get(nome).getSourceImage() as HTMLCanvasElement;
  let endereco = prontas.get(nome);
  if (!endereco) {
    endereco = fonte.toDataURL();
    prontas.set(nome, endereco);
  }
  const img = criar('img', 'pixel');
  img.src = endereco;
  img.alt = '';
  img.draggable = false;
  img.width = Math.round(fonte.width * escala);
  img.height = Math.round(fonte.height * escala);
  return img;
}
