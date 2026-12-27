/** Desenha cada sala só quando ela vai ser usada: abrir o jogo não espera o mundo inteiro. */
import type Phaser from 'phaser';
import { CACADA } from '../dados/arenas';
import { INIMIGOS, porteDe, type IdInimigo } from '../dados/inimigos';
import { SALAS, type IdSala } from '../dados/regioes';
import { RASTROS } from '../dados/missoes';
import { camadasDoCenario } from './cenario';
import { movimentosDe, nomeDoRaro } from './personagens';

/** Desenhos que ainda faltam para entrar na sala, em pedaços pequenos. `deFora` são os que não moram nela, como os da Torre. */
export function faltaDesenhar(cena: Phaser.Scene, id: IdSala, deFora: IdInimigo[] = id === 'cacada' ? CACADA.demonios : []): (() => void)[] {
  const sala = SALAS[id];
  const quem = new Set<string>([
    ...[...sala.inimigos.map((i) => i.especie), ...deFora].filter((e) => INIMIGOS[e].comportamento !== 'planta'),
    // Quem mora na sala pode nascer raro; quem vem de fora, não.
    ...sala.inimigos.filter((i) => porteDe(i.especie) === 'comum').map((i) => nomeDoRaro(i.especie)),
    ...(sala.pessoas ?? []).map((p) => p.id),
    ...Object.values(RASTROS).filter((r) => r.salas.includes(id)).flatMap((r) => r.etapas.map((e) => e.especie)),
  ]);
  return [
    ...camadasDoCenario(id, sala, Object.keys(SALAS).indexOf(id) + 1)
      .filter(([nome]) => !cena.textures.exists(nome))
      .map(([nome, desenhar]) => () => desenhar().registrar(cena, nome)),
    ...[...quem].flatMap((nome) => movimentosDe(cena, nome)),
  ];
}

export function desenharSala(cena: Phaser.Scene, id: IdSala, deFora?: IdInimigo[]): void {
  for (const desenhar of faltaDesenhar(cena, id, deFora)) desenhar();
}
