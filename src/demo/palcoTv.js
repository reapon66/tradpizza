import { PMREMGenerator } from 'three';
import { lerp } from '../three/util.js';
import { Palco } from '../three/palco.js';
import { RITMO } from './roteiro.js';
import { Bancada } from './bancada.js';
import { Cenario, estudioTv } from './cenario.js';

const FOV = 30, GIRO = 0.26; // radianos por segundo
const suavizar = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));

/** Onde a câmera fica em cada cena. inclina = altura do olhar (rad), largura = quanto do mundo cabe no quadro. */
const TOMADAS = {
  entrada: { inclina: 0.3, largura: 3.3, lado: 0.2, sobe: 0.2, k: 1.1 },
  montagem: { inclina: 0.72, largura: 2.85, lado: 0.06, sobe: 0.1, k: 0.85 },
  fatia: { inclina: 0.52, largura: 2.3, lado: -0.12, sobe: 0.05, frente: 0.3, k: 1.5 },
  camadas: { inclina: 0.3, largura: 2.75, lado: 0.05, sobe: 0, k: 2 },
  rasante: { inclina: 0.36, largura: 1.75, lado: 0.3, sobe: 0.02, frente: 0.1, k: 1.1 },
  vitrine: { inclina: 0.54, largura: 2.75, lado: 0.12, sobe: 0.12, k: 1.3 },
  troca: { inclina: 0.5, largura: 2.3, lado: 0.12, sobe: 0.1, k: 1.6 },
};
/** Teto de pontos desenhados: TV 4K não precisa de 8 milhões deles por quadro. */
const PONTOS = { cheio: 2.9e6, leve: 1.25e6 };

export class PalcoTv extends Palco {
  constructor(canvas, op) {
    super(canvas, op);
    this.abertura = 0;
    this.anel.raiz.visible = false; this.estrelas.visible = false;
    this.renderer.autoClear = false;
    this.camera.fov = FOV;
    const pm = new PMREMGenerator(this.renderer);
    this.cena.environment.dispose();
    this.cena.environment = pm.fromScene(estudioTv(), 0.03).texture;
    pm.dispose();
    // sombra alcança a bancada inteira
    Object.assign(this.chave.shadow.camera, { left: -2.7, right: 2.7, top: 2.7, bottom: -2.7, near: 0.3, far: 11 });
    this.chave.shadow.camera.updateProjectionMatrix();
    this.cenario = new Cenario({ cena: this.cena, leve: this.leve });
    this.nome = 'entrada'; this.lado = 1; this.olho = { ...TOMADAS.entrada, frente: 0 };
    this.vapor = 0;
    this.redimensionar();
  }

  redimensionar() {
    if (!this.cenario) { super.redimensionar(); return; }
    const c = this.canvas.getBoundingClientRect(), W = Math.max(1, c.width), H = Math.max(1, c.height);
    if (W !== this.larguraMedida || H !== this.alturaMedida) {
      // tela nova: qualidade cheia de novo, dentro do teto
      this.larguraMedida = W; this.alturaMedida = H;
      this.dprCheio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt((this.leve ? PONTOS.leve : PONTOS.cheio) / (W * H)));
      this.restaurarQualidade();
    }
    super.redimensionar();
    this.cenario.redimensionar(this.W, this.H);
  }
  /** Desfaz a queda de resolução causada por um engasgo passageiro. */
  restaurarQualidade() {
    this.dpr = this.dprCheio; this.dprMinimo = this.dprCheio * 0.5; this.quadros = 0; this.lento = 0;
    this.sombraAlternada = false; this.renderer.shadowMap.autoUpdate = true;
    this.renderer.setPixelRatio(this.dpr);
  }

  /** Põe um sabor no palco, pronto para a cena de entrada. Devolve o modelo. */
  apresentar(sabor, clima, lado) {
    const bancada = new Bancada({ sabor, materiais: this.materiais, leve: this.leve });
    const modelo = this.mostrar({ tipo: sabor.tipo, sabores: [sabor], animar: true });
    this.saindo?.modelo.liberar(); this.saindo = null; // a troca acontece atrás do clarão
    this.bancada?.liberar();
    this.bancada = bancada; this.cena.add(bancada.raiz);
    this.cenario.clima(clima);
    this.lado = lado;
    this.t = -RITMO.entrada * RITMO.montagem; this.rapidez = RITMO.montagem;
    modelo.raiz.visible = false;
    // chega na cena da fatia já de frente para a câmera
    this.giro = -GIRO * (RITMO.entrada + modelo.duracao / RITMO.montagem); this.vGiro = GIRO;
    this.vapor = 0; this.cenario.quente = 0;
    this.nome = 'entrada';
    Object.assign(this.olho, { ...TOMADAS.entrada, frente: 0, lado: TOMADAS.entrada.lado * lado });
    this.inclina = TOMADAS.entrada.inclina;
    return modelo;
  }

  cenaNova(nome) {
    this.nome = nome;
    const modo = nome === 'fatia' ? 'fatia' : nome === 'camadas' ? 'camadas' : 'inteira';
    if (modo !== this.modo && !(this.montando && modo === 'inteira')) this.mudarModo(modo);
    if (nome === 'fatia') this.vapor = 1;
    if (nome === 'camadas') this.vapor = 0;
    if (nome === 'vitrine') this.vapor = 0.8;
  }

  girar(dt) {
    const v = this.modo === 'fatia' ? 0 : this.nome === 'rasante' ? 0.34 : GIRO;
    this.vGiro = suavizar(this.vGiro, v, 2.4, dt);
    if (this.nome === 'entrada' || this.nome === 'montagem') this.vGiro = GIRO;
    this.giro += this.vGiro * dt;
    if (this.modo === 'fatia' && this.giroAlvo != null) this.giro = suavizar(this.giro, this.giroAlvo, 2.2, dt);
  }

  enquadrar(dt) {
    const c = TOMADAS[this.nome], o = this.olho, m = this.modelo;
    for (const [q, alvo] of [['inclina', c.inclina], ['largura', c.largura], ['lado', c.lado * this.lado], ['sobe', c.sobe], ['frente', c.frente ?? 0]]) o[q] = suavizar(o[q], alvo, c.k, dt);
    const alto = (this.passoY ?? 0) * (m?.niveis ?? 0) * this.fSeparar * this.escala;
    const s = Math.sin(o.inclina), k = Math.cos(o.inclina);
    const { x, y, w, h } = this.alvo;
    const ppu = Math.min(w / o.largura, h / (o.largura * 0.86 * s + 0.3 * k + (alto + 0.12) * k));
    const D = this.H / (2 * Math.tan((FOV * Math.PI) / 360) * Math.max(ppu, 1));
    const cy = alto * 0.5 + 0.03;
    const az = o.lado + 0.03 * Math.sin(this.tempo * 0.35);
    this.camera.aspect = this.W / this.H;
    this.camera.position.set(Math.sin(az) * k * D, cy + s * D, Math.cos(az) * k * D + o.frente);
    this.camera.lookAt(0, cy, o.frente);
    // o centro da tábua cai no centro do quadro, um pouco abaixo para o forno aparecer
    this.camera.setViewOffset(this.W, this.H, this.W / 2 - (x + w / 2), this.H / 2 - (y + h * (0.5 + o.sobe)), this.W, this.H);
    this.camera.updateMatrixWorld();
  }

  desenhar() {
    const dt = this.ultimoDt ?? 0.016;
    this.bancada?.atualizar(dt);
    this.cenario.atualizar(dt, { calor: this.modelo?.calor ?? 0, vapor: this.vapor, giro: this.giro });
    this.cenario.desenharFundo(this.renderer, this.camera);
    this.renderer.render(this.cena, this.camera);
  }
}
