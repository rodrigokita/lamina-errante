import { mudarPreferencia, preferencias } from '../preferencias';
import { caberNaTela, LUGAR_PADRAO, RAIO_CONTROLE, type LugarDoControle } from './controle';
import { abrirModal, botao, criar } from './dom';

/** Arrastar o círculo do controle até onde o dedo alcança bem. */
export function ajustarControle(mudou: () => void): void {
  const { caixa, fechar } = abrirModal('Lugar do controle', true);
  const fundo = caixa.parentElement!;
  fundo.classList.add('ajuste');
  const circulo = criar('div', 'circulo');
  circulo.style.setProperty('--raio', `${RAIO_CONTROLE}px`);
  const barraDoCelular = parseFloat(getComputedStyle(document.getElementById('areaSegura')!).paddingBottom) || 0;
  const por = (lugar: LugarDoControle) => {
    const { width, height } = fundo.getBoundingClientRect();
    const certo = caberNaTela(lugar, width, height - barraDoCelular);
    circulo.style.left = `${certo.x * 100}%`;
    circulo.style.setProperty('--altura', `${certo.base}px`);
    mudarPreferencia('controle', certo);
    mudou();
  };
  let pega: { x: number; base: number } | null = null;
  const doDedo = (e: PointerEvent) => {
    const { left, width } = fundo.getBoundingClientRect();
    return { x: (e.clientX - left) / width, base: -e.clientY };
  };
  circulo.addEventListener('pointerdown', (e) => {
    circulo.setPointerCapture(e.pointerId);
    const dedo = doDedo(e);
    pega = { x: preferencias.controle.x - dedo.x, base: preferencias.controle.base - dedo.base };
  });
  circulo.addEventListener('pointermove', (e) => {
    if (!pega) return;
    const dedo = doDedo(e);
    por({ x: dedo.x + pega.x, base: dedo.base + pega.base });
  });
  for (const fim of ['pointerup', 'pointercancel']) circulo.addEventListener(fim, () => (pega = null));

  const botoes = criar('div', 'opcoes');
  botoes.append(botao('Voltar ao padrão', () => por(LUGAR_PADRAO)), botao('Pronto', fechar));
  caixa.append(criar('p', '', 'Arraste o círculo até onde ficar bom para o seu dedo.'), botoes);
  fundo.append(circulo);
  por(preferencias.controle);
}
