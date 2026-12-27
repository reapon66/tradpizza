import * as THREE from 'three';
import { TAU, clamp, lerp, passo, ruido, fractal, sorteio } from '../three/util.js';
import { BALCAO, RAIO_TABUA } from './bancada.js';

/**
 * Reflexos da TV. A câmera aqui passa baixa, e o estúdio do site tem uma contraluz bem nessa altura:
 * o chocolate viraria um espelho branco. Aqui a luz grande fica no alto e só pontinhos ficam na linha do olhar.
 */
export function estudioTv() {
  const c = new THREE.Scene();
  c.background = new THREE.Color(0.02, 0.014, 0.012);
  const placa = (w, h, cor, forca, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(forca), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); c.add(m);
  };
  placa(5, 2.2, '#fff1de', 9, -0.6, 6, -1.6);
  placa(1.3, 3, '#ffe2bd', 6, -6, 2.4, 0.8);
  placa(1.2, 2.6, '#ff8a3c', 6, 6, 1.6, -1.6);
  placa(3, 1, '#c9d6ff', 1.6, 2, 2.6, 6);
  placa(2.4, 0.5, '#ff7a2a', 6, 0, 0.35, -6); // boca do forno
  for (const [x, y] of [[-3.2, 2.6], [-1.5, 3.1], [0.4, 2.4], [1.9, 3.2], [3.6, 2.5]]) placa(0.24, 0.24, '#ffd9a0', 34, x, y, -5.4);
  placa(16, 16, '#2c2320', 0.8, 0, 7.5, 0);
  placa(12, 12, '#4a3a30', 0.5, 0, -5, 0);
  return c;
}

/** Tintas do ambiente por família do cardápio, tiradas das fotos da casa. */
const AMBIENTE = {
  laranja: { estrela: '#ff2412', luz: '#ff5a1a' },
  roxo: { estrela: '#c653ff', luz: '#7a2cff' },
  azul: { estrela: '#22b8f0', luz: '#1470ff' },
  fogo: { estrela: '#ff8a12', luz: '#ff3a08' },
};

/* ───────── texturas desenhadas ───────── */
function tela(w, h, pintar) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  pintar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}
const porPixel = (n, f) => tela(n, n, (g) => {
  const im = g.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) im.data.set([...f(x / n, y / n), 255], (y * n + x) * 4);
  g.putImageData(im, 0, 0);
});

const madeira = () => porPixel(512, (u, v) => {
  // três tábuas coladas, veio comprido
  const tab = Math.floor(v * 4), f = tab * 17.3;
  const veio = fractal(u * 2.2 + f, v * 34, f, 3), fino = ruido(u * 9 + f, v * 210, f);
  const anel = Math.sin((v * 26 + veio * 5 + ruido(u * 1.4, f) * 2) * 2.4);
  const emenda = passo(0, 0.02, Math.abs(((v * 4) % 1) - 0.5) - 0.485);
  const l = clamp(0.62 + 0.055 * anel + 0.24 * veio + 0.1 * fino + (tab % 3) * 0.05 - emenda * 0.45, 0.12, 1.1);
  return [176 * l, 108 * l, 58 * l].map((x) => Math.min(255, x));
});
const ardosia = () => porPixel(512, (u, v) => {
  // repete sem emenda: o ruído dá a volta num círculo
  const a = u * TAU, b = v * TAU;
  const n = fractal(Math.cos(a) * 1.6 + Math.cos(b) * 1.1, Math.sin(a) * 1.6 + 4, Math.sin(b) * 1.9, 4);
  const risco = ruido(Math.cos(a) * 7, Math.sin(a) * 7 + Math.sin(b) * 2, Math.cos(b) * 26);
  const l = clamp(0.5 + n * 0.75 + risco * 0.16, 0.08, 1);
  return [lerp(14, 46, l), lerp(12, 39, l), lerp(12, 37, l)];
});
const tijolos = () => tela(1024, 512, (g, w, h) => {
  const r = sorteio(31), lx = w / 12, ly = h / 12;
  g.fillStyle = '#1c120d'; g.fillRect(0, 0, w, h);
  for (let j = 0; j < 12; j++) for (let i = -1; i < 12; i++) {
    const l = r.entre(0.55, 1.1);
    g.fillStyle = `rgb(${132 * l},${66 * l},${42 * l})`;
    g.fillRect((i + (j % 2) / 2) * lx + 3, j * ly + 3, lx - 6, ly - 6);
  }
});
const farinha = () => tela(1024, 1024, (g, n) => {
  const r = sorteio(12);
  g.clearRect(0, 0, n, n);
  for (let i = 0; i < 5200; i++) {
    const a = r() * TAU, monte = 0.5 + 0.5 * ruido(Math.cos(a) * 1.7, Math.sin(a) * 1.7, 3);
    const q = (0.52 + r() ** 2 * 0.44) * lerp(0.9, 1.05, monte), t = r() ** 3 * 2.6 + 0.5;
    g.fillStyle = `rgba(255,246,228,${(0.08 + r() * 0.4) * passo(0.35, 0.75, monte)})`;
    g.beginPath(); g.arc(n / 2 + Math.cos(a) * q * n / 2, n / 2 + Math.sin(a) * q * n / 2, t, 0, TAU); g.fill();
  }
});
const nevoa = () => tela(128, 128, (g, n) => {
  const d = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(0.45, 'rgba(255,255,255,.34)'); d.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = d; g.fillRect(0, 0, n, n);
});

/** Ponto de luz fora de foco: disco com a beira um pouco mais acesa. */
const bolinha = () => tela(128, 128, (g, n) => {
  const d = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2 - 2);
  d.addColorStop(0, 'rgba(255,255,255,.62)'); d.addColorStop(0.8, 'rgba(255,255,255,.7)'); d.addColorStop(0.9, 'rgba(255,255,255,.95)'); d.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = d; g.fillRect(0, 0, n, n);
});

/** Luz caindo com a distância: o foco fica na tábua. */
const foco = (x, z) => lerp(0.2, 1, passo(4.6, 0.9, Math.hypot(x, z + 0.1)));

function balcao(textura, { raio, some, z0 = 0 }) {
  const aneis = 26, lados = 72, pos = [], cor = [], uv = [], idx = [], nor = [];
  for (let i = 0; i <= aneis; i++) for (let j = 0; j <= lados; j++) {
    const q = (i / aneis) ** 1.2 * raio, a = (j / lados) * TAU, x = Math.cos(a) * q, z = Math.sin(a) * q + z0, l = foco(x, z);
    pos.push(x, 0, z); nor.push(0, 1, 0); uv.push(x * 0.3, z * 0.3);
    cor.push(l, l, l, some ? passo(some[1], some[0], q) : 1);
    if (i < aneis && j < lados) { const k = i * (lados + 1) + j; idx.push(k, k + 1, k + lados + 1, k + 1, k + lados + 2, k + lados + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 4));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: textura, color: new THREE.Color(1.5, 1.42, 1.38), vertexColors: true, transparent: !!some, depthWrite: !some, envMap: null }));
  m.position.y = BALCAO; m.receiveShadow = !!some;
  return m;
}

const RUIDO_GLSL = `
float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p){ return n2(p) * 0.55 + n2(p * 2.1 + 3.1) * 0.3 + n2(p * 4.3 + 7.7) * 0.15; }`;

function fogo() {
  return new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uForca: { value: 0 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uT; uniform float uForca; ${RUIDO_GLSL}
      void main(){
        vec2 p = vec2(vUv.x * 2.0 - 1.0, vUv.y);
        float n = fb(vec2(p.x * 2.4 + sin(uT * 0.7) * 0.2, p.y * 1.7 - uT * 1.25));
        float alto = (1.0 - p.x * p.x) * (0.62 + 0.5 * uForca);
        float f = smoothstep(0.0, 0.5, alto * (0.35 + 1.25 * n) - p.y * 0.95) * smoothstep(0.0, 0.16, p.y);
        vec3 c = mix(vec3(1.0, 0.1, 0.01), vec3(1.0, 0.42, 0.05), smoothstep(0.15, 0.7, f));
        c = mix(c, vec3(1.0, 0.8, 0.36), smoothstep(0.7, 1.0, f));
        gl_FragColor = vec4(c * (2.6 + 2.6 * uForca), f);
      }`,
  });
}

const CHAPADO = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }';
/** Desfoque de lente: pontos de luz viram bolinhas, como em foto de comida. */
function lente() {
  return new THREE.ShaderMaterial({
    uniforms: { uFoto: { value: null }, uRaio: { value: new THREE.Vector2() } },
    depthTest: false, depthWrite: false, toneMapped: false, vertexShader: CHAPADO,
    fragmentShader: `varying vec2 vUv; uniform sampler2D uFoto; uniform vec2 uRaio;
      void main(){
        vec3 s = vec3(0.0);
        for (int i = 0; i < 34; i++) {
          float a = float(i) * 2.399963, q = sqrt((float(i) + 0.5) / 34.0);
          s += min(texture2D(uFoto, vUv + vec2(cos(a), sin(a)) * q * uRaio).rgb, vec3(9.0));
        }
        gl_FragColor = vec4(s / 34.0, 1.0);
      }`,
  });
}
/** Estica a foto desfocada na tela inteira, já na cor final. */
function ampliar(textura) {
  return new THREE.ShaderMaterial({
    uniforms: { uFoto: { value: textura } }, depthTest: false, depthWrite: false, vertexShader: CHAPADO,
    fragmentShader: `varying vec2 vUv; uniform sampler2D uFoto;
      void main(){
        gl_FragColor = vec4(texture2D(uFoto, vUv).rgb, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/** Estrela de quatro pontas, como a das fotos das pizzas. */
function estrela(t) {
  const s = new THREE.Shape(), k = 0.13;
  s.moveTo(0, t);
  for (const [px, py] of [[t * 0.72, 0], [0, -t], [-t * 0.72, 0], [0, t]]) {
    const [ax, ay] = [s.currentPoint.x, s.currentPoint.y];
    s.quadraticCurveTo((ax + px) * k, (ay + py) * k, px, py);
  }
  return new THREE.ShapeGeometry(s, 8).rotateX(-Math.PI / 2);
}

/**
 * Tudo que não muda de um sabor para outro: balcão, tábua, forno aceso e luzes.
 * O fundo (forno e parede) é desenhado pequeno e desfocado; o balcão perto da tábua entra nítido por cima.
 */
export class Cenario {
  constructor({ cena, leve = false }) {
    this.leve = leve; this.tempo = 0; this.forca = 0;
    this.corLuz = new THREE.Color(AMBIENTE.laranja.luz); this.corEstrela = new THREE.Color(AMBIENTE.laranja.estrela);
    const pedra = ardosia();
    this.#perto(cena, pedra);
    this.#fundo(cena, pedra);

    this.foto = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    this.borrada = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    this.vidro = lente(); this.vidro.uniforms.uFoto.value = this.foto.texture;
    this.final = ampliar(this.borrada.texture);
    this.tomada = new THREE.Scene(); this.lenteCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.chapa = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.vidro); this.chapa.frustumCulled = false;
    this.tomada.add(this.chapa);
  }

  #perto(cena, pedra) {
    const g = this.perto = new THREE.Group(); cena.add(g);
    g.add(balcao(pedra, { raio: 3.7, some: [2.0, 3.6] }));

    // tábua redonda, com rebaixo perto da beira
    const R = RAIO_TABUA, a = -BALCAO;
    const perfil = [[0, 0.004], [R * 0.9, 0.004], [R * 0.915, -0.006], [R * 0.93, -0.006], [R * 0.945, 0.004], [R - 0.022, 0.002], [R - 0.004, -0.012], [R, -0.03], [R - 0.004, -a + 0.016], [R - 0.02, -a], [0, -a]];
    const geo = new THREE.LatheGeometry(perfil.reverse().map(([x, y]) => new THREE.Vector2(x, y)), 96);
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.42 + 0.5, p.getZ(i) * 0.42 + 0.5 + (p.getY(i) < -0.012 ? p.getY(i) : 0));
    this.tabua = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: madeira(), roughness: 0.62 }));
    this.tabua.castShadow = this.tabua.receiveShadow = true;
    this.tabua.position.y = -0.006;
    g.add(this.tabua);

    const po = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: farinha(), transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }));
    po.position.y = BALCAO + 0.002; po.receiveShadow = true; po.renderOrder = 2; g.add(po);

    this.matEstrela = new THREE.MeshStandardMaterial({ color: this.corEstrela, emissive: this.corEstrela, emissiveIntensity: 0.35, roughness: 0.6, transparent: true, opacity: 0.92, depthWrite: false });
    const r = sorteio(8);
    for (const [x, z, t] of [[-0.62, 1.62, 0.13], [0.86, 1.7, 0.09], [2.05, 1.5, 0.12], [-2.2, 1.28, 0.1], [0.82, -1.66, 0.1], [-0.72, -1.72, 0.12], [2.42, -0.2, 0.08], [-2.5, 0.3, 0.12], [-1.8, 1.95, 0.07], [1.5, 2.0, 0.07]]) {
      const e = new THREE.Mesh(estrela(t), this.matEstrela);
      e.position.set(x, BALCAO + 0.003, z); e.rotation.y = r.entre(-0.3, 0.3); e.renderOrder = 1; e.receiveShadow = true;
      g.add(e);
    }
    this.luzForno = new THREE.PointLight('#ff7a2a', 3, 9, 1.7); this.luzForno.position.set(0, 0.7, -2.9);
    this.luzClima = new THREE.PointLight(this.corLuz, 4, 7, 1.6); this.luzClima.position.set(2.7, 1.1, -1.4);
    if (!this.leve) g.add(this.luzForno, this.luzClima); // cada luz pesa em todos os pontos da tela
    this.#vapor(g);
  }

  #vapor(g) {
    const n = this.leve ? 8 : 14, r = sorteio(3), mapa = nevoa();
    this.nuvens = Array.from({ length: n }, () => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: mapa, color: '#fff3e2', transparent: true, opacity: 0, depthWrite: false }));
      s.renderOrder = 5; g.add(s);
      return { s, f: r(), a: r() * TAU, q: Math.sqrt(r()) * 0.62, v: r.entre(0.16, 0.24), g: r.entre(-0.4, 0.4), t: r.entre(0.36, 0.62) };
    });
    this.quente = 0; this.vaporAlvo = 0;
  }

  #fundo(cena, pedra) {
    const f = this.fundo = new THREE.Scene();
    f.background = new THREE.Color('#0a0504');
    f.environment = cena.environment; f.environmentIntensity = cena.environmentIntensity;
    f.fog = new THREE.Fog('#0a0504', 7, 20);
    // a mesma luz do primeiro plano: a passagem do nítido para o desfocado não aparece
    for (const l of cena.children) if (l.isDirectionalLight) { const c = l.clone(); c.castShadow = false; f.add(c); }
    f.add(balcao(pedra, { raio: 9 }));

    const tij = tijolos();
    const parede = new THREE.Mesh(new THREE.PlaneGeometry(26, 9), new THREE.MeshStandardMaterial({ map: tij.clone(), roughness: 0.95, envMapIntensity: 0.25 }));
    parede.material.map.repeat.set(4, 2.6);
    parede.position.set(0, 3.4, -7.4); f.add(parede);

    // forno: cúpula de tijolo com a boca em arco
    const forno = this.forno = new THREE.Group(); forno.position.set(0, BALCAO, -5.4); f.add(forno);
    const tj = new THREE.MeshStandardMaterial({ map: tij, roughness: 0.9, envMapIntensity: 0.35 });
    const cupula = new THREE.Mesh(new THREE.SphereGeometry(2.3, 40, 20, 0, TAU, 0, Math.PI / 2).scale(1, 0.88, 0.72), tj);
    cupula.position.z = -1.1; forno.add(cupula);
    const boca = new THREE.Shape(); boca.moveTo(-1.02, 0); boca.lineTo(-1.02, 0.36); boca.absarc(0, 0.36, 1.02, Math.PI, 0, true); boca.lineTo(1.02, 0);
    const dentro = new THREE.Mesh(new THREE.ShapeGeometry(boca, 24), new THREE.MeshBasicMaterial({ fog: false }));
    dentro.position.z = 0.62; forno.add(dentro); this.dentro = dentro;
    const bloco = new THREE.BoxGeometry(0.3, 0.2, 0.34);
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * Math.PI, b = new THREE.Mesh(bloco, tj);
      b.position.set(Math.cos(a) * 1.16, 0.38 + Math.sin(a) * 1.16, 0.62); b.rotation.z = a; forno.add(b);
    }
    for (const x of [-1.16, 1.16]) for (const y of [0.1, 0.3]) { const b = new THREE.Mesh(bloco, tj); b.position.set(x, y, 0.62); forno.add(b); }
    this.matFogo = fogo();
    const chama = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.3), this.matFogo); chama.position.set(0, 0.66, 0.68); forno.add(chama);
    // o clarão do fogo escorre pelo balcão
    this.clarao = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 4.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: nevoa(), color: '#ff6a1c', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    this.clarao.position.set(0, 0.012, 1.1); forno.add(this.clarao);
    const lenha = new THREE.MeshStandardMaterial({ color: '#5a3823', roughness: 1 });
    for (const [x, y, z] of [[2.9, 0.18, 0.2], [3.3, 0.18, 0.2], [3.7, 0.18, 0.2], [3.1, 0.52, 0.2], [3.5, 0.52, 0.2], [3.3, 0.86, 0.2], [-2.9, 0.18, 0.2], [-3.3, 0.18, 0.2], [-3.1, 0.52, 0.2]]) {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 1.2, 12).rotateX(Math.PI / 2), lenha); t.position.set(x, y, z); forno.add(t);
    }
    this.luzFogo = new THREE.PointLight('#ff6a1e', 26, 12, 1.5); this.luzFogo.position.set(0, 0.8, -3.9);
    this.luzParede = new THREE.PointLight(this.corLuz, 20, 14, 1.4); this.luzParede.position.set(3.4, 3.2, -5);
    this.luzParede2 = new THREE.PointLight(this.corLuz, 15, 14, 1.4); this.luzParede2.position.set(-4, 2.6, -5);
    f.add(this.luzFogo, this.luzParede, this.luzParede2);

    // varal de lâmpadas: desfocadas, viram bolinhas de luz
    const brilho = new THREE.SpriteMaterial({ map: bolinha(), color: new THREE.Color(1.5, 0.86, 0.36), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    for (let i = 0; i < 15; i++) {
      const x = lerp(-6.4, 6.4, i / 14), l = new THREE.Sprite(brilho);
      l.scale.setScalar(0.34 + (i % 3) * 0.07);
      l.position.set(x, 2.05 + 0.32 * ((x / 6.4) ** 2) + 0.2 * Math.sin(i * 1.9), -4.4 - (i % 3) * 0.5); f.add(l);
    }
  }

  clima(nome) {
    const a = AMBIENTE[nome] ?? AMBIENTE.laranja;
    this.corLuz.set(a.luz); this.corEstrela.set(a.estrela);
    for (const l of [this.luzClima, this.luzParede, this.luzParede2]) l.color.copy(this.corLuz);
    this.matEstrela.color.copy(this.corEstrela); this.matEstrela.emissive.copy(this.corEstrela);
  }

  redimensionar(W, H) {
    const h = this.leve ? 216 : 324, w = Math.round(h * W / H);
    this.foto.setSize(w, h); this.borrada.setSize(w, h);
    this.vidro.uniforms.uRaio.value.set(0.024 * H / W, 0.024);
  }

  /** `calor` = pizza no forno (0 a 1). `vapor` = quanto a pizza está fumegando. */
  atualizar(dt, { calor = 0, vapor = 0, giro = 0 }) {
    this.tempo += dt;
    const t = this.tempo, treme = 0.86 + 0.14 * Math.sin(t * 9.1) * Math.sin(t * 5.3 + 1) + 0.08 * Math.sin(t * 17);
    this.forca = lerp(this.forca, calor, 1 - Math.exp(-6 * dt));
    this.matFogo.uniforms.uT.value = t; this.matFogo.uniforms.uForca.value = this.forca;
    this.dentro.material.color.setRGB(0.8 + 1.6 * this.forca, 0.12 + 0.42 * this.forca, 0.015 + 0.06 * this.forca).multiplyScalar(treme);
    this.clarao.material.opacity = (0.34 + 0.5 * this.forca) * treme;
    this.luzFogo.intensity = (24 + 40 * this.forca) * treme;
    this.luzForno.intensity = (3 + 9 * this.forca) * treme;
    this.tabua.rotation.y = giro;
    this.quente = lerp(this.quente, vapor, 1 - Math.exp(-(vapor > this.quente ? 1.6 : 2.4) * dt));
    for (const n of this.nuvens) {
      const p = (n.f + t * n.v) % 1;
      n.s.visible = this.quente > 0.01;
      n.s.material.opacity = this.quente * 0.1 * Math.sin(Math.PI * p) ** 1.4;
      n.s.position.set(Math.cos(n.a + p * n.g) * n.q, 0.16 + p * 0.95, Math.sin(n.a + p * n.g) * n.q);
      n.s.scale.setScalar(n.t * (0.7 + p * 1.1)); n.s.material.rotation = n.a + p * n.g * 3;
    }
  }

  /** Fundo desfocado; quem chama desenha a cena nítida por cima. */
  desenharFundo(renderer, camera) {
    renderer.setRenderTarget(this.foto);
    renderer.clear();
    renderer.render(this.fundo, camera);
    this.chapa.material = this.vidro;
    renderer.setRenderTarget(this.borrada);
    renderer.render(this.tomada, this.lenteCam);
    this.chapa.material = this.final;
    renderer.setRenderTarget(null);
    renderer.clear();
    renderer.render(this.tomada, this.lenteCam);
  }
}
