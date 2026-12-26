import type Phaser from 'phaser';
import type { Tela } from '../tela';

const QUANTAS = 16;

interface Petala {
  imagem: Phaser.GameObjects.Image;
  x: number;
  y: number;
  queda: number;
  fase: number;
}

/** Pétalas ao vento. São sempre as mesmas: quem sai por um lado da tela volta pelo outro. */
export class Petalas {
  private readonly petalas: Petala[];
  private relogio = 0;

  constructor(cena: Phaser.Scene) {
    this.petalas = Array.from({ length: QUANTAS }, () => ({
      imagem: cena.add.image(0, 0, 'petala').setDepth(1000).setAlpha(0.9),
      x: Math.random() * 1000,
      y: Math.random() * 1000,
      queda: 9 + Math.random() * 12,
      fase: Math.random() * 6,
    }));
  }

  /** Pétalas no vale, sementes nos campos. */
  trocar(textura: string): void {
    for (const { imagem } of this.petalas) imagem.setTexture(textura);
  }

  atualizar({ scrollX, scrollY }: Phaser.Cameras.Scene2D.Camera, tela: Tela, dt: number): void {
    this.relogio += dt;
    const largura = tela.largura / tela.escala + 8;
    const altura = tela.altura / tela.escala + 8;
    for (const p of this.petalas) {
      p.x -= (14 + Math.sin(this.relogio * 1.3 + p.fase) * 12) * dt;
      p.y += p.queda * dt;
      p.imagem
        .setPosition(scrollX - 4 + volta(p.x - scrollX, largura), scrollY - 4 + volta(p.y - scrollY, altura))
        .setFlipX(Math.sin(this.relogio * 3 + p.fase) > 0);
    }
  }
}

function volta(valor: number, tamanho: number): number {
  return ((valor % tamanho) + tamanho) % tamanho;
}
