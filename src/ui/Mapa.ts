import { TORRE } from '../dados/arenas';
import { COR_DA_CLASSE, INIMIGOS } from '../dados/inimigos';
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
const ESCALA_GRANDE = 0.22;
const MARGEM_GRANDE = 26;
/** Altura de uma sala no mapa e distância entre as fileiras, em pixels do mundo. */
const ALTO = 298;
const FILEIRA = 430;
const COR_DA_REGIAO: Record<IdRegiao, string> = { 1: '#8f7cc0', 2: '#ab8f45', 3: '#7180a4', 4: '#2f7f78', 5: '#a8503c', 6: '#2a6a5c', 7: '#8c5a48', 8: '#6a2c44' };
function nomeDaSala({ sala, arena }: Mundo): string {
  if (!arena) return sala;
  return arena.tipo === 'torre' ? `Andar ${arena.andar} de ${TORRE.andares}` : 'Caçada';
}

/** Minimapa no canto e mapa grande ao tocar. O caminho principal fica no meio, e os ramais em cima e embaixo. */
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
    const aqui = lugarNoMapa(mundo, mundo.sala);
    const centro = (aqui.x + heroi.x) * ESCALA_MINI;
    const margem = 6;
    // Nas pontas do mapa, para de rolar em vez de mostrar vazio.
    const total = tamanhoTotal(mundo) * ESCALA_MINI;
    const inicio = total < LARGURA_MINI
      ? (total - LARGURA_MINI) / 2
      : limitar(centro - LARGURA_MINI / 2, -margem, total + margem - LARGURA_MINI);
    desenhar(this.tela, mundo, ESCALA_MINI, -inicio, ALTURA_MINI / 2 - (aqui.y + ALTO / 2) * ESCALA_MINI);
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
      const escala = ESCALA_GRANDE;
      const lugares = salas.map((id) => ({ id, ...lugarNoMapa(mundo, id) }));
      const inicio = Math.min(...lugares.map((l) => l.x));
      const topoDoMapa = Math.min(...lugares.map((l) => l.y));
      const largura = (Math.max(...lugares.map((l) => l.x + mundo.salas[l.id].largura)) - inicio) * escala + MARGEM_GRANDE * 2;
      const altura = (Math.max(...lugares.map((l) => l.y)) + ALTO - topoDoMapa) * escala + MARGEM_GRANDE + 14;
      preparar(tela, largura, altura);
      desenhar(tela, mundo, escala, MARGEM_GRANDE - inicio * escala, MARGEM_GRANDE - topoDoMapa * escala, salas);
      area.append(tela);
      rolavel.append(topo, area);
      if (regiao === atual) {
        centralizar.push(() => {
          area.scrollLeft = MARGEM_GRANDE + (lugarNoMapa(mundo, sala).x - inicio + (sala === mundo.sala ? mundo.heroi.x : mundo.salas[sala].largura / 2)) * escala - area.clientWidth / 2;
        });
      }
    }
    if (!mundo.chefesVencidos.includes('brejeiro')) rolavel.append(criar('p', 'legenda', 'Vença o chefe da Região 2 para viajar entre os santuários.'));
    rolavel.append(
      criar('p', 'legenda', 'Azul é você. Vermelho é inimigo, dourado dá arma ou armadura e o ponto grande é chefe. O quadradinho dourado é um baú. Os números mostram quanto falta para um grupo voltar.'),
    );
    caixa.append(rolavel);
    for (const fazer of centralizar) fazer();
  }
}

/** Canto de cada sala no mapa, em pixels do mundo. */
function lugarNoMapa(mundo: Mundo, sala: IdSala): { x: number; y: number } {
  if (ARENAS.includes(sala)) return { x: 0, y: 0 };
  const { noMapa, largura } = mundo.salas[sala];
  if (noMapa) {
    const junto = lugarNoMapa(mundo, noMapa.junto);
    return { x: junto.x + (mundo.salas[noMapa.junto].largura - largura) / 2, y: junto.y + noMapa.linha * FILEIRA };
  }
  let x = 0;
  for (const id of ORDEM_SALAS) {
    if (id === sala) break;
    if (!mundo.salas[id].noMapa) x += mundo.salas[id].largura + VAO;
  }
  return { x, y: 0 };
}

function tamanhoTotal(mundo: Mundo): number {
  if (mundo.arena) return mundo.salas[mundo.sala].largura;
  return Math.max(...ORDEM_SALAS.map((id) => lugarNoMapa(mundo, id).x + mundo.salas[id].largura));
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
  descida: number,
  /** Salas do mapa grande; sem isto desenha todas, sem textos. */
  salas?: IdSala[],
): void {
  const completo = salas !== undefined;
  const comObjetivo = objetivos(mundo).map((o) => o.sala);
  const c = tela.getContext('2d')!;
  c.clearRect(0, 0, tela.width, tela.height);
  c.textAlign = 'center';
  c.textBaseline = 'middle';

  const mostradas = salas ?? (mundo.arena ? [mundo.sala] : ORDEM_SALAS);
  const quadro = (id: IdSala) => {
    const sala = mundo.salas[id];
    const lugar = lugarNoMapa(mundo, id);
    const x0 = deslocamento + lugar.x * escala;
    const y0 = descida + lugar.y * escala;
    const h = ALTO * escala;
    const naTela = (p: { x: number; y: number }) => ({
      x: x0 + p.x * escala,
      y: y0 + ((p.y - sala.chaoTopo) / (sala.chaoBase - sala.chaoTopo)) * h,
    });
    return { sala, x0, y0, w: sala.largura * escala, h, naTela };
  };

  // Os caminhos vão por baixo das salas. Cada um é traçado uma vez, da porta de um lado à do outro.
  if (!mundo.arena) for (const id of mostradas) {
    const { sala, x0, w, naTela } = quadro(id);
    for (const passagem of sala.passagens) {
      if (!passagem.para) continue;
      const outra = passagem.para.sala;
      const fora = !mostradas.includes(outra);
      if (!fora && ORDEM_SALAS.indexOf(outra) < ORDEM_SALAS.indexOf(id)) continue;
      const aberta = passagemAberta(mundo, passagem);
      const a = naTela(passagem);
      const volta = mundo.salas[outra].passagens.find((p) => p.para?.sala === id)!;
      const b = quadro(outra).naTela(volta);
      c.strokeStyle = aberta ? '#ffd98a' : '#4f4a63';
      c.lineWidth = completo ? 4 : 3;
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(a.x, a.y);
      if (fora) c.lineTo(passagem.x > sala.largura / 2 ? x0 + w + VAO * escala : x0 - VAO * escala, a.y);
      else if (passagem.vertical && volta.vertical) {
        const meio = (a.y + b.y) / 2;
        c.lineTo(a.x, meio);
        c.lineTo(b.x, meio);
        c.lineTo(b.x, b.y);
      } else {
        // Uma porta de lado com uma do fundo ou da frente: faz uma curva só.
        if (passagem.vertical) c.lineTo(a.x, b.y);
        else if (volta.vertical) c.lineTo(b.x, a.y);
        c.lineTo(b.x, b.y);
      }
      c.stroke();
      if (!aberta && completo) {
        c.font = '13px system-ui';
        c.fillText('🔒', x0 + w + 6, a.y - 12);
      }
    }
  }

  for (const id of mostradas) {
    const { sala, x0, y0, w, h, naTela } = quadro(id);
    const atual = id === mundo.sala;
    const visitada = ARENAS.includes(id) || mundo.salasVisitadas.includes(id);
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

    if (sala.bau && !mundo.baus.includes(id)) {
      const p = naTela(sala.bau);
      const l = completo ? 9 : 5;
      c.fillStyle = '#ffcf5c';
      c.fillRect(p.x - l / 2, p.y - l / 2, l, l * 0.8);
      c.fillStyle = '#7a4a2c';
      c.fillRect(p.x - l / 2, p.y - l * 0.1, l, 1);
    }
    if (sala.santuario) {
      const p = naTela(sala.santuario);
      c.fillStyle = '#e0bd6d';
      c.fillRect(p.x - 3, p.y - 3, 6, 6);
    }
    for (const inimigo of mundo.inimigos[id]) {
      if (inimigo.estado === 'morto' || INIMIGOS[inimigo.especie].comportamento === 'planta') continue;
      const p = naTela(inimigo);
      const chefe = INIMIGOS[inimigo.especie].comportamento === 'chefe';
      const cor = COR_DA_CLASSE[inimigo.classe];
      c.fillStyle = cor === undefined ? '#ff5a52' : `#${cor.toString(16)}`;
      c.beginPath();
      c.arc(p.x, p.y, chefe ? 5 : cor === undefined ? 2 : 3, 0, Math.PI * 2);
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
