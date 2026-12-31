/** No modo automático ninguém toca na tela: sem este pedido, o celular apagaria a luz e o jogo pararia. */
let trava: WakeLockSentinel | null = null;
let querAcesa = false;

export function manterAcesa(acesa: boolean): void {
  querAcesa = acesa;
  void acertar();
}

async function acertar(): Promise<void> {
  try {
    if (querAcesa && document.visibilityState === 'visible' && (!trava || trava.released)) {
      trava = await navigator.wakeLock?.request('screen') ?? null;
    }
    // Pode ter sido desligado enquanto o pedido não voltava.
    if (!querAcesa) {
      await trava?.release();
      trava = null;
    }
  } catch {
    // Pouca bateria ou navegador antigo: a tela apaga no tempo normal.
  }
}

// O navegador solta a trava quando o jogo sai da frente.
document.addEventListener('visibilitychange', () => void acertar());
