import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

/* ───────── números ───────── */
export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const passo = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Gerador com semente: a mesma receita monta sempre a mesma pizza. */
export function sorteio(semente) {
  let a = semente >>> 0;
  const r = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.entre = (min, max) => min + (max - min) * r();
  r.escolha = (lista) => lista[Math.floor(r() * lista.length)];
  return r;
}

export function hash(texto) {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 16777619);
  return h >>> 0;
}

/* ───────── ruído de gradiente 3D, saída em [-1, 1] ───────── */
const P = new Uint8Array(512);
{
  const r = sorteio(1977);
  const base = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [base[i], base[j]] = [base[j], base[i]];
  }
  for (let i = 0; i < 512; i++) P[i] = base[i & 255];
}
const suave = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const grad = (h, x, y, z) => {
  const u = (h & 8) === 0 ? x : y;
  const v = (h & 12) === 0 ? y : (h & 13) === 12 ? x : z;
  return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
};
export function ruido(x, y = 0, z = 0) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  x -= X; y -= Y; z -= Z;
  const xi = X & 255, yi = Y & 255, zi = Z & 255;
  const u = suave(x), v = suave(y), w = suave(z);
  const A = P[xi] + yi, B = P[xi + 1] + yi;
  const AA = P[A] + zi, AB = P[A + 1] + zi, BA = P[B] + zi, BB = P[B + 1] + zi;
  return lerp(
    lerp(lerp(grad(P[AA], x, y, z), grad(P[BA], x - 1, y, z), u),
      lerp(grad(P[AB], x, y - 1, z), grad(P[BB], x - 1, y - 1, z), u), v),
    lerp(lerp(grad(P[AA + 1], x, y, z - 1), grad(P[BA + 1], x - 1, y, z - 1), u),
      lerp(grad(P[AB + 1], x, y - 1, z - 1), grad(P[BB + 1], x - 1, y - 1, z - 1), u), v), w);
}
export const fractal = (x, y, z, n = 3) => {
  let s = 0, a = 0.5;
  for (let i = 0; i < n; i++) {
    s += a * ruido(x, y, z);
    x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; z = z * 2.03 + 1.3; a *= 0.5;
  }
  return s;
};

/* ───────── cor ───────── */
const cacheCor = new Map();
/** '#rrggbb' → [r, g, b] linear. */
export function cor(hex) {
  let c = cacheCor.get(hex);
  if (!c) cacheCor.set(hex, (c = new THREE.Color(hex).toArray()));
  return c;
}
export const misturar = (a, b, t) => {
  const k = clamp(t);
  return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
};

/* ───────── geometria ───────── */
/** Preenche a cor de cada vértice. `f` recebe (x, y, z, nx, ny, nz) ou é um '#hex'. */
export function pintar(geo, f) {
  const p = geo.attributes.position, n = geo.attributes.normal;
  const c = new Float32Array(p.count * 3);
  const fixa = typeof f === 'string' ? cor(f) : null;
  for (let i = 0; i < p.count; i++) {
    c.set(fixa ?? f(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)), i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return geo;
}

/** UV por projeção em caixa, para o grão fino funcionar em qualquer forma. */
export function uvCaixa(geo, escala = 4) {
  const p = geo.attributes.position, n = geo.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const [a, b] = ay >= ax && ay >= az ? [x, z] : ax >= az ? [z, y] : [x, y];
    uv[i * 2] = a * escala;
    uv[i * 2 + 1] = b * escala;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

/** Junta vértices repetidos para a deformação não abrir frestas. */
export function soldar(geo) {
  const g = geo.clone();
  for (const nome of Object.keys(g.attributes)) if (nome !== 'position') g.deleteAttribute(nome);
  const s = mergeVertices(g, 1e-5);
  s.computeVertexNormals();
  return s;
}

/** Empurra cada vértice no sentido da normal. */
export function amassar(geo, forca, freq, semente = 0, oitavas = 2) {
  const p = geo.attributes.position, n = geo.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const d = fractal(x * freq + semente, y * freq + semente * 1.7, z * freq - semente, oitavas) * 2 * forca;
    p.setXYZ(i, x + n.getX(i) * d, y + n.getY(i) * d, z + n.getZ(i) * d);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Move cada vértice com uma função (x, y, z) → [x, y, z]. */
export function dobrar(geo, f) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...f(p.getX(i), p.getY(i), p.getZ(i)));
  geo.computeVertexNormals();
  return geo;
}

export const bola = (raio, detalhe = 3) => soldar(new THREE.IcosahedronGeometry(raio, detalhe));

/** Caixa de cantos arredondados, com malha densa o bastante para deformar. */
export function caixa(lx, ly, lz, canto, seg = 4) {
  const g = soldar(new THREE.BoxGeometry(1, 1, 1, seg, seg, seg));
  const hx = lx / 2, hy = ly / 2, hz = lz / 2;
  return dobrar(g, (x, y, z) => {
    let px = x * lx, py = y * ly, pz = z * lz;
    const cx = clamp(px, -hx + canto, hx - canto);
    const cy = clamp(py, -hy + canto, hy - canto);
    const cz = clamp(pz, -hz + canto, hz - canto);
    const dx = px - cx, dy = py - cy, dz = pz - cz;
    const d = Math.hypot(dx, dy, dz);
    if (d > 1e-6) { px = cx + dx / d * canto; py = cy + dy / d * canto; pz = cz + dz / d * canto; }
    return [px, py, pz];
  });
}

/**
 * Tubo por uma lista de pontos, com seção elíptica (largura x altura) variável.
 * `raio(t)` devolve [largura, altura]. Guarda `aRev` (0 no início, 1 no fim).
 */
export function tubo(pontos, raio, lados = 8, revIni = 0, revFim = 1) {
  const n = pontos.length;
  const pos = [], nor = [], rev = [], idx = [];
  const T = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3();
  const cima = new THREE.Vector3(0, 1, 0), lado = new THREE.Vector3(1, 0, 0);
  for (let i = 0; i < n; i++) {
    const a = pontos[Math.max(0, i - 1)], b = pontos[Math.min(n - 1, i + 1)], c = pontos[i];
    T.subVectors(b, a).normalize();
    B.crossVectors(T, Math.abs(T.y) > 0.95 ? lado : cima).normalize();
    N.crossVectors(B, T);
    const t = i / (n - 1);
    const [w, h] = raio(t, i);
    for (let k = 0; k <= lados; k++) {
      const ang = (k / lados) * TAU, cs = Math.cos(ang), sn = Math.sin(ang);
      pos.push(c.x + B.x * cs * w + N.x * sn * h, c.y + B.y * cs * w + N.y * sn * h, c.z + B.z * cs * w + N.z * sn * h);
      nor.push(B.x * cs * h + N.x * sn * w, B.y * cs * h + N.y * sn * w, B.z * cs * h + N.z * sn * w);
      rev.push(lerp(revIni, revFim, t));
      if (i < n - 1 && k < lados) {
        const q = i * (lados + 1) + k;
        idx.push(q, q + lados + 1, q + 1, q + 1, q + lados + 1, q + lados + 2);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aRev', new THREE.Float32BufferAttribute(rev, 1));
  g.setIndex(idx);
  g.normalizeNormals();
  return g;
}

/** Junta geometrias mantendo só os atributos que todas têm. */
export function juntar(lista) {
  const comuns = Object.keys(lista[0].attributes).filter((k) => lista.every((g) => g.attributes[k]));
  const prontas = lista.map((g) => {
    const c = g.index ? g : mergeVertices(g);
    for (const k of Object.keys(c.attributes)) if (!comuns.includes(k)) c.deleteAttribute(k);
    return c;
  });
  return prontas.length === 1 ? prontas[0] : mergeGeometries(prontas);
}

export const mover = (geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) =>
  geo.applyMatrix4(new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s)));
