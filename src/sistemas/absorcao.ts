import { CHANCE_PREMIO, DEFESA_POR_VIDA, REGENERACAO_POR_VIDA } from '../dados/balanceamento';
import type { DadosRegiao } from '../dados/regioes';
import type { Atributos, Premio, TipoDano } from '../dados/tipos';

/** Devolve atributos novos, sem alterar os antigos. */
export function absorver(atual: Atributos, premio: Premio): Atributos {
  if (!('tipo' in premio)) {
    return { ...atual, [premio.atributo]: atual[premio.atributo] + premio.valor };
  }
  const grupo = atual[premio.atributo];
  return {
    ...atual,
    [premio.atributo]: { ...grupo, [premio.tipo]: grupo[premio.tipo] + premio.valor },
  };
}

/**
 * `sorte` vai de 0 a 1 (sem incluir o 1). O dano é sempre um número inteiro: quem daria menos de 1, como as plantas,
 * às vezes dá 1 e no resto das vezes dá vida.
 */
export function sortearPremio(regiao: DadosRegiao, fator: number, sorte: number, da: TipoDano = regiao.tipoDanoAbsorvido): Premio {
  const limiteDano = CHANCE_PREMIO.dano;
  const limiteVida = limiteDano + CHANCE_PREMIO.vida;
  const limiteRegeneracao = limiteVida + CHANCE_PREMIO.regeneracao;
  const dano = regiao.danoAbsorvido * fator;

  if (sorte < limiteDano * Math.min(1, dano)) {
    return { atributo: 'dano', tipo: da, valor: Math.max(1, Math.round(dano)) };
  }
  // As plantas só dão dano ou vida: um centésimo de regeneração não vale a parada.
  if (sorte < limiteVida || fator < 1) {
    return { atributo: 'vida', valor: Math.round(regiao.vidaAbsorvida * fator) };
  }
  if (sorte < limiteRegeneracao) {
    return { atributo: 'regeneracao', valor: regiao.vidaAbsorvida * REGENERACAO_POR_VIDA * fator };
  }
  return {
    atributo: 'defesa',
    tipo: regiao.inimigosUsam,
    valor: regiao.vidaAbsorvida * DEFESA_POR_VIDA * fator,
  };
}
