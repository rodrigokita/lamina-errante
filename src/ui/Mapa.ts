import { INIMIGOS } from '../dados/inimigos';
import { ORDEM_SALAS, type IdRegiao, type IdSala } from '../dados/regioes';
import { limitar } from '../sistemas/espaco';
import { regiaoAtual, type Mundo } from '../sistemas/estado';
import { bandeiras, passagemAberta } from '../sistemas/mapa';
import { abrirModal, botao, criar, formatarTempo, telas } from './dom';

const VAO = 90;
const LARGURA_MINI = 116;
const ALTURA_MINI = 58;
const ESCALA_MINI = 0.1;
const COR_DA_REGIAO: Record<IdRegiao, string> = { 1: '#8f7cc0', 2: '#ab8f45' };

/** Minimapa no canto e mapa grande ao tocar. As salas ficam lado a lado, como no mundo. */
export class Mapa {
  private readonly tela = criar('canvas');
  private readonly nome = criar('span');
  private proximo = 0;

  constructor(private readonly mundo: () => Mundo) {
    const b = botao('', () => this.ampliar(), 'minimapa');
    b.setAttribute('aria-label', 'Abrir mapa');
    preparar(this.tela, LARGURA_MINI, ALTURA_MINI);
    b.append(this.tela, this.nome);
    telas().append(b);
  }

  /** Redesenhar 6 vezes por segundo já basta para os pontos andarem. */
  atualizar(tempo: number): void {
    if (tempo < this.proximo) return;
    this.proximo = tempo + 160;
    const mundo = this.mundo();
    if (this.nome.textContent !== mundo.sala) this.nome.textContent = mundo.sala;
    const { heroi } = mundo;
    const centro = (inicioDaSala(mundo, mundo.sala) + heroi.x) * ESCALA_MINI;
    const margem = 6;
    // Nas pontas do mapa, para de rolar em vez de mostrar vazio.
    const inicio = limitar(centro - LARGURA_MINI / 2, -margem, tamanhoTotal(mundo) * ESCALA_MINI + margem - LARGURA_MINI);
    desenhar(this.tela, mundo, ESCALA_MINI, -inicio, ALTURA_MINI);
  }

  private ampliar(): void {
    const mundo = this.mundo();
    const { caixa } = abrirModal(regiaoAtual(mundo).nome);
    const area = criar('div', 'mapaGrande');
    const tela = criar('canvas');
    const total = tamanhoTotal(mundo);
    const escala = 0.26;
    const margem = 10;
    const largura = total * escala + margem * 2;
    preparar(tela, largura, 130);
    desenhar(tela, mundo, escala, margem, 130, true);
    area.append(tela);
    caixa.append(
      area,
      criar('p', 'legenda', 'Azul é você. Vermelho é inimigo, dourado dá arma e o ponto grande é chefe. Os números mostram quanto falta para um grupo voltar.'),
    );
    const { heroi } = mundo;
    area.scrollLeft = (inicioDaSala(mundo, mundo.sala) + heroi.x) * escala - area.clientWidth / 2;
  }
}

function inicioDaSala(mundo: Mundo, sala: IdSala): number {
  let x = 0;
  for (const id of ORDEM_SALAS) {
    if (id === sala) return x;
    x += mundo.salas[id].largura + VAO;
  }
  return x;
}

function tamanhoTotal(mundo: Mundo): number {
  const ultima = ORDEM_SALAS[ORDEM_SALAS.length - 1];
  return inicioDaSala(mundo, ultima) + mundo.salas[ultima].largura;
}

function preparar(tela: HTMLCanvasElement, largura: number, altura: number): void {
  const d = Math.max(1, window.devicePixelRatio || 1);
  tela.width = Math.round(largura * d);
  tela.height = Math.round(altura * d);
  tela.style.width = `${largura}px`;
  tela.style.height = `${altura}px`;
  tela.getContext('2d')!.setTransform(d, 0, 0, d, 0, 0);
}

function desenhar(
  tela: HTMLCanvasElement,
  mundo: Mundo,
  escala: number,
  deslocamento: number,
  altura: number,
  completo = false,
): void {
  const c = tela.getContext('2d')!;
  c.clearRect(0, 0, tela.width, tela.height);
  c.textAlign = 'center';
  c.textBaseline = 'middle';

  for (const id of ORDEM_SALAS) {
    const sala = mundo.salas[id];
    const x0 = deslocamento + inicioDaSala(mundo, id) * escala;
    const w = sala.largura * escala;
    const h = (sala.chaoBase - sala.chaoTopo) * 1.4 * escala;
    const y0 = (altura - h) / 2;
    const atual = id === mundo.sala;
    const visitada = mundo.salasVisitadas.includes(id);
    const naTela = (p: { x: number; y: number }) => ({
      x: x0 + p.x * escala,
      y: y0 + ((p.y - sala.chaoTopo) / (sala.chaoBase - sala.chaoTopo)) * h,
    });

    for (const passagem of sala.passagens) {
      const p = naTela(passagem);
      const aberta = passagemAberta(mundo, passagem);
      if (passagem.x > sala.largura / 2) {
        c.fillStyle = aberta ? '#ffd98a' : '#4f4a63';
        c.fillRect(x0 + w, p.y - 2, VAO * escala * (passagem.para ? 1 : 0.6), 4);
        if (!aberta && completo) {
          c.font = '13px system-ui';
          c.fillText('🔒', x0 + w + 6, p.y - 12);
        }
      }
    }

    c.fillStyle = visitada ? COR_DA_REGIAO[sala.regiao] : '#453d5c';
    c.fillRect(x0, y0, w, h);
    c.strokeStyle = atual ? '#ffe14d' : '#261a30';
    c.lineWidth = atual ? 2 : 1;
    c.strokeRect(x0, y0, w, h);
    if (completo) {
      c.font = '600 13px system-ui';
      c.fillStyle = '#f3ead7';
      c.fillText(visitada ? id : `${id} ?`, x0 + w / 2, y0 - 12);
    }
    if (!visitada) continue;

    if (sala.santuario) {
      const p = naTela(sala.santuario);
      c.fillStyle = '#e0bd6d';
      c.fillRect(p.x - 3, p.y - 3, 6, 6);
    }
    for (const inimigo of mundo.inimigos[id]) {
      if (inimigo.estado === 'morto' || INIMIGOS[inimigo.especie].comportamento === 'planta') continue;
      const p = naTela(inimigo);
      const chefe = INIMIGOS[inimigo.especie].comportamento === 'chefe';
      c.fillStyle = inimigo.arma && !chefe ? '#ffcf5c' : '#ff5a52';
      c.beginPath();
      c.arc(p.x, p.y, chefe ? 5 : INIMIGOS[inimigo.especie].altura >= 50 ? 3 : 2, 0, Math.PI * 2);
      c.fill();
    }
    if (completo) {
      c.font = '600 11px system-ui';
      c.fillStyle = '#ffffff';
      for (const b of bandeiras(mundo, id)) {
        const p = naTela(b);
        c.fillText(formatarTempo(b.falta), p.x, p.y);
      }
    }
    if (atual) {
      const p = naTela(mundo.heroi);
      c.fillStyle = '#4db2ff';
      c.strokeStyle = '#ffffff';
      c.lineWidth = 1;
      c.beginPath();
      c.arc(p.x, p.y, completo ? 5 : 3, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
  }
}
