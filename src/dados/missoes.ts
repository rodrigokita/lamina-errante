/** As caçadas de Kiba e os cinco materiais da forja de Dona Tomo. */
import type { IdInimigo } from './inimigos';
import type { IdRegiao, IdSala } from './regioes';
import type { Premio } from './tipos';

export type IdRastro = 'lobos' | 'sombras';

export interface Etapa {
  especie: IdInimigo;
  /** Força que fica para sempre, além da que o lobo já dá ao cair. */
  premio: Premio;
}

export interface DadosRastro {
  titulo: string;
  regiao: IdRegiao;
  /** Onde Kiba espera. */
  kiba: IdSala;
  salas: IdSala[];
  etapas: Etapa[];
  recompensa: string;
}

export const RASTROS: Record<IdRastro, DadosRastro> = {
  lobos: {
    titulo: 'Rastro do Trovão',
    regiao: 3,
    kiba: '3-1',
    salas: ['3-1', '3-2', '3-3'],
    etapas: [
      { especie: 'lobo', premio: { atributo: 'vida', valor: 1400 } },
      { especie: 'lobo', premio: { atributo: 'dano', tipo: 'impacto', valor: 140 } },
      { especie: 'lobo', premio: { atributo: 'defesa', tipo: 'perfuracao', valor: 40 } },
      { especie: 'lobo', premio: { atributo: 'dano', tipo: 'corte', valor: 200 } },
    ],
    recompensa: 'Espaço Arma 3',
  },
  sombras: {
    titulo: 'Rastro da Sombra',
    regiao: 4,
    kiba: '4-1',
    salas: ['4-1', '4-2', '4-3'],
    etapas: [
      { especie: 'loboSombra', premio: { atributo: 'vida', valor: 10_000 } },
      { especie: 'loboSombra', premio: { atributo: 'dano', tipo: 'corte', valor: 1100 } },
      { especie: 'loboSombra', premio: { atributo: 'defesa', tipo: 'impacto', valor: 320 } },
      { especie: 'loboAlfa', premio: { atributo: 'dano', tipo: 'perfuracao', valor: 2200 } },
    ],
    recompensa: 'Presa da Sombra',
  },
};

export const IDS_DOS_RASTROS = Object.keys(RASTROS) as IdRastro[];

export type IdMaterial = 'casca' | 'dente' | 'presa' | 'carvao' | 'oleo';

/** Um por região, da 2 à 6. O nome da imagem é `material_` mais o id. */
export const MATERIAIS: { id: IdMaterial; nome: string; regiao: IdRegiao; como: string }[] = [
  { id: 'casca', nome: 'Casca de Rio', regiao: 2, como: 'Vença o Lanceiro do Brejo.' },
  { id: 'dente', nome: 'Dente de Trovão', regiao: 3, como: 'Termine a caçada de Kiba no Passo.' },
  { id: 'presa', nome: 'Presa da Sombra', regiao: 4, como: 'Termine a caçada de Kiba no Bambuzal.' },
  { id: 'carvao', nome: 'Carvão Sem Fim', regiao: 5, como: 'Vença o Ogro das Caldeiras.' },
  { id: 'oleo', nome: 'Óleo de Vagalume', regiao: 6, como: 'Acenda os lampiões de Umi.' },
];

/** Onde ficam a bancada de Dona Tomo e as armas dos chefes, ao lado do Corujão. */
export const LUGAR_DA_FORJA = { sala: '1-2', x: 150, y: 214 } as const;
export const LUGAR_DAS_ARMAS = { sala: '1-3', x: 140, y: 208, vao: 19, altura: 48 } as const;

/** O que Dona Tomo forja com os cinco. */
export const ARMA_DA_FORJA = 'espadaRetaMitica';
