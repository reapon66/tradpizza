import * as THREE from 'three';
import { TAU, clamp, hash, sorteio, cor, misturar, ruido, tubo, uvCaixa, pintar } from '../three/util.js';
import { INGREDIENTES } from '../three/ingredientes.js';

/** Medidas do cenário, na escala da pizza (raio 1). */
export const RAIO_TABUA = 1.16;
export const BALCAO = -0.085;

/** Lugares em volta da tábua, dos mais vistos para os menos. A frente fica livre: é por onde sai a fatia. */
const LUGARES = [
  [1.12, 1.27], [-1.12, 1.27], [0.42, -1.72], [-0.42, -1.72], [1.2, -1.24], [-1.2, -1.24], [1.76, -0.45], [-1.76, -0.45], [1.76, 0.45], [-1.76, 0.45],
];
const R_POTE = 0.3, R_MONTE = 0.33;

const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E = new THREE.Vector3();
const CIMA = new THREE.Vector3(0, 1, 0);

const cache = new Map();
/** Geometrias que servem a vários sabores ficam guardadas: a TV passa o dia todo trocando. */
function guardar(chave, fazer) {
  let g = cache.get(chave);
  if (!g) { g = fazer(); g.computeBoundingBox(); cache.set(chave, g); }
  return g;
}

const geoPote = () => guardar('pote', () => {
  const perfil = [[0, 0], [0.17, 0], [0.19, 0.012], [0.255, 0.07], [0.294, 0.15], [0.3, 0.166], [0.292, 0.172], [0.282, 0.164], [0.24, 0.085], [0.17, 0.034], [0, 0.03]];
  return new THREE.LatheGeometry(perfil.map(([x, y]) => new THREE.Vector2(x, y)), 48);
});

/** Creme ou molho enchendo o pote, com a marca da colher. */
const geoCreme = (id, cores) => guardar(`creme/${id}`, () => {
  const aneis = 14, lados = 56, pos = [], idx = [], f = (hash(id) % 90) / 7;
  for (let i = 0; i <= aneis; i++) for (let j = 0; j <= lados; j++) {
    const q = i / aneis, a = (j / lados) * TAU, x = Math.cos(a) * q, z = Math.sin(a) * q;
    const giro = Math.sin(a + q * 9 + f) * 0.011 * q * (1 - q) * 4;
    pos.push(x * 0.276, 0.135 + 0.03 * (1 - q * q) + giro + 0.006 * ruido(x * 3 + f, z * 3, f), z * 0.276);
    if (i < aneis && j < lados) { const k = i * (lados + 1) + j; idx.push(k, k + 1, k + lados + 1, k + 1, k + lados + 2, k + lados + 1); }
  }
  const s = new THREE.BufferGeometry();
  s.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  s.setIndex(idx); s.computeVertexNormals();
  const cs = (cores ?? ['#ffffff']).map(cor);
  pintar(s, (x, y, z) => misturar(cs[0], cs[1] ?? cs[0], 0.5 + ruido(x * 12, z * 12, f)));
  uvCaixa(s, 1.6);
  s.setAttribute('aRev', new THREE.BufferAttribute(new Float32Array(s.attributes.position.count), 1));
  return s;
});

/** Cúpula que sustenta os grãos: o pote parece cheio sem precisar de milhares de pedaços. */
const geoCupula = (id, base) => guardar(`cupula/${id}`, () => {
  const g = new THREE.SphereGeometry(1, 30, 10, 0, TAU, 0, Math.PI / 2).scale(0.272, 0.085, 0.272).translate(0, 0.128, 0);
  const c = base.attributes.color, media = [0, 0, 0];
  for (let i = 0; i < c.count; i++) { media[0] += c.getX(i); media[1] += c.getY(i); media[2] += c.getZ(i); }
  const m = media.map((v) => (v / c.count) * 0.62);
  return uvCaixa(pintar(g, () => m), 5);
});

const geoRalado = (i) => guardar(`ralado/${i}`, () => {
  const r = sorteio(90 + i), n = 6, c = r.entre(0.06, 0.1), cv = r.entre(-3, 3);
  const pts = Array.from({ length: n }, (_, k) => { const t = (k / (n - 1) - 0.5) * c; return new THREE.Vector3(t, cv * t * t * 0.6, cv * t * t); });
  const g = tubo(pts, () => [0.0062, 0.0042], 5);
  g.deleteAttribute('aRev');
  return uvCaixa(pintar(g, i % 2 ? '#f9e9b8' : '#fdf3d2'), 6);
});
const RALADO = { mat: 'umido', n: 999, raio: 0.02, variantes: 4, geo: (r, i) => geoRalado(i).clone(), escala: [0.8, 1.2], esp: 0.01, inclina: 0.6 };

/** Os ingredientes do sabor, em potes e montinhos, em volta da tábua. */
export class Bancada {
  constructor({ sabor, materiais, leve = false }) {
    this.raiz = new THREE.Group();
    this.raiz.position.y = BALCAO;
    this.materiais = materiais; this.leve = leve;
    this.soltar = [];
    this.porcoes = [];
    this.k = sabor.tipo === 'esfiha' ? 1.3 : 1.08;
    const r = sorteio(hash(sabor.id) ^ 0x5eed);
    const ids = [...new Set(sabor.receita.map((c) => c.id))];
    // sabor com pouca coisa repete porções: a bancada nunca fica vazia
    const total = Math.min(LUGARES.length, Math.max(ids.length, 5));
    LUGARES.slice(0, total).forEach(([x, z], i) => {
      const id = ids[i % ids.length];
      this.#porcao(id, x + r.entre(-0.03, 0.03), z + r.entre(-0.03, 0.03), r);
    });
  }

  #porcao(id, x, z, r) {
    const def = INGREDIENTES[id], grupo = new THREE.Group();
    grupo.position.set(x, 0, z); grupo.rotation.y = r() * TAU;
    this.raiz.add(grupo);
    const graos = def.queijo ? RALADO : def.tipo === 'pecas' ? def : (def.extra ?? []).find((e) => e.n > 1000);
    if (graos && graos.n <= 150) this.#monte(grupo, id, graos, r);
    else {
      this.#pote(grupo);
      if (graos) this.#graos(grupo, id, graos, r); else this.#creme(grupo, id, def);
    }
    this.porcoes.push({ id, grupo, x, z, r: graos && graos.n <= 150 ? R_MONTE : R_POTE, pulo: 9 });
  }

  #malha(grupo, geo, mat, sombra = true) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = sombra; m.receiveShadow = true;
    grupo.add(m); this.soltar.push(mat);
    return m;
  }
  #pote(grupo) {
    this.#malha(grupo, geoPote(), new THREE.MeshStandardMaterial({ color: '#2a2421', roughness: 0.42, side: THREE.DoubleSide }));
  }
  #creme(grupo, id, def) {
    const cores = def.tipo === 'fio' ? def.cores : null;
    const mat = this.materiais.criar(def.mat, { ...(def.color && { color: def.color }), ...def.aspecto, normal: 0.3 });
    this.#malha(grupo, geoCreme(id, cores), mat, false);
  }

  #variante(id, def, i) { return guardar(`${id}/${i}`, () => def.geo(sorteio(hash(`bancada/${id}/${i}`)), i)); }

  /** Uma malha por variante; `lugar(i)` diz posição, giro e tamanho de cada pedaço. */
  #espalhar(grupo, id, def, n, r, lugar, sombra = true) {
    const nv = Math.min(def.variantes, this.leve ? 2 : 4), baldes = Array.from({ length: nv }, () => []);
    for (let i = 0; i < n; i++) { const v = i % nv; baldes[v].push(lugar(this.#variante(id, def, v), i)); }
    const mat = this.materiais.criar(def.mat);
    this.soltar.push(mat);
    baldes.forEach((itens, v) => {
      if (!itens.length) return;
      const malha = new THREE.InstancedMesh(this.#variante(id, def, v), mat, itens.length);
      itens.forEach((it, i) => {
        malha.setMatrixAt(i, M.compose(P.set(it.x, it.y, it.z), it.q, E.setScalar(it.s)));
        if (def.cores) malha.setColorAt(i, new THREE.Color(def.cores[Math.floor(r() * def.cores.length)]));
      });
      malha.castShadow = sombra; malha.receiveShadow = true;
      grupo.add(malha); this.soltar.push(malha);
    });
  }

  #graos(grupo, id, def, r) {
    const base = this.#variante(id, def, 0);
    this.#malha(grupo, geoCupula(id, base), this.materiais.criar('umido'), false);
    const n = Math.round(clamp(9 / (def.raio * 1.4), 150, 400) * (this.leve ? 0.5 : 1));
    this.#espalhar(grupo, id, def, n, r, () => {
      const q = Math.sqrt(r()) * 0.985, a = r() * TAU, alto = Math.sqrt(1 - q * q);
      const x = Math.cos(a) * q, z = Math.sin(a) * q;
      const giro = new THREE.Quaternion().setFromUnitVectors(CIMA, P.set(x * 0.4, 1, z * 0.4).normalize());
      giro.multiply(Q2.setFromAxisAngle(CIMA, r() * TAU)).multiply(Q.setFromAxisAngle(E.set(1, 0, 0), r.entre(-1, 1) * def.inclina));
      return { x: x * 0.268, y: 0.13 + 0.085 * alto + r() * 0.012, z: z * 0.268, q: giro, s: this.k * r.entre(...def.escala) };
    }, false);
  }

  /** Pedaços grandes: montinho que respeita o que já caiu. */
  #monte(grupo, id, def, r) {
    const { k } = this, rp = def.raio * k;
    const cabe = Math.max(0.02, R_MONTE - rp * 0.9);
    const n = Math.round(clamp((0.42 / rp) ** 1.35, 2, this.leve ? 22 : 40));
    const feitos = [];
    this.#espalhar(grupo, id, def, def.arranjo === 'centro' ? 1 : n, r, (geo) => {
      const q = def.arranjo === 'centro' ? 0 : Math.sqrt(r()) * cabe, a = r() * TAU, x = Math.cos(a) * q, z = Math.sin(a) * q;
      const s = k * r.entre(...def.escala), bb = geo.boundingBox;
      let y = 0;
      for (const f of feitos) if (Math.hypot(f.x - x, f.z - z) < rp * 1.15) y = Math.max(y, f.topo);
      feitos.push({ x, z, topo: y + def.esp * k * 0.8 });
      const b = r() * TAU, giro = new THREE.Quaternion().setFromAxisAngle(E.set(Math.cos(b), 0, Math.sin(b)), (y > 0 ? 0.32 : 0.05) * r());
      giro.multiply(Q2.setFromAxisAngle(CIMA, r() * TAU));
      return { x, y: y - bb.min.y * s, z, q: giro, s };
    });
  }

  /** O ingrediente que está caindo na pizza dá um pulinho na bancada. */
  saltar(id) { for (const p of this.porcoes) if (p.id === id) p.pulo = 0; }
  atualizar(dt) {
    for (const p of this.porcoes) {
      if (p.pulo > 1) continue;
      p.pulo += dt / 0.55;
      p.grupo.position.y = p.pulo < 1 ? 0.13 * Math.sin(Math.PI * p.pulo) : 0;
    }
  }

  liberar() {
    this.raiz.removeFromParent();
    for (const d of this.soltar) d.dispose();
    this.soltar.length = 0;
  }
}
