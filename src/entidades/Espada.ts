import Phaser from 'phaser';
import { medidasDaArma, QUADROS_DO_EFEITO, VISUAL } from '../arte/espadas';
import type { IdArma } from '../dados/armas';

/** Quadros do efeito por segundo. */
const RITMO = 18;

/** Uma espada de Ren com o que brilha nela: halo por trás, raios e reflexos por cima. */
export class Espada {
  readonly imagem: Phaser.GameObjects.Image;
  private readonly aura: Phaser.GameObjects.Image;
  private readonly efeito: Phaser.GameObjects.Image;
  private id: IdArma;
  private relogio = Math.random() * 3;
  private proxima = 0;

  constructor(
    private readonly cena: Phaser.Scene,
    id: IdArma,
    /** Segundos entre uma fagulha solta e outra. */
    private readonly espera: number,
  ) {
    this.id = id;
    this.aura = cena.add.image(0, 0, `espada_${id}`).setVisible(false);
    this.imagem = cena.add.image(0, 0, `espada_${id}`);
    this.efeito = cena.add.image(0, 0, `espada_${id}`).setVisible(false);
  }

  trocar(id: IdArma): void {
    if (id === this.id) return;
    this.id = id;
    this.imagem.setTexture(`espada_${id}`);
  }

  /** Chamar depois de pôr a imagem no lugar. */
  acompanhar(dt: number, guardada = false): void {
    this.relogio += dt;
    const { efeito } = VISUAL[this.id];
    const visivel = this.imagem.visible;
    // Dentro da bainha a lâmina não brilha.
    this.efeito.setVisible(visivel && efeito !== undefined && !guardada);
    this.aura.setVisible(visivel && efeito?.aura !== undefined);
    if (!visivel || !efeito) return;
    // O reflexo passa e descansa; os raios não param.
    const quadro = Math.floor(this.relogio * RITMO);
    const ciclo = efeito.jeito === 'raios' ? QUADROS_DO_EFEITO : QUADROS_DO_EFEITO * 2;
    if (!guardada && quadro % ciclo < QUADROS_DO_EFEITO) this.copiar(this.efeito, `efeito_${this.id}_${quadro % ciclo}`, 0.01);
    else this.efeito.setVisible(false);
    if (!efeito.aura) return;
    const pulso = Math.sin(this.relogio * 3.2);
    this.copiar(this.aura, `aura_${this.id}`, -0.01);
    this.aura.setAlpha((efeito.jeito === 'raios' ? 0.55 : 0.36) + pulso * 0.16);
    this.proxima -= dt;
    if (dt > 0 && this.proxima <= 0) {
      this.proxima = this.espera * (0.7 + Math.random() * 0.6);
      this.soltar();
    }
  }

  private copiar(copia: Phaser.GameObjects.Image, textura: string, frente: number): void {
    const { x, y, originX, originY, flipX, rotation, scaleX, scaleY, depth } = this.imagem;
    copia.setTexture(textura).setPosition(x, y).setOrigin(originX, originY).setFlipX(flipX).setScale(scaleX, scaleY).setRotation(rotation).setDepth(depth + frente);
  }

  /** Gota, brasa, pétala ou faísca que se desprende da lâmina. */
  private soltar(): void {
    const { largura, lamina } = medidasDaArma(this.id);
    const em = lamina[0] + Math.random() * (lamina[1] - lamina[0]);
    const { x, y, originX, flipX, rotation, depth } = this.imagem;
    const longe = (flipX ? largura - em : em) - originX * largura;
    const px = x + Math.cos(rotation) * longe;
    const py = y + Math.sin(rotation) * longe;
    const cai = VISUAL[this.id].marca.particula !== 'chama';
    const solta = this.cena.add.image(px, py, `solta_${this.id}`).setDepth(depth + 0.02);
    this.cena.tweens.add({
      targets: solta,
      x: px + (Math.random() - 0.5) * 12,
      y: py + (cai ? 14 : -14),
      alpha: 0,
      duration: 620,
      onComplete: () => solta.destroy(),
    });
  }

  /** Só a lâmina, para a cena em silhueta. */
  apagar(): void {
    this.aura.setVisible(false);
    this.efeito.setVisible(false);
  }

  destruir(): void {
    this.imagem.destroy();
    this.aura.destroy();
    this.efeito.destroy();
  }
}
