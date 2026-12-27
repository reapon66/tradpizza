import * as THREE from 'three';
import { TAU, clamp, lerp, passo, sorteio } from './util.js';
import { Materiais } from './materiais.js';
import { Modelo } from './modelo.js';
import { FiosDeQueijo } from './fios.js';
import { Anel } from './anel.js';

const FOV = 26;
const suavizar = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const anguloMaisPerto = (de, para) => de + ((((para - de) % TAU) + TAU * 1.5) % TAU) - Math.PI;

function estudio() {
  // caixas de luz de estúdio de comida: contraluz grande, preenchimento frio, brilho quente lateral
  const c = new THREE.Scene();
  c.background = new THREE.Color(0.018, 0.02, 0.032);
  const placa = (w, h, cor, forca, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(forca), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); c.add(m);
  };
  // a contraluz fica baixa: de cima, o plano da pizza reflete o escuro e a cor aparece cheia
  placa(8, 1.5, '#fff1de', 13, -1.5, 2.5, -5.6);
  placa(1.5, 3, '#ffe2bd', 6, -6, 2.4, 0.5);
  placa(1.2, 3, '#ff8a3c', 7, 6, 1.5, -2.4);
  placa(3, 1, '#a9c4ff', 2, 3, 2, 6);
  placa(16, 16, '#2c2320', 0.9, 0, 7, 0);
  placa(12, 12, '#4a3a30', 0.5, 0, -5, 0);
  return c;
}

export class Palco {
  constructor(canvas, { leve = false, reduzido = false, raiz } = {}) {
    this.canvas = canvas; this.leve = leve; this.reduzido = reduzido;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.NeutralToneMapping;
    r.toneMappingExposure = 1.0;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    this.dpr = Math.min(window.devicePixelRatio || 1, leve ? 1.5 : 2); this.dprMinimo = 0.8;
    r.setPixelRatio(this.dpr);

    this.cena = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(r);
    this.cena.environment = pm.fromScene(estudio(), 0.03).texture;
    this.cena.environmentIntensity = 0.95;
    pm.dispose();
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);

    const chave = this.chave = new THREE.DirectionalLight('#ffedd4', 3.4);
    chave.position.set(-3.1, 3.7, -1.5);
    chave.castShadow = true;
    chave.shadow.mapSize.setScalar(leve ? 1024 : 2048);
    Object.assign(chave.shadow.camera, { left: -1.75, right: 1.75, top: 1.9, bottom: -1.75, near: 0.5, far: 9 });
    chave.shadow.bias = -0.0004; chave.shadow.normalBias = 0.006; chave.shadow.radius = 3.2;
    const frente = new THREE.DirectionalLight('#dfe8ff', 0.55); frente.position.set(1.6, 2.4, 4);
    const quente = new THREE.DirectionalLight('#ff8a45', 1.0); quente.position.set(4, 1.1, -2.4);
    this.brasa = new THREE.PointLight('#ff6a1c', 0, 7, 1.6); this.brasa.position.set(0, 1.15, 0.4);
    this.cena.add(chave, chave.target, frente, quente, this.brasa);

    this.materiais = new Materiais({ leve, raiz, anisotropia: Math.min(8, r.capabilities.getMaxAnisotropy()) });
    this.anel = new Anel(this.materiais, leve);
    this.cena.add(this.anel.raiz);
    this.pivo = new THREE.Group(); this.cena.add(this.pivo);
    this.#fagulhas();
    this.#estrelas();

    this.giro = 0; this.vGiro = 0; this.inclina = 0.86; this.zoom = 1; this.zoomAlvo = 1;
    this.livre = { inclina: 0.86 };
    this.abertura = 1; this.modo = 'inteira';
    this.fPuxar = 0; this.fSeparar = 0; this.altura = 0; this.escala = 1;
    this.alvo = { x: 0, y: 0, w: 100, h: 100 };
    this.tempo = 0; this.t = Infinity; this.rapidez = 1;
    this.ativo = true; this.quadros = 0; this.lento = 0;
    this.ouvintes = {};
    this.redimensionar();
    this.laco = this.laco.bind(this);
  }

  em(nome, f) { this.ouvintes[nome] = f; return this; }
  #avisar(nome, ...a) { this.ouvintes[nome]?.(...a); }

  #fagulhas() {
    const n = 90, r = sorteio(5), g = new THREE.BufferGeometry();
    this.fag = Array.from({ length: n }, () => ({ a: r() * TAU, q: r.entre(0.5, 1.15), v: r.entre(0.5, 1.3), f: r(), d: r.entre(-0.4, 0.4) }));
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    this.fagulhas = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffa24a', size: 0.016, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.fagulhas.frustumCulled = false;
    this.cena.add(this.fagulhas);
  }
  #estrelas() {
    const n = this.leve ? 260 : 520, r = sorteio(9), p = [], c = [];
    for (let i = 0; i < n; i++) {
      const a = r() * TAU, y = r.entre(-0.75, 0.75), q = Math.sqrt(1 - y * y), R = r.entre(16, 26);
      p.push(Math.cos(a) * q * R, y * R, Math.sin(a) * q * R);
      const b = r() ** 3 * 0.9 + 0.12; const t = r();
      c.push(b, b * lerp(0.84, 0.95, t), b * lerp(0.7, 1.05, t));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    this.estrelas = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.9, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false }));
    this.cena.add(this.estrelas);
  }

  redimensionar() {
    this.W = window.innerWidth; this.H = window.innerHeight;
    // no celular a barra do navegador some e aparece: usa a altura real do canvas
    const cx = this.canvas.getBoundingClientRect();
    if (cx.height > 10) this.H = Math.round(cx.height);
    if (cx.width > 10) this.W = Math.round(cx.width);
    this.renderer.setSize(this.W, this.H, false);
    this.estrelas && (this.estrelas.material.size = 1.5 * this.dpr);
  }

  /** Troca o que está no palco. `animar` = montar na frente da pessoa. */
  mostrar({ tipo, sabores, animar = true }) {
    const anterior = this.modelo;
    if (anterior) { this.fios.liberar(); this.saindo?.modelo.liberar(); this.saindo = { modelo: anterior, t: 0 }; }
    const modelo = new Modelo({ tipo, sabores, materiais: this.materiais, leve: this.leve });
    this.modelo = modelo;
    this.fios = new FiosDeQueijo(modelo, this.leve ? 16 : 26);
    this.fios.temQueijo = modelo.temQueijo[0];
    this.pivo.add(modelo.raiz);
    this.escalaAlvo = tipo === 'esfiha' ? 0.84 : 1;
    this.escala = this.escalaAlvo;
    this.modo = 'inteira'; this.fPuxar = 0; this.fSeparar = 0; this.rapidez = 1;
    this.proximo = 0;
    if (animar && !this.reduzido) { this.t = anterior ? -0.28 : 0; modelo.montar(0); modelo.raiz.visible = this.t >= 0; }
    else { this.t = Infinity; modelo.montar(Infinity); this.#avisar('pronta', modelo); }
    this.#avisar('modo', this.modo);
    return modelo;
  }
  get montando() { return this.t < (this.modelo?.duracao ?? 0); }
  remontar() {
    if (!this.modelo) return;
    this.mudarModo('inteira'); this.fSeparar = this.fPuxar = 0; this.modelo.separar(0); this.modelo.puxar(0); this.fios.atualizar(0);
    this.proximo = 0; this.rapidez = 1;
    if (this.reduzido) { this.t = Infinity; this.modelo.montar(Infinity); this.#avisar('pronta', this.modelo); return; }
    this.t = 0;
  }
  pular() { if (this.montando) this.rapidez = 5; }

  mudarModo(modo) {
    if (this.montando && modo !== 'inteira') { this.t = Infinity; this.modelo.montar(Infinity); this.#avisar('pronta', this.modelo); }
    this.modo = modo;
    if (modo === 'fatia') this.giroAlvo = anguloMaisPerto(this.giro, 0);
    this.vGiro = 0;
    this.#avisar('modo', modo);
  }
  /** Faz um ingrediente pular para a pessoa achar. */
  destacar(camada) { if (camada && !this.montando) this.pulo = { camada, t: 0 }; }

  arrastar(dx, dy) {
    this.vGiro = dx * 0.0062 / Math.max(this.ultimoDt ?? 0.016, 0.008);
    this.giro += dx * 0.0062;
    if (this.modo === 'fatia') this.giroAlvo = null;
    this.livre.inclina = clamp(this.livre.inclina + dy * 0.0045, 0.3, 1.5);
    this.tocou = this.tempo;
  }
  darZoom(f) { this.zoomAlvo = clamp(this.zoomAlvo * f, 0.75, 2.6); }

  /** Compila cedo todos os materiais e os mantém vivos: trocar de sabor não engasga. */
  aquecer() {
    const g = new THREE.Group(), geo = new THREE.PlaneGeometry(0.001, 0.001);
    const cheia = (n) => new THREE.BufferAttribute(new Float32Array(4 * n).fill(1), n);
    geo.setAttribute('color', cheia(3)); geo.setAttribute('aRev', cheia(1));
    for (const nome of this.materiais.nomes) {
      const mat = this.materiais.criar(nome);
      if (mat.defines?.USA_REV !== undefined || nome === 'crosta' || nome === 'miolo') g.add(new THREE.Mesh(geo, mat));
      else {
        g.add(new THREE.InstancedMesh(geo, mat, 1));
        if (nome === 'brilho') { const i = new THREE.InstancedMesh(geo, this.materiais.criar(nome), 1); i.setColorAt(0, new THREE.Color('#fff')); g.add(i); }
      }
    }
    g.traverse((o) => { o.receiveShadow = true; });
    this.reserva = g;
    return this.renderer.compileAsync(g, this.camera, this.cena).catch(() => {});
  }

  iniciar() { this.relogio = performance.now(); requestAnimationFrame(this.laco); }
  laco(agora) {
    requestAnimationFrame(this.laco);
    const bruto = (agora - this.relogio) / 1000;
    this.relogio = agora;
    if (!this.ativo || document.hidden) return;
    this.#medir(bruto);
    this.quadro(Math.min(bruto, 0.05));
  }
  /** Aparelho sofrendo: baixa a resolução aos poucos em vez de travar. */
  #medir(dt) {
    if (dt > 0.2) return;
    this.lento = lerp(this.lento || 0.016, dt, 0.04);
    if (++this.quadros > 70 && this.lento > 0.029 && this.dpr > this.dprMinimo) {
      this.dpr = Math.max(this.dprMinimo, this.dpr * 0.82); this.quadros = 0;
      this.renderer.setPixelRatio(this.dpr); this.redimensionar();
      if (this.dpr < 1.1) this.sombraAlternada = true;
    }
  }

  quadro(dt) {
    this.ultimoDt = dt; this.tempo += dt;
    const m = this.modelo;
    this.#avisar('antes');
    if (m) {
      // montagem
      if (this.t < m.duracao) {
        this.t += dt * this.rapidez;
        m.raiz.visible = this.t >= 0;
        while (this.proximo < m.eventos.length && m.eventos[this.proximo].t <= this.t) this.#avisar('evento', m.eventos[this.proximo++], m);
        m.montar(Math.max(0, this.t));
        if (this.t >= m.duracao) { this.t = Infinity; m.montar(Infinity); this.#avisar('pronta', m); }
      }
      // fatia e camadas
      const k = this.reduzido ? 60 : 1;
      this.fPuxar = suavizar(this.fPuxar, this.modo === 'fatia' ? 1 : 0, 3.1 * k, dt);
      this.fSeparar = suavizar(this.fSeparar, this.modo === 'camadas' ? 1 : 0, 4.2 * k, dt);
      if (this.fPuxar < 0.0015 && this.modo !== 'fatia') this.fPuxar = 0;
      if (this.fSeparar < 0.0015 && this.modo !== 'camadas') this.fSeparar = 0;
      m.puxar(this.fPuxar);
      this.fios.atualizar(this.fios.temQueijo ? this.fPuxar : 0);
      if (this.pulo) {
        const p = this.pulo; p.t += dt;
        p.camada.pulo = p.t < 0.75 ? 0.17 * Math.sin(Math.PI * p.t / 0.75) : 0;
        if (p.t >= 0.75) this.pulo = null;
      }
      this.passoY = Math.min(0.21, 1.5 / m.niveis);
      m.separar(this.fSeparar, this.passoY);
      this.brasa.intensity = m.calor * 9;
    }
    if (this.saindo) {
      const s = this.saindo; s.t += dt / 0.3;
      if (s.t >= 1 || this.reduzido) { s.modelo.liberar(); this.saindo = null; }
      else { const e = s.t * s.t; s.modelo.raiz.scale.setScalar(1 - 0.9 * e); s.modelo.raiz.position.y = 0.5 * e; s.modelo.raiz.rotation.y += dt * 9 * e; }
    }
    this.girar(dt);
    this.pivo.rotation.set(0.1 * this.abertura, 0, -0.17 * this.abertura);
    this.pivo.scale.setScalar(this.escala);
    if (m) m.raiz.rotation.y = this.giro;

    this.anel.atualizar(this.tempo * (this.reduzido ? 0 : 1), passo(0.05, 0.9, this.abertura));
    this.#moverFagulhas(m?.calor ?? 0);
    this.enquadrar(dt);
    this.estrelas.rotation.y = this.tempo * 0.004;

    if (this.sombraAlternada) { this.renderer.shadowMap.autoUpdate = false; if (this.quadros & 1) this.renderer.shadowMap.needsUpdate = true; }
    this.desenhar();
    this.#avisar('depois');
  }

  girar(dt) {
    const parado = this.reduzido || this.modo === 'fatia' || this.tempo - (this.tocou ?? -9) < 2.2;
    const cruzeiro = parado ? 0 : lerp(this.modo === 'camadas' ? 0.16 : 0.13, 0.2, this.abertura);
    if (this.arrastando) this.vGiro *= Math.exp(-14 * dt);
    else { this.vGiro = suavizar(this.vGiro, cruzeiro, 2.6, dt); this.giro += this.vGiro * dt; }
    if (this.modo === 'fatia' && this.giroAlvo != null && !this.arrastando) this.giro = suavizar(this.giro, this.giroAlvo, 5, dt);
  }

  /** Câmera: encaixa o modelo no retângulo da página. */
  enquadrar(dt) {
    const m = this.modelo;
    this.zoom = suavizar(this.zoom, this.zoomAlvo, 9, dt);
    const alvoInc = this.modo === 'camadas' ? 0.42 : this.modo === 'fatia' ? Math.min(this.livre.inclina, 0.74) : this.livre.inclina;
    this.inclina = suavizar(this.inclina, lerp(alvoInc, 0.62, this.abertura), 5, dt);
    this.avanco = m?.tipo === 'pizza' ? 0.27 * this.fPuxar : 0;
    const alto = (this.passoY ?? 0) * (m?.niveis ?? 0) * this.fSeparar * this.escala;
    const s = Math.sin(this.inclina), c = Math.cos(this.inclina);
    const { x, y, w, h } = this.alvo;
    const larguraMundo = lerp(2.2, 2.62, this.abertura), alturaMundo = 1.0 * this.abertura + 2.12 * s + 0.24 * c + alto * c + this.avanco * 2.3 * s;
    const ppu = Math.min(w / larguraMundo, h / alturaMundo) * lerp(this.zoom, 1, this.abertura);
    const D = this.H / (2 * Math.tan((FOV * Math.PI) / 360) * Math.max(ppu, 1));
    const cy = alto * 0.5 + 0.05 - 0.02;
    this.camera.aspect = this.W / this.H;
    this.camera.position.set(0, cy + s * D, c * D + this.avanco);
    this.camera.lookAt(0, cy, this.avanco);
    this.camera.setViewOffset(this.W, this.H, this.W / 2 - (x + w / 2), this.H / 2 - (y + h / 2), this.W, this.H);
    this.camera.updateMatrixWorld();
  }

  desenhar() { this.renderer.render(this.cena, this.camera); }

  #moverFagulhas(calor) {
    this.fagulhas.visible = calor > 0.01;
    if (!this.fagulhas.visible) return;
    this.fagulhas.material.opacity = calor;
    const p = this.fagulhas.geometry.attributes.position;
    this.fag.forEach((f, i) => {
      const t = (f.f + this.tempo * f.v * 0.55) % 1;
      p.setXYZ(i, Math.cos(f.a + t * f.d) * f.q, t * 1.1 - 0.05, Math.sin(f.a + t * f.d) * f.q);
    });
    p.needsUpdate = true;
  }

  /** Ponto na tela (px) na beira de uma camada. lado = -1 esquerda, 1 direita. */
  pontoDaCamada(camada, lado = 1, raio = 0.8) {
    const y = (camada.tipo === 'massa' ? 0.05 : 0.1 + (camada.alturaExtra ?? 0)) * this.escala;
    const v = new THREE.Vector3(lado * raio * this.escala, y, 0).project(this.camera);
    return { x: (v.x * 0.5 + 0.5) * this.W, y: (-v.y * 0.5 + 0.5) * this.H };
  }
  /** O ponto da tela está em cima da pizza? */
  acertou(px, py) {
    if (!this.modelo) return null;
    const r = new THREE.Raycaster();
    r.setFromCamera(new THREE.Vector2((px / this.W) * 2 - 1, -(py / this.H) * 2 + 1), this.camera);
    const p = r.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.08), new THREE.Vector3());
    return p && Math.hypot(p.x, p.z) < 1.03 * this.escala ? p : null;
  }
}
