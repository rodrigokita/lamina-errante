import { TORRE } from '../dados/arenas';
import { INIMIGOS } from '../dados/inimigos';
import { ARENAS, ORDEM_SALAS, REGIOES, SALAS, type IdRegiao, type IdSala } from '../dados/regioes';
import { limitar } from '../sistemas/espaco';
import type { Mundo } from '../sistemas/estado';
import { bandeiras, destinos, passagemAberta } from '../sistemas/mapa';
import { objetivos } from '../sistemas/missoes';
import { abrirModal, botao, criar, formatarTempo, telas } from './dom';

const VAO = 90;
const LARGURA_MINI = 116;
const ALTURA_MINI = 58;
const ESCALA_MINI = 0.1;
const ALTURA_GRANDE = 104;
const MARGEM_GRANDE = 26;
const COR_DA_REGIAO: Record<IdRegiao, string> = { 1: '#8f7cc0', 2: '#ab8f45', 3: '#7180a4', 4: '#2f7f78', 5: '#a8503c', 6: '#2a6a5c', 7: '#8c5a48', 8: '#6a2c44' };
function nomeDaSala({ sala, arena }: Mundo): string {
  if (!arena) return sala;
  return arena.tipo === 'torre' ? `Andar ${arena.andar} de ${TORRE.andares}` : 'Caçada';
}

/** Minimapa no canto e mapa grande ao tocar. As salas ficam lado a lado, como no mundo. */
export class Mapa {
  private readonly tela = criar('canvas');
  private readonly nome = criar('span');
  private readonly objetivo = criar('div', 'objetivo');
  private proximo = 0;

  constructor(private readonly mundo: () => Mundo, private readonly viajar: (sala: IdSala) => void) {
    const b = botao('', () => this.abrir(), 'minimapa');
    b.setAttribute('aria-label', 'Abrir mapa');
    preparar(this.tela, LARGURA_MINI, ALTURA_MINI);
    b.append(this.tela, this.nome);
    telas().append(b, this.objetivo);
  }

  /** Redesenhar 6 vezes por segundo já basta para os pontos andarem. */
  atualizar(tempo: number): void {
    if (tempo < this.proximo) return;
    this.proximo = tempo + 160;
    const mundo = this.mundo();
    const nome = nomeDaSala(mundo);
    if (this.nome.textContent !== nome) this.nome.textContent = nome;
    const texto = mundo.arena ? '' : objetivos(mundo).map((o) => o.texto).join('\n');
    if (this.objetivo.textContent !== texto) this.objetivo.textContent = texto;
    const { heroi } = mundo;
    const centro = (inicioDaSala(mundo, mundo.sala) + heroi.x) * ESCALA_MINI;
    const margem = 6;
    // Nas pontas do mapa, para de rolar em vez de mostrar vazio.
    const total = tamanhoTotal(mundo) * ESCALA_MINI;
    const inicio = total < LARGURA_MINI
      ? (total - LARGURA_MINI) / 2
      : limitar(centro - LARGURA_MINI / 2, -margem, total + margem - LARGURA_MINI);
    desenhar(this.tela, mundo, ESCALA_MINI, -inicio, ALTURA_MINI);
  }

  /** Uma faixa por região já visitada, a atual primeiro. Com `sala`, começa por ela. */
  abrir(sala: IdSala = this.mundo().sala): void {
    const mundo = this.mundo();
    const { caixa, fechar } = abrirModal('Mapa');
    const rolavel = criar('div', 'rolavel');
    const atual = SALAS[sala].regiao;
    const santuarios = destinos(mundo);
    const regioes = (Object.keys(REGIOES).map(Number) as IdRegiao[])
      .filter((r) => mundo.salasVisitadas.some((s) => SALAS[s].regiao === r))
      .sort((a, b) => Number(b === atual) - Number(a === atual) || a - b);
    const centralizar: (() => void)[] = [];
    for (const regiao of regioes) {
      const salas = ORDEM_SALAS.filter((s) => SALAS[s].regiao === regiao);
      const topo = criar('div', 'regiaoDoMapa');
      topo.append(criar('strong', '', REGIOES[regiao].nome));
      const santuario = santuarios.find((s) => SALAS[s].regiao === regiao);
      if (santuario) {
        topo.append(botao('Viajar', () => {
          fechar();
          this.viajar(santuario);
        }, 'pequeno'));
      }
      const area = criar('div', 'mapaGrande');
      const tela = criar('canvas');
      const escala = 0.22;
      const inicio = inicioDaSala(mundo, salas[0]);
      const ultima = salas[salas.length - 1];
      const largura = (inicioDaSala(mundo, ultima) + mundo.salas[ultima].largura - inicio) * escala + MARGEM_GRANDE * 2;
      preparar(tela, largura, ALTURA_GRANDE);
      desenhar(tela, mundo, escala, MARGEM_GRANDE - inicio * escala, ALTURA_GRANDE, salas);
      area.append(tela);
      rolavel.append(topo, area);
      if (regiao === atual) {
        centralizar.push(() => {
          area.scrollLeft = MARGEM_GRANDE + (inicioDaSala(mundo, sala) - inicio + (sala === mundo.sala ? mundo.heroi.x : mundo.salas[sala].largura / 2)) * escala - area.clientWidth / 2;
        });
      }
    }
    if (!mundo.chefesVencidos.includes('brejeiro')) rolavel.append(criar('p', 'legenda', 'Vença o chefe da Região 2 para viajar entre os santuários.'));
    rolavel.append(
      criar('p', 'legenda', 'Azul é você. Vermelho é inimigo, dourado dá arma ou armadura e o ponto grande é chefe. Os números mostram quanto falta para um grupo voltar.'),
    );
    caixa.append(rolavel);
    for (const fazer of centralizar) fazer();
  }
}

function inicioDaSala(mundo: Mundo, sala: IdSala): number {
  if (ARENAS.includes(sala)) return 0;
  let x = 0;
  for (const id of ORDEM_SALAS) {
    if (id === sala) return x;
    x += mundo.salas[id].largura + VAO;
  }
  return x;
}

function tamanhoTotal(mundo: Mundo): number {
  if (mundo.arena) return mundo.salas[mundo.sala].largura;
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
  /** Salas do mapa grande; sem isto desenha todas, sem textos. */
  salas?: IdSala[],
): void {
  const completo = salas !== undefined;
  const comObjetivo = objetivos(mundo).map((o) => o.sala);
  const c = tela.getContext('2d')!;
  c.clearRect(0, 0, tela.width, tela.height);
  c.textAlign = 'center';
  c.textBaseline = 'middle';

  for (const id of salas ?? (mundo.arena ? [mundo.sala] : ORDEM_SALAS)) {
    const sala = mundo.salas[id];
    const x0 = deslocamento + inicioDaSala(mundo, id) * escala;
    const w = sala.largura * escala;
    const h = (sala.chaoBase - sala.chaoTopo) * 1.4 * escala;
    const y0 = (altura - h) / 2;
    const atual = id === mundo.sala;
    const visitada = ARENAS.includes(id) || mundo.salasVisitadas.includes(id);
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
    if (comObjetivo.includes(id)) {
      c.font = `900 ${completo ? 22 : 15}px system-ui`;
      c.fillStyle = '#ffe14d';
      c.strokeStyle = '#261a30';
      c.lineWidth = 4;
      const onde = [x0 + w / 2 + (completo ? 24 : 0), y0 - (completo ? 12 : 8)] as const;
      c.strokeText('!', ...onde);
      c.fillText('!', ...onde);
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
      c.fillStyle = (inimigo.arma || inimigo.peca) && !chefe ? '#ffcf5c' : '#ff5a52';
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
