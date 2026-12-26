/** Desenha cada sala só quando ela vai ser usada: abrir o jogo não espera o mundo inteiro. */
import type Phaser from 'phaser';
import { INIMIGOS } from '../dados/inimigos';
import { ORDEM_SALAS, SALAS, SALAS_DOS_LOBOS, type IdSala } from '../dados/regioes';
import { camadasDoCenario } from './cenario';
import { movimentosDe } from './personagens';

/** Desenhos que ainda faltam para entrar na sala, em pedaços pequenos. */
export function faltaDesenhar(cena: Phaser.Scene, id: IdSala): (() => void)[] {
  const sala = SALAS[id];
  const quem = new Set<string>([
    ...sala.inimigos.map((i) => i.especie).filter((e) => INIMIGOS[e].comportamento !== 'planta'),
    ...(sala.pessoas ?? []).map((p) => p.id),
    ...(SALAS_DOS_LOBOS.includes(id) ? ['lobo'] : []),
  ]);
  return [
    ...camadasDoCenario(id, sala, ORDEM_SALAS.indexOf(id) + 1)
      .filter(([nome]) => !cena.textures.exists(nome))
      .map(([nome, desenhar]) => () => desenhar().registrar(cena, nome)),
    ...[...quem].flatMap((nome) => movimentosDe(cena, nome)),
  ];
}

export function desenharSala(cena: Phaser.Scene, id: IdSala): void {
  for (const desenhar of faltaDesenhar(cena, id)) desenhar();
}
