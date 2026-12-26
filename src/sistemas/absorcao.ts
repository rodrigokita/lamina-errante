import { CHANCE_PREMIO, DEFESA_POR_DANO, REGENERACAO_POR_VIDA } from '../dados/balanceamento';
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

/** `sorte` vai de 0 a 1 (sem incluir o 1). */
export function sortearPremio(regiao: DadosRegiao, fator: number, sorte: number, da: TipoDano = regiao.tipoDanoAbsorvido): Premio {
  const limiteDano = CHANCE_PREMIO.dano;
  const limiteVida = limiteDano + CHANCE_PREMIO.vida;
  const limiteRegeneracao = limiteVida + CHANCE_PREMIO.regeneracao;

  if (sorte < limiteDano) {
    return { atributo: 'dano', tipo: da, valor: regiao.danoAbsorvido * fator };
  }
  if (sorte < limiteVida) {
    return { atributo: 'vida', valor: regiao.vidaAbsorvida * fator };
  }
  if (sorte < limiteRegeneracao) {
    return { atributo: 'regeneracao', valor: regiao.vidaAbsorvida * REGENERACAO_POR_VIDA * fator };
  }
  return {
    atributo: 'defesa',
    tipo: regiao.inimigosUsam,
    valor: regiao.danoAbsorvido * DEFESA_POR_DANO * fator,
  };
}
