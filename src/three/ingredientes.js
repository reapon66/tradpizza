import * as THREE from 'three';
import {
  TAU, clamp, lerp, passo, ruido, fractal, sorteio, cor, misturar, pintar, uvCaixa, soldar, amassar, dobrar,
  bola, caixa, tubo, juntar, mover,
} from './util.js';

/* ───────────────────────── formas de apoio ───────────────────────── */
const CELULAS = ['calabresa', 'pepperoni', 'tomate', 'banana', 'morango', 'ovo', 'abobrinha', 'lombo', 'linguica', 'uva',
  'palmito', 'oreo', 'marshmallow', 'ferrero', 'carne', 'bacon'];
const uvCelula = (nome, x, z) => {
  const i = CELULAS.indexOf(nome);
  return [((i % 4) + (clamp(x, -1, 1) + 1.06) / 2.12) / 4, 1 - (Math.floor(i / 4) + (clamp(z, -1, 1) + 1.06) / 2.12) / 4];
};
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** Fatia: disco com textura do atlas em cima, borda e fundo. Coordenadas da textura seguem o contorno. */
function fatia({ r, esp, cel, lados = 26, aneis = 5, contorno = () => 1, dobra = () => 0, sx = 1, sz = 1, lateral = 0.8, setor = TAU, quina = 0.25 }) {
  const p = [], uv = [], c = [], idx = [];
  const fechado = setor >= TAU - 1e-6;
  const por = (ro, th, y, l) => {
    const k = contorno(th) * ro * r, x = Math.cos(th) * k * sx, z = Math.sin(th) * k * sz;
    p.push(x, y + dobra(x / r, z / r) * r, z);
    uv.push(...uvCelula(cel, Math.cos(th) * ro * 0.985, Math.sin(th) * ro * 0.985));
    c.push(l, l, l);
  };
  const linha = lados + 1;
  const camadas = [];
  for (let i = 0; i <= aneis; i++) camadas.push([i / aneis * (1 - quina * 0.12), esp / 2, 1]);
  camadas.push([1, esp / 2 - esp * quina, 0.95], [1, -esp / 2 + esp * quina, lateral], [0.96, -esp / 2, lateral], [0, -esp / 2, lateral]);
  for (const [ro, y, l] of camadas) for (let j = 0; j <= lados; j++) por(ro, (j / lados) * setor, y, l);
  for (let i = 0; i < camadas.length - 1; i++) {
    for (let j = 0; j < lados; j++) {
      const q = i * linha + j;
      idx.push(q, q + 1, q + linha, q + 1, q + linha + 1, q + linha);
    }
  }
  if (!fechado) {
    // tampa das faces do corte
    for (const [th, inv] of [[0, false], [setor, true]]) {
      const ini = p.length / 3;
      for (let i = 0; i <= 4; i++) { por(i / 4, th, esp / 2, lateral); por(i / 4, th, -esp / 2, lateral); }
      for (let i = 0; i < 4; i++) {
        const q = ini + i * 2;
        if (inv) idx.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); else idx.push(q, q + 2, q + 1, q + 2, q + 3, q + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // costura do disco fechado: iguala as normais da primeira e da última coluna
  if (fechado) {
    const n = g.attributes.normal;
    for (let i = 0; i < camadas.length; i++) {
      const u = i * linha, w = u + lados;
      const s = V(n.getX(u) + n.getX(w), n.getY(u) + n.getY(w), n.getZ(u) + n.getZ(w)).normalize();
      n.setXYZ(u, s.x, s.y, s.z); n.setXYZ(w, s.x, s.y, s.z);
    }
    for (let j = 0; j <= lados; j++) n.setXYZ(j, 0, 1, 0);
  }
  return g;
}

/** Pronta para os materiais sem textura: cor por vértice + UV do grão. */
const solida = (geo, cores, escala = 5) => uvCaixa(pintar(geo, cores), escala);

/** Cor que varia com o ruído entre várias tintas. */
const tinta = (lista, freq = 14, semente = 0) => {
  const cs = lista.map(cor);
  return (x, y, z) => {
    const t = clamp(0.5 + fractal(x * freq + semente, y * freq, z * freq, 3) * 1.5) * (cs.length - 1);
    const i = Math.min(cs.length - 2, Math.floor(t));
    return misturar(cs[i], cs[i + 1], t - i);
  };
};
/** Escurece a parte de cima, como quem passou pelo forno. */
const tostar = (f, hex, forca = 0.7, freq = 16, corte = 0.02) => {
  const q = cor(hex);
  return (x, y, z, nx, ny, nz) =>
    misturar(f(x, y, z), q, forca * passo(0.15, 0.8, ny) * passo(corte - 0.16, corte + 0.2, ruido(x * freq + 5, z * freq, y * 4)));
};

/** Lasca de carne: feixe de fibras. */
function lasca(r, { comp, fibras, grossura, cores, curva = 1.6 }) {
  const partes = [];
  const rumo = r() * TAU;
  for (let k = 0; k < fibras; k++) {
    const l = comp * r.entre(0.45, 1.05), a = rumo + r.entre(-0.9, 0.9) * (r() < 0.25 ? 2 : 1);
    const ox = r.entre(-1, 1) * comp * 0.24, oz = r.entre(-1, 1) * comp * 0.24, oy = r() ** 1.5 * grossura * 2.6;
    const cv = r.entre(-curva, curva), g = grossura * r.entre(0.6, 1.5), f = r() * 50, pts = [];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6 - 0.5, x = t * l, z = cv * t * t * l + ruido(t * 4, f) * l * 0.22;
      pts.push(V(ox + x * Math.cos(a) - z * Math.sin(a), oy + ruido(t * 3.4 + f, 3) * grossura * 2.4, oz + x * Math.sin(a) + z * Math.cos(a)));
    }
    partes.push(tubo(pts, (t) => { const e = (0.35 + 0.65 * Math.sin(Math.PI * lerp(0.08, 0.92, t)) ** 0.5) * (1 + 0.35 * ruido(t * 7, f)); return [g * 1.7 * e, g * 0.85 * e]; }, 6));
  }
  const g = juntar(partes);
  g.deleteAttribute('aRev');
  return solida(g, tinta(cores, 34, r() * 20), 8);
}

/** Grão irregular: farelo, amendoim, pistache... */
const farelo = (r, raio, forca, cores, achat = 0.75, det = 1) =>
  solida(mover(amassar(bola(raio, det), raio * forca, 1.1 / raio, r() * 90, 1), 0, 0, 0, 0, 0, 0, [1, achat, r.entre(0.7, 1)]), tinta(cores, 9 / raio * 0.2, r() * 9), 8);

const barra = (r, cobertura, recheio, waffer) => {
  // pedaço de barra com o corte aparecendo nas pontas
  const lx = r.entre(0.075, 0.12), g = caixa(lx, 0.036, 0.05, 0.007, 6);
  dobrar(g, (x, y, z) => [x + (Math.abs(x) > lx * 0.45 ? ruido(y * 60, z * 60, lx * 99) * 0.006 : 0), y, z * (1 - 0.22 * (y / 0.036 + 0.5))]);
  const cc = cor(cobertura), cr = cor(recheio), cw = cor(waffer);
  return solida(g, (x, y, z, nx) => {
    if (Math.abs(nx) < 0.6 || Math.abs(y) > 0.0135 || Math.abs(z) > 0.018) return cc;
    return Math.sin(y * 640) > 0.1 ? cw : cr;
  }, 6);
};

/** Fileira de lascas finas (coco, batata palha...). */
const palito = (r, comp, w, h, curva, lados = 4, seg = 4) => {
  const cz = r.entre(-curva, curva), cy = r.entre(0, curva);
  const pts = Array.from({ length: seg + 1 }, (_, i) => { const t = i / seg - 0.5; return V(t * comp, cy * (0.25 - t * t) * comp * 2, cz * (0.25 - t * t) * comp * 3); });
  const g = tubo(pts, (t) => { const e = 0.35 + 0.65 * Math.sin(Math.PI * clamp(t, 0.06, 0.94)) ** 0.4; return [w * e, h * e]; }, lados);
  g.deleteAttribute('aRev');
  return g;
};

const discoBiscoito = (r, setor = TAU) => {
  const e = r * 0.17;
  const de = (y) => mover(fatia({ r, esp: e, cel: 'oreo', lados: setor < TAU ? 18 : 32, aneis: 6, setor, quina: 0.3, lateral: 0.85 }), 0, y, 0);
  const creme = fatia({ r: r * 0.92, esp: e * 0.9, cel: 'marshmallow', lados: setor < TAU ? 18 : 32, aneis: 2, setor });
  const uvc = creme.attributes.uv;
  const [u, v] = uvCelula('marshmallow', 0.94, 0.94);
  for (let i = 0; i < uvc.count; i++) uvc.setXY(i, u, v);
  return juntar([de(e * 0.95), creme, mover(de(0), 0, -e * 0.95, 0)]);
};

const conchaOvo = (r) => {
  // meio ovo de chocolate: por fora ao leite, por dentro branco
  const fora = soldar(new THREE.SphereGeometry(1, 26, 12, 0, TAU, Math.PI / 2, Math.PI / 2));
  const dentro = soldar(new THREE.SphereGeometry(0.86, 26, 12, 0, TAU, Math.PI / 2, Math.PI / 2));
  dentro.index.array.reverse(); dentro.computeVertexNormals();
  const aro = soldar(new THREE.RingGeometry(0.86, 1, 26).rotateX(-Math.PI / 2));
  const forma = (g) => dobrar(g, (x, y, z) => [x * 0.092 * (1 - 0.13 * x), y * 0.062, z * 0.07 * (1 - 0.13 * x)]);
  const partes = [solida(forma(fora), '#6b3a1f'), solida(forma(dentro), '#f3e6cb'), solida(forma(aro), '#f0dfc0')];
  if (r) {
    const caps = soldar(new THREE.CapsuleGeometry(0.028, 0.045, 5, 14)).rotateZ(Math.PI / 2).translate(0.002, -0.012, 0);
    partes.push(solida(caps, (x) => cor(x > 0 ? '#f7a01d' : '#ffc94a')));
  }
  return juntar(partes);
};

const tartaruga = () => {
  const casco = dobrar(bola(0.062, 4), (x, y, z) => [x * 1.16, y > 0 ? y * 0.72 : y * 0.2, z]);
  const p = casco.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (y <= 0.003) continue;
    let d = 1;
    for (let k = -1; k < 6; k++) {
      const cx = k < 0 ? 0 : Math.cos(k * TAU / 6) * 0.045, cz = k < 0 ? 0 : Math.sin(k * TAU / 6) * 0.04;
      d = Math.min(d, Math.hypot(x - cx, z - cz));
    }
    p.setY(i, y + 0.006 * passo(0.024, 0.017, d));
  }
  casco.computeVertexNormals();
  const membro = (x, z, s, e = 1) => mover(bola(s, 2), x, 0.004, z, 0, 0, 0, [1.25 * e, 0.6, 1]);
  return solida(juntar([casco, membro(0.085, 0, 0.026), membro(0.047, 0.052, 0.02), membro(0.047, -0.052, 0.02),
    membro(-0.047, 0.052, 0.018), membro(-0.047, -0.052, 0.018), membro(-0.078, 0, 0.01)]), '#6d3c20');
};

/* ───────────────────────── biblioteca ─────────────────────────
 * manta  cobre a massa inteira
 * pecas  pedaços espalhados. n = quantidade na pizza inteira, raio = área ocupada
 * fio    fio de creme/molho. Padrões: riscos, grade, gotas
 * Medidas: 1 = raio da pizza (≈ 17,5 cm).
 */
const manta = (mat, op = {}) => ({ tipo: 'manta', mat, espessura: 0.02, alcance: 0.99, ...op });
const creme = (hex, op = {}) => manta('creme', { color: hex, espessura: 0.026, alcance: 1.0, ondas: 0.005, freq: 3.4, ...op });
const pecas = (mat, n, raio, geo, op = {}) => ({ tipo: 'pecas', mat, n, raio, geo, variantes: 3, afunda: 0.25, inclina: 0.18, esp: 0.02, escala: [0.88, 1.12], ...op });
const fio = (mat, largura, cores, op = {}) => ({ tipo: 'fio', mat, largura, altura: 0.6, cores, padrao: 'riscos', ...op });

const irregular = (r, forca, n = 3) => { const f = r() * 60; return (th) => 1 + forca * ruido(Math.cos(th) * n * 0.6 + f, Math.sin(th) * n * 0.6, f); };

const carne = (cores, op) => (r) => lasca(r, { comp: 0.15, fibras: 17, grossura: 0.0062, cores, ...op });
const cubo = (lado, canto, f, amassa = 0.006) => (r) =>
  solida(amassar(caixa(lado * r.entre(0.85, 1.15), lado * r.entre(0.7, 0.9), lado * r.entre(0.85, 1.15), canto, 5), amassa, 18, r() * 60), f(r));

export const INGREDIENTES = {
  /* bases salgadas */
  molho: manta('molho', { espessura: 0.012, alcance: 1.0, escalaUV: 1, irregular: 0.02 }),
  mussarela: manta('queijo', { espessura: 0.024, alcance: 0.955, irregular: 0.045, ondas: 0.012, freq: 7, queijo: true }),
  carnemoida: {
    ...manta('creme', { color: '#5b3a2b', espessura: 0.034, alcance: 0.98, irregular: 0.05, ondas: 0.016, freq: 9, aspecto: { roughness: 0.9, clearcoat: 0, envMapIntensity: 0.35 } }),
    extra: [
      pecas('umido', 2700, 0.021, (r) => farelo(r, 0.0195, 0.7, ['#6a4637', '#8f6551', '#a87d66', '#543429', '#7d5545'], 0.8, 2), { variantes: 6, esp: 0.012, inclina: 0.8, afunda: 0.2, escala: [0.6, 1.35] }),
      pecas('folha', 60, 0.014, (r) => solida(fatiaLisa(r, 0.011, 0.0016, 0.7, 8), '#4d6b22'), { inclina: 0.6, esp: 0.002, afunda: 0 }),
    ],
  },

  /* queijos */
  provolone: pecas('umido', 15, 0.09, (r) => solida(fatiaLisa(r, 0.088, 0.013, 0.4), tostar(tinta(['#f3cf7e', '#f8dc97', '#eec066'], 14, r() * 9), '#a8602a', 0.7, 26)), { afunda: 0.5, inclina: 0.08, esp: 0.012 }),
  prato: pecas('umido', 13, 0.09, (r) => solida(dobrar(caixa(0.15, 0.012, 0.13, 0.006, 8), (x, y, z) => [x, y + 0.02 * ruido(x * 12, z * 12, r() * 0.01) - 0.9 * (x * x + z * z), z]), tostar(tinta(['#f6b93d', '#fbc95a'], 12), '#a65a1e', 0.5)), { afunda: 0.45, inclina: 0.1, esp: 0.014 }),
  parmesao: pecas('seco', 240, 0.02, (r) => solida(palito(r, r.entre(0.028, 0.05), 0.0032, 0.0018, 0.5), '#fbeebf'), { afunda: 0, inclina: 0.6, esp: 0.004 }),
  gorgonzola: pecas('umido', 46, 0.036, (r) => farelo(r, 0.028, 0.5, ['#f7f0da', '#f3ead0', '#eee5c8', '#5d7a78', '#33525a'], 0.8, 3), { variantes: 4, esp: 0.03 }),
  coalho: pecas('umido', 19, 0.056, cubo(0.082, 0.01, () => tostar(tinta(['#fbeec4', '#f6e0a2'], 12), '#8a4b1c', 0.95, 24, -0.02), 0.003), { afunda: 0.15, esp: 0.055, inclina: 0.22 }),
  colonial: pecas('umido', 30, 0.045, cubo(0.064, 0.014, () => tostar(tinta(['#fbeab4', '#f4d88c'], 12), '#c07a34', 0.5), 0.007), { afunda: 0.35, esp: 0.035 }),
  brie: pecas('umido', 8, 0.13, (r) => {
    const g = caixa(0.27, 0.04, 0.17, 0.014, 12);
    dobrar(g, (x, y, z) => [x, y + 0.006 * ruido(x * 16, z * 16, r() * 0.01), z * lerp(0.35, 1.15, x / 0.27 + 0.5)]);
    const casca = cor('#ffffff'), f = tostar(tinta(['#ffedb4', '#fff3cc'], 12), '#c06a28', 0.75, 15, 0.06);
    return solida(g, (x, y, z, nx, ny, nz) => (x > 0.115 || Math.abs(ny) < 0.35 || Math.abs(z) > 0.085 * lerp(0.35, 1.15, x / 0.27 + 0.5) * 0.8 ? casca : f(x, y, z, nx, ny, nz)));
  }, { arranjo: 'raios', raioArranjo: 0.48, inclina: 0.05, esp: 0.036, afunda: 0.12 }),
  burrata: pecas('umido', 1, 0.25, () => {
    const g = dobrar(bola(0.215, 5), (x, y, z) => {
      const l = 1 + 0.05 * ruido(x * 7, y * 7, z * 7) + (y > 0.1 ? 0.12 * Math.sin(Math.atan2(z, x) * 7) * (y - 0.1) : 0);
      const furo = 0.05 * passo(0.07, 0, Math.hypot(x, z)) * (y > 0 ? 1 : 0);
      return [x * l * 1.05, (y > 0 ? y * 0.82 : y * 0.55) - furo, z * l * 1.05];
    });
    return solida(g, tinta(['#fffdf6', '#fbf4e2'], 6), 4);
  }, { arranjo: 'centro', variantes: 1, afunda: 0.12, inclina: 0, esp: 0.29, escala: [1, 1] }),
  catupiry: fio('fio', 0.034, ['#fff3d2', '#fffaea', '#fbe8b8'], { tosta: '#b9652a', altura: 0.4 }),
  creamcheese: fio('fio', 0.036, ['#fffaf0', '#fff6e6'], { tosta: '#8a4218', altura: 0.45 }),
  cheddar: fio('fio', 0.03, ['#f79a12', '#ffb02e', '#f08a0a'], { tosta: '#c55f0c' }),

  /* carnes */
  presunto: pecas('fatia', 74, 0.05, (r) => fatia({ r: 0.062, esp: 0.007, cel: 'lombo', lados: 14, aneis: 3, sx: r.entre(0.9, 1.2), sz: r.entre(0.28, 0.5), contorno: irregular(r, 0.4), dobra: (x, z) => 0.24 * ruido(x * 2.6 + r() * 0.01, z * 3, 4) + 0.1 * x * x }), { variantes: 4, inclina: 0.35, esp: 0.012, afunda: 0.15 }),
  calabresa: pecas('fatia', 37, 0.094, (r) => fatia({ r: 0.106, esp: 0.016, cel: 'calabresa', contorno: irregular(r, 0.07), dobra: (() => { const a = r() * TAU, k = r.entre(0.08, 0.2); return (x, z) => k * (x * Math.cos(a) + z * Math.sin(a)) ** 2 + 0.03 * ruido(x * 2, z * 2, a); })() }), { variantes: 4, inclina: 0.14, esp: 0.016, afunda: 0.2 }),
  pepperoni: pecas('fatia', 25, 0.104, (r) => fatia({ r: 0.108, esp: 0.012, cel: 'pepperoni', lados: 30, contorno: irregular(r, 0.05), dobra: (x, z) => 0.24 * Math.max(0, x * x + z * z - 0.3) + 0.03 * ruido(x * 2, z * 2, 7) }), { inclina: 0.07, esp: 0.014, afunda: 0.3 }),
  bacon: pecas('fatia', 62, 0.05, (r) => {
    const l = r.entre(0.055, 0.082), f = r() * 40;
    return fatia({ r: l, esp: 0.013, cel: 'bacon', lados: 16, aneis: 3, sx: 1, sz: r.entre(0.42, 0.6), contorno: (th) => Math.min(1 / Math.max(Math.abs(Math.cos(th)), Math.abs(Math.sin(th))), 1.24) * 0.86 * (1 + 0.09 * ruido(th * 3, f)), dobra: (x) => 0.15 * Math.sin(x * 4.4 + f) });
  }, { variantes: 5, inclina: 0.4, esp: 0.016, afunda: 0.1 }),
  lombo: pecas('fatia', 19, 0.115, (r) => {
    const f = r() * 40;
    return fatia({ r: 0.145, esp: 0.008, cel: 'lombo', lados: 26, aneis: 7, sz: 0.8, contorno: irregular(r, 0.14), dobra: (x, z) => 0.2 * Math.sin(x * 3.4 + f) * (0.5 + 0.5 * z) + 0.16 * ruido(x * 2.2, z * 2.2, f) });
  }, { variantes: 4, inclina: 0.2, esp: 0.02, afunda: 0.1 }),
  frango: pecas('umido', 84, 0.056, carne(['#c98f4c', '#f3d6a0', '#e2b06a', '#fbe8c4', '#d59e58']), { variantes: 5, inclina: 0.3, esp: 0.026 }),
  costela: pecas('umido', 104, 0.056, carne(['#2f150c', '#5a2c18', '#8a5130', '#43200f', '#a0673f'], { fibras: 24, comp: 0.17, grossura: 0.0054, curva: 1 }), { variantes: 5, inclina: 0.3, esp: 0.028 }),
  carneseca: pecas('umido', 100, 0.054, carne(['#4a1412', '#7d2c25', '#b0594a', '#5e1c18'], { fibras: 24, comp: 0.16, grossura: 0.0052, curva: 1 }), { variantes: 5, inclina: 0.3, esp: 0.026 }),
  file: pecas('umido', 44, 0.052, (r) => solida(amassar(caixa(r.entre(0.07, 0.1), 0.045, r.entre(0.045, 0.065), 0.014, 5), 0.012, 20, r() * 60), tostar(tinta(['#6d3a25', '#8c5236', '#7a4530'], 24, r() * 9), '#2c140c', 0.9, 30, -0.05)), { variantes: 5, esp: 0.036, inclina: 0.3 }),
  strogcarne: pecas('brilho', 50, 0.054, (r) => solida(amassar(caixa(r.entre(0.08, 0.11), 0.04, 0.046, 0.016, 5), 0.012, 18, r() * 60), tinta(['#7d4b2f', '#a8744c', '#c4946a'], 20, r() * 9)), { variantes: 5, esp: 0.034, inclina: 0.3 }),
  strogfrango: pecas('brilho', 50, 0.054, (r) => solida(amassar(caixa(r.entre(0.07, 0.1), 0.042, 0.05, 0.016, 5), 0.012, 18, r() * 60), tinta(['#e0813c', '#eea163', '#f4bd85'], 20, r() * 9)), { variantes: 5, esp: 0.034, inclina: 0.3 }),
  camarao: pecas('brilho', 34, 0.062, (r) => {
    const pts = Array.from({ length: 15 }, (_, i) => { const t = i / 14, a = -0.5 + t * 4.3; const R = lerp(0.046, 0.03, t); return V(Math.cos(a) * R, 0.004, Math.sin(a) * R); });
    const corpo = tubo(pts, (t) => { const g = 0.019 * (t < 0.1 ? lerp(0.5, 1, t / 0.1) : lerp(1, 0.28, passo(0.35, 1, t))) * (1 + 0.09 * Math.sin(t * 40)); return [g, g * 0.95]; }, 9);
    const f = pts.at(-1), leque = [-0.5, 0.5].map((d) => mover(bola(0.013, 1), f.x + 0.012 * Math.cos(2.4 + d), 0.004, f.z + 0.012 * Math.sin(5.6 + d), 0, d * 1.4, 0, [1.3, 0.28, 0.55]));
    corpo.deleteAttribute('aRev');
    const g = juntar([corpo, ...leque]);
    const a = cor('#f58a52'), b = cor('#ffd9bd');
    return solida(g, (x, y, z) => misturar(b, a, 0.5 + 0.5 * Math.sin(Math.atan2(z, x) * 9 + r() * 0.02) * 0.9));
  }, { inclina: 0.25, esp: 0.03 }),
  atum: pecas('umido', 82, 0.05, carne(['#c99b78', '#dcb794', '#b58363', '#e6c8a8'], { comp: 0.075, fibras: 11, grossura: 0.0115 }), { variantes: 5, inclina: 0.35, esp: 0.026 }),
  linguica: pecas('fatia', 50, 0.052, (r) => {
    const g = amassar(bola(r.entre(0.04, 0.052), 3), 0.016, 26, r() * 80);
    mover(g, 0, 0, 0, 0, 0, 0, [1.15, 0.7, 0.95]);
    pintar(g, tinta(['#c9a49a', '#ffffff', '#8f6a60'], 30, r() * 9));
    const p = g.attributes.position, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) uv.set(uvCelula('linguica', p.getX(i) * 13, p.getZ(i) * 13 + p.getY(i) * 6), i * 2);
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return g;
  }, { variantes: 5, esp: 0.036 }),

  /* hortifrúti */
  tomate: pecas('fatia', 9, 0.155, (r) => fatia({ r: 0.158, esp: 0.018, cel: 'tomate', lados: 34, contorno: irregular(r, 0.04), dobra: (x, z) => 0.04 * ruido(x * 1.6, z * 1.6, r() * 0.01 + 2) }), { inclina: 0.07, esp: 0.018, afunda: 0.3 }),
  cebola: pecas('umido', 40, 0.08, (r) => {
    const R = r.entre(0.07, 0.125), arco = r.entre(3, 6.1), f = r() * 40;
    const pts = Array.from({ length: 19 }, (_, i) => { const a = (i / 18) * arco; const q = R * (1 + 0.1 * ruido(a * 1.3, f)); return V(Math.cos(a) * q - R * 0.35, 0.007 * ruido(a * 1.7, f, 3), Math.sin(a) * q * 0.88 - R * 0.4); });
    const g = tubo(pts, (t) => { const e = Math.sin(Math.PI * clamp(t, 0.04, 0.96)) ** 0.35; return [0.0098 * e, 0.0105 * e]; }, 7);
    g.deleteAttribute('aRev');
    return solida(g, tinta(['#fdf6e6', '#f2e4c6', '#fbf3e4'], 12, f));
  }, { variantes: 5, inclina: 0.16, esp: 0.012, afunda: 0.1 }),
  azeitona: pecas('brilho', 10, 0.055, (r) => {
    const g = dobrar(bola(0.044, 3), (x, y, z) => { const fu = passo(0.012, 0.004, Math.hypot(y, z)) * (x > 0 ? 1 : 0); return [x * 1.26 - fu * 0.016, y * 0.95, z * 0.95]; });
    const e = cor('#180b10');
    const f = tinta(['#3b1a26', '#54283a', '#2c121b'], 16, r() * 9);
    return solida(g, (x, y, z) => (x > 0.036 && Math.hypot(y, z) < 0.012 ? e : f(x, y, z)));
  }, { variantes: 2, afunda: 0.32, inclina: 0.35, esp: 0.05 }),
  oregano: pecas('folha', 420, 0.012, (r) => solida(fatiaLisa(r, 0.0075, 0.0012, 0.5, 6), r.escolha(['#5f6a2a', '#4a5520', '#7a7a3a'])), { variantes: 4, inclina: 0.9, esp: 0.001, afunda: 0, escala: [0.6, 1.5] }),
  cheiroverde: pecas('folha', 130, 0.022, (r) => solida(fatiaLisa(r, 0.018, 0.0016, 0.8, 9, 0.5), r.escolha(['#2f6b22', '#3f8529', '#25561a'])), { variantes: 5, inclina: 0.7, esp: 0.002, afunda: 0, escala: [0.6, 1.4] }),
  ovo: pecas('fatia', 9, 0.105, (r) => fatia({ r: 0.106, esp: 0.018, cel: 'ovo', lados: 28, sz: 0.86, contorno: irregular(r, 0.04) }), { inclina: 0.12, esp: 0.018, afunda: 0.15 }),
  milho: pecas('brilho', 149, 0.026, (r) => solida(dobrar(bola(0.0225, 2), (x, y, z) => [x * 1.12, y * 0.78, z * lerp(0.7, 1.12, x / 0.045 + 0.5)]), (x) => misturar(cor('#ffe9a0'), cor(r.escolha(['#ffc61c', '#ffbb0a'])), passo(-0.022, -0.012, x))), { inclina: 0.6, esp: 0.026 }),
  ervilha: pecas('brilho', 64, 0.026, (r) => solida(amassar(bola(0.0225, 2), 0.0016, 60, r() * 50), tinta(['#6f9a2e', '#86b03c'], 20)), { variantes: 2, esp: 0.03 }),
  palmito: pecas('fatia', 40, 0.055, (r) => fatia({ r: r.entre(0.042, 0.06), esp: 0.032, cel: 'palmito', lados: 18, aneis: 3, contorno: irregular(r, 0.08), lateral: 0.95, setor: r() > 0.55 ? Math.PI : TAU }), { variantes: 5, inclina: 0.3, esp: 0.03 }),
  pimenta: pecas('brilho', 62, 0.028, (r) => {
    const pts = Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * r.entre(3.6, 3.7) * 1.2; return V(Math.cos(a) * 0.019, 0, Math.sin(a) * 0.019); });
    const g = tubo(pts, () => [0.0055, 0.007], 6); g.deleteAttribute('aRev');
    return solida(g, r.escolha(['#d3180f', '#e0301a']));
  }, { inclina: 0.45, esp: 0.012 }),
  biquinho: pecas('brilho', 24, 0.036, (r) => solida(dobrar(bola(0.03, 3), (x, y, z) => { const t = clamp(x / 0.06 + 0.5); const k = lerp(1.05, 0.16, passo(0.45, 1, t)); return [x * 1.5, y * k * 0.95, z * k * 0.95]; }), tinta(['#e01b12', '#c9120d'], 14, r() * 9)), { variantes: 2, inclina: 0.35, esp: 0.036 }),
  manjericao: pecas('folha', 13, 0.09, (r) => {
    const g = soldar(new THREE.PlaneGeometry(1, 1, 14, 8).rotateX(-Math.PI / 2));
    const f = r() * 40, k = r.entre(0.3, 0.7);
    dobrar(g, (x, y, z) => { const t = x + 0.5, w = Math.sin(Math.PI * t ** 0.8) ** 0.75 * 0.58; const zz = z * w; return [x * 0.19, 0.19 * (Math.abs(zz) * k - 0.3 * x * x + 0.05 * ruido(x * 5, zz * 7, f)), zz * 0.19]; });
    return solida(g, (x, y, z) => misturar(cor('#2f7a26'), cor('#174a14'), passo(-0.02, 0.05, ruido(x * 14, z * 14, f)) * 0.8 + (Math.abs(z) < 0.003 ? -0.4 : 0)));
  }, { variantes: 4, inclina: 0.25, esp: 0.012, afunda: 0 }),
  abobrinha: pecas('fatia', 21, 0.108, (r) => fatia({ r: 0.112, esp: 0.012, cel: 'abobrinha', lados: 28, contorno: irregular(r, 0.05), dobra: (x, z) => 0.09 * ruido(x * 1.8, z * 1.8, r() * 0.01 + 3) }), { inclina: 0.13, esp: 0.012 }),
  brocolis: pecas('seco', 25, 0.075, (r) => {
    const partes = [solida(tuboReto(0.055, 0.015, 0.02), tinta(['#a9c46a', '#8fb04e'], 14))];
    partes[0].translate(0, -0.012, 0);
    for (let k = 0; k < 11; k++) {
      const a = k * 2.4, d = 0.0125 * Math.sqrt(k) * 1.05;
      partes.push(solida(mover(amassar(bola(0.02, 3), 0.0068, 95, k * 7 + r() * 50, 2), Math.cos(a) * d, 0.026 - d * 0.4, Math.sin(a) * d), tostar(tinta(['#2c5a1c', '#4b8a2c', '#1f4414'], 60, k), '#2a2410', 0.35, 20)));
    }
    return juntar(partes);
  }, { variantes: 3, inclina: 0.55, esp: 0.06, afunda: 0.2, escala: [0.9, 1.35] }),
  batatapalha: pecas('umido', 620, 0.03, (r) => solida(palito(r, r.entre(0.09, 0.16), 0.0042, 0.0042, 0.45), r.escolha(['#f3c65a', '#e8b142', '#f8d57c'])), { variantes: 6, inclina: 0.5, esp: 0.007, afunda: 0 }),
  fritas: pecas('umido', 48, 0.065, (r) => solida(dobrar(caixa(r.entre(0.15, 0.22), 0.03, 0.03, 0.006, 7), (x, y, z) => [x, y - 0.8 * x * x * r.entre(0.95, 1), z + 0.5 * x * x]), tostar(tinta(['#f5cd6a', '#eebb4c'], 20, r() * 9), '#b96f20', 0.6, 30)), { variantes: 4, inclina: 0.22, esp: 0.028, afunda: 0.1 }),
  doritos: pecas('seco', 24, 0.1, (r) => {
    const g = soldar(new THREE.PlaneGeometry(1, 1, 12, 12).rotateX(-Math.PI / 2)), f = r() * 40;
    const cima = dobrar(g, (x, y, z) => { const t = z + 0.5, xx = x * t; return [xx * 0.2, 0.2 * (0.55 * xx * xx - 0.12 * t + 0.05 * ruido(xx * 5, t * 5, f)) + 0.02, (t - 0.6) * 0.18]; });
    const g2 = cima.clone(); g2.index.array.reverse(); g2.translate(0, -0.006, 0); g2.computeVertexNormals();
    const f2 = tinta(['#f0821a', '#f9a035', '#d9640e', '#f4902a'], 40, f);
    return solida(juntar([cima, g2]), f2);
  }, { variantes: 4, inclina: 0.5, esp: 0.022, afunda: 0 }),
  ruffles: pecas('seco', 26, 0.105, (r) => {
    const f = r() * 40, faz = (y) => fatiaPlana(0.125, 30, 9, (x, z) => 0.05 * Math.sin(x * 20) + 0.34 * x * x - 0.16 * z * z + 0.06 * ruido(x * 2, z * 2, f), y, irregular(r, 0.07));
    const baixo = faz(-0.005); baixo.index.array.reverse(); baixo.computeVertexNormals();
    return solida(juntar([faz(0), baixo]), tostar(tinta(['#f6d06c', '#fbe08e', '#eec052'], 14, f), '#c98a30', 0.4));
  }, { variantes: 4, inclina: 0.4, esp: 0.02, afunda: 0 }),
  gergelim: pecas('umido', 220, 0.012, () => solida(dobrar(bola(0.0085, 1), (x, y, z) => [x * 1.4, y * 0.55, z * lerp(1, 0.4, x / 0.017 + 0.5)]), '#f6e6bd'), { variantes: 1, inclina: 0.5, esp: 0.004, afunda: 0 }),
  farofa: pecas('seco', 620, 0.014, (r) => farelo(r, 0.0105, 0.5, ['#d9a24a', '#f0c878', '#b97a2e']), { variantes: 4, esp: 0.008, afunda: 0, escala: [0.6, 1.5] }),

  /* molhos em fio */
  barbecue: fio('calda', 0.0165, ['#3a100a', '#4d170d'], {}),
  pesto: { ...fio('fio', 0.022, ['#3d5c17', '#567a22', '#2c4510'], { padrao: 'gotas' }), extra: [pecas('folha', 170, 0.016, (r) => solida(fatiaLisa(r, 0.013, 0.0016, 0.7, 8), r.escolha(['#2a4f12', '#3c6a1a'])), { inclina: 0.6, esp: 0.002, afunda: 0 })] },
  geleiaabacaxi: fio('calda', 0.03, ['#f0b62c', '#f8cc55'], { padrao: 'gotas' }),
  geleiapimenta: fio('calda', 0.02, ['#b81f0c', '#d63a16'], { padrao: 'gotas' }),

  /* bases doces */
  chocolate: creme('#5f2c14'), nutella: creme('#54250f'), avela: creme('#6f3a1b'),
  docedeleite: creme('#b56a24'), branco: creme('#ffedc0'), ninho: creme('#fff2d2'), cremepistache: creme('#98a53e'),
  mesclado: creme('#ffffff', { mat: 'mesclado' }),
  mousselimao: creme('#fff6cf', { mat: 'tostado', espessura: 0.04, ondas: 0.012 }),
  brancotostado: creme('#ffffff', { mat: 'tostado', espessura: 0.034, ondas: 0.012 }),

  /* fios doces */
  moussemaracuja: { ...fio('fio', 0.036, ['#f7c832', '#fbd95e'], { altura: 0.5, padrao: 'riscos', folga: 0.135 }), extra: [pecas('brilho', 120, 0.014, () => solida(mover(bola(0.0085, 1), 0, 0, 0, 0, 0, 0, [1.35, 0.6, 1]), '#241a14'), { variantes: 1, esp: 0.004, inclina: 0.3 })] },
  brancofio: fio('fio', 0.02, ['#fbf0d0', '#f6e4b6'], { tosta: '#b9722f' }),
  nutellafio: fio('calda', 0.018, ['#4a2411', '#5a2e17'], {}),
  pistachefio: fio('fio', 0.05, ['#93a03c', '#adb752', '#7f8d30'], { folga: 0.165, altura: 0.3 }),
  calda: fio('calda', 0.0105, ['#3b1b0d', '#482312'], {}),
  goiabada: fio('calda', 0.048, ['#8c140f', '#a92318'], { folga: 0.24, altura: 0.35 }),
  geleiamorango: fio('calda', 0.042, ['#8d0c16', '#b01722'], { folga: 0.26, altura: 0.4 }),

  /* doces */
  granulado: pecas('brilho', 3000, 0.016, (r) => solida(soldar(new THREE.CapsuleGeometry(0.0052, 0.026, 2, 6)).rotateZ(Math.PI / 2), r.escolha(['#5e3019', '#7a4424', '#452010'])), { variantes: 3, inclina: 0.45, esp: 0.0055, afunda: 0 }),
  coco: pecas('seco', 900, 0.02, (r) => solida(palito(r, r.entre(0.035, 0.06), 0.0046, 0.0022, 0.8, 4, 3), r.escolha(['#ffffff', '#fbf7ee'])), { variantes: 5, inclina: 0.6, esp: 0.004, afunda: 0 }),
  pacoca: {
    ...pecas('seco', 820, 0.016, (r) => farelo(r, 0.0125, 0.5, ['#c78a45', '#dfa961', '#b0763a']), { variantes: 4, esp: 0.007, afunda: 0, escala: [0.5, 1.7] }),
    extra: [pecas('seco', 20, 0.055, (r) => solida(amassar(caixa(0.07, 0.045, 0.06, 0.012, 5), 0.013, 34, r() * 60), tinta(['#cf9550', '#e2b06c', '#b9803f'], 60)), { esp: 0.04 })],
  },
  bombom: {
    ...pecas('umido', 28, 0.062, (r) => {
      const g = amassar(caixa(0.088, r.entre(0.045, 0.06), 0.074, 0.016, 7), 0.013, 16, r() * 60);
      const br = cor('#f8eccb'), re = cor('#7b4826'), wa = cor('#c08a55');
      return solida(g, (x, y, z, nx, ny) => (ny > 0.35 || (nx > 0.5 && y > 0.008) ? br : Math.sin(y * 420 + ruido(x * 40, z * 40) * 3) > 0.2 ? wa : re));
    }, { variantes: 5, esp: 0.05, inclina: 0.45 }),
    extra: [pecas('seco', 190, 0.018, (r) => farelo(r, 0.0125, 0.5, ['#f4e6c2', '#c9965e', '#8a5530']), { variantes: 4, esp: 0.008, afunda: 0 })],
  },
  oreo: {
    ...pecas('fatiaSeca', 14, 0.088, (r, i) => discoBiscoito(0.088, i === 0 ? TAU : i === 1 ? Math.PI : TAU * 0.68), { variantes: 3, esp: 0.05, inclina: 0.42, afunda: 0.3 }),
    extra: [pecas('seco', 280, 0.016, (r) => farelo(r, 0.0115, 0.6, ['#211512', '#33231d', '#f2ead8']), { variantes: 4, esp: 0.006, afunda: 0, escala: [0.5, 1.7] })],
  },
  minioreo: {
    ...pecas('fatiaSeca', 25, 0.062, (r, i) => discoBiscoito(0.057, i === 2 ? Math.PI : TAU), { variantes: 3, esp: 0.036, inclina: 0.5, afunda: 0.3 }),
    extra: [pecas('seco', 160, 0.015, (r) => farelo(r, 0.0105, 0.6, ['#211512', '#33231d']), { variantes: 3, esp: 0.006, afunda: 0, escala: [0.5, 1.6] })],
  },
  kitkat: pecas('umido', 40, 0.062, (r) => barra(r, '#6f3d20', '#8f5a35', '#dcb27a'), { variantes: 5, esp: 0.036, inclina: 0.4, afunda: 0.15 }),
  kitkatbranco: pecas('umido', 40, 0.062, (r) => barra(r, '#f6e8c4', '#eedcb0', '#d6a868'), { variantes: 5, esp: 0.036, inclina: 0.4, afunda: 0.15 }),
  mm: pecas('brilho', 74, 0.042, () => solida(mover(bola(0.037, 3), 0, 0, 0, 0, 0, 0, [1, 0.56, 1]), '#ffffff'), { variantes: 1, cores: ['#d3121f', '#f7c50d', '#0d62c9', '#17902f', '#f3650f', '#4a2614'], esp: 0.034, inclina: 0.45, escala: [0.94, 1.06], afunda: 0.2 }),
  confete: pecas('brilho', 170, 0.027, () => solida(mover(bola(0.0235, 2), 0, 0, 0, 0, 0, 0, [1, 0.55, 1]), '#ffffff'), { variantes: 1, cores: ['#d3121f', '#f7c50d', '#0d62c9', '#17902f', '#f3650f', '#e64b93'], esp: 0.022, inclina: 0.45, escala: [0.92, 1.08], afunda: 0.15 }),
  morango: pecas('fatia', 34, 0.092, (r) => {
    const alto = r.entre(0.026, 0.04), gordo = r.entre(0.74, 0.92), f = r() * 40;
    // meia largura do morango em cada altura: ombros largos em cima, ponta embaixo
    const meia = (h) => h > 1 || h < -0.66 ? 0 : gordo * (1 - ((h + 0.66) / 1.66) ** 1.7) ** 0.72 * (h < -0.44 ? Math.sqrt(1 - ((-0.44 - h) / 0.22) ** 2) : 1);
    const tabela = Array.from({ length: 73 }, (_, i) => { const a = (i / 72) * TAU; let q = 0; while (q < 1.02 && meia(q * Math.sin(a)) > 0 && Math.abs(q * Math.cos(a)) <= meia(q * Math.sin(a))) q += 0.01; return q * (1 + 0.03 * ruido(Math.cos(a) * 2 + f, Math.sin(a) * 2)); });
    const forma = (th) => { const u = ((th / TAU) % 1) * 72, i = Math.floor(u); return lerp(tabela[i], tabela[Math.min(72, i + 1)], u - i); };
    return fatia({ r: 0.112, esp: alto, cel: 'morango', lados: 36, aneis: 6, sx: 1.0, sz: 1.05, quina: 0.4, lateral: 0.95, contorno: forma, dobra: (x, z) => -0.05 * x * x });
  }, { variantes: 4, inclina: 0.3, esp: 0.034, afunda: 0.15, escala: [0.82, 1.12] }),
  uva: pecas('fatia', 42, 0.06, (r) => {
    const g = fatia({ r: 0.056, esp: 0.036, cel: 'uva', lados: 22, aneis: 4, sx: 1, sz: 1.32, quina: 0.5, lateral: 0.95 });
    return r() > 0.4 ? g : solidaAtlas(mover(bola(0.05, 3), 0, 0, 0, 0, 0, 0, [1, 0.92, 1.28]), 'uva');
  }, { variantes: 4, inclina: 0.35, esp: 0.036 }),
  tortuguita: pecas('brilho', 9, 0.105, tartaruga, { variantes: 1, esp: 0.05, inclina: 0.14, afunda: 0.1, escala: [0.95, 1.15] }),
  marshmallow: pecas('umido', 34, 0.055, (r) => solida(amassar(caixa(0.082, 0.066, 0.076, 0.024, 6), 0.007, 14, r() * 60), tostar(tinta(['#fffaf0', '#fdf2dc'], 8), '#8a4a1c', 1, 20, 0.02)), { variantes: 5, esp: 0.056, inclina: 0.3, afunda: 0.2 }),
  banana: pecas('fatia', 24, 0.096, (r) => fatia({ r: 0.098, esp: 0.03, cel: 'banana', lados: 26, contorno: irregular(r, 0.05) }), { inclina: 0.14, esp: 0.03, afunda: 0.3 }),
  canela: pecas('seco', 900, 0.008, (r) => farelo(r, 0.0044, 0.4, ['#7a3e17', '#96541f'], 0.6, 0), { variantes: 2, esp: 0, afunda: 0, escala: [0.5, 1.8] }),
  kinderbueno: pecas('umido', 28, 0.056, (r) => {
    const g = dobrar(caixa(0.084, 0.05, 0.058, 0.016, 7), (x, y, z) => [x, y > 0 ? y * (1.15 - 7 * x * x) : y, z]);
    const cc = cor('#7a4526'), w = cor('#e2bd86'), k = cor('#fbf1d8');
    return solida(g, (x, y, z, nx) => { if (Math.abs(nx) < 0.55) return cc; const d = Math.hypot(y * 1.1, z); return d < 0.0145 ? k : d < 0.019 ? w : cc; });
  }, { variantes: 3, esp: 0.044, inclina: 0.5, afunda: 0.15 }),
  kinderovo: pecas('umido', 8, 0.13, (r, i) => conchaOvo(i === 0), { variantes: 2, arranjo: 'roda', raioArranjo: 0.52, esp: 0.05, inclina: 0.22, afunda: 0.12, escala: [1.12, 1.25] }),
  maltine: pecas('umido', 105, 0.042, (r) => solida(amassar(bola(0.032, 3), 0.013, 42, r() * 70), tinta(['#4b2814', '#6b3b20', '#7f4a2a'], 40)), { variantes: 5, esp: 0.034, escala: [0.6, 1.25] }),
  ovomaltine: pecas('seco', 640, 0.013, (r) => farelo(r, 0.0085, 0.5, ['#8a5a30', '#a5713f', '#6d4322']), { variantes: 3, esp: 0.004, afunda: 0, escala: [0.5, 1.6] }),
  leiteninho: pecas('seco', 1500, 0.012, (r) => farelo(r, 0.0098, 0.5, ['#fff8de', '#fdf0c4']), { variantes: 4, arranjo: 'nuvem', esp: 0.007, afunda: 0, escala: [0.4, 1.7] }),
  nozes: {
    ...pecas('umido', 62, 0.04, (r) => solida(amassar(mover(bola(0.034, 4), 0, 0, 0, 0, 0, 0, [1.2, 0.7, 0.9]), 0.017, 34, r() * 70, 2), tinta(['#a86a33', '#d29a5b', '#7f4a20'], 36)), { variantes: 5, esp: 0.034, inclina: 0.5 }),
    extra: [pecas('seco', 220, 0.014, (r) => farelo(r, 0.0105, 0.5, ['#c98f52', '#a86a33']), { esp: 0.006, afunda: 0 })],
  },
  ferrero: pecas('umido', 13, 0.082, (r, i) => {
    const partes = [solida(amassar(bola(0.06, 4), 0.004, 40, 3), '#5f3318')];
    for (let k = 0; k < 40; k++) {
      const y = 1 - (k + 0.5) / 20, q = Math.sqrt(Math.max(0, 1 - y * y)), a = k * 2.39996;
      partes.push(solida(mover(amassar(bola(0.0105, 1), 0.003, 80, k, 1), Math.cos(a) * q * 0.061, y * 0.061, Math.sin(a) * q * 0.061, k, a, 0, [1.2, 0.7, 0.9]), r() > 0.45 ? '#6d3c1d' : '#c08a4e'));
    }
    return juntar(partes);
  }, { variantes: 2, esp: 0.085, inclina: 0.5, afunda: 0.3, escala: [0.92, 1.1] }),
  amendoim: pecas('umido', 330, 0.017, (r) => farelo(r, 0.0125, 0.55, ['#d9a357', '#ecc383', '#c28840']), { variantes: 4, esp: 0.01, afunda: 0, escala: [0.6, 1.5] }),
  galak: pecas('umido', 21, 0.07, (r) => {
    const g = dobrar(caixa(r.entre(0.085, 0.11), 0.03, 0.088, 0.006, 8), (x, y, z) => [x, y > 0.008 ? y + 0.005 * passo(0.032, 0.026, Math.max(Math.abs(x), Math.abs(z))) : y, z]);
    return solida(g, tinta(['#fbf0cd', '#f7e7b8'], 8));
  }, { variantes: 3, esp: 0.03, inclina: 0.4, afunda: 0.15 }),
  pistache: pecas('umido', 560, 0.018, (r) => farelo(r, 0.0135, 0.55, r.escolha([['#7f9a2c', '#a5b944'], ['#94a83a', '#c2c95e'], ['#6b6a2c', '#8c4d3a']])), { variantes: 6, esp: 0.01, afunda: 0, escala: [0.5, 1.5] }),
  raffaello: pecas('seco', 12, 0.086, (r) => {
    const partes = [solida(amassar(bola(0.06, 4), 0.005, 40, 8), '#fffaf0')];
    for (let k = 0; k < 74; k++) {
      const y = 1 - (k + 0.5) / 37, q = Math.sqrt(Math.max(0, 1 - y * y)), a = k * 2.39996;
      partes.push(solida(mover(palito(r, 0.026, 0.0036, 0.002, 0.5, 4, 2), Math.cos(a) * q * 0.063, y * 0.063, Math.sin(a) * q * 0.063, r() * TAU, r() * TAU, r() * TAU), '#ffffff'));
    }
    return juntar(partes);
  }, { variantes: 2, esp: 0.085, inclina: 0.8, afunda: 0.25, escala: [0.95, 1.12] }),
  raspaslimao: pecas('umido', 180, 0.018, (r) => solida(palito(r, 0.036, 0.0028, 0.0018, 1.2, 4, 4), r.escolha(['#dfe04a', '#b7cc3c', '#f0e25e'])), { variantes: 4, inclina: 0.6, esp: 0.003, afunda: 0 }),
};

/* formas que dependem das de cima */
function fatiaPlana(r, lados, aneis, dobra, y0, contorno = () => 1, sz = 0.84) {
  const p = [0, dobra(0, 0) * r + y0, 0], idx = [];
  for (let i = 1; i <= aneis; i++) for (let j = 0; j < lados; j++) {
    const th = (j / lados) * TAU, k = (i / aneis) * contorno(th), x = Math.cos(th) * k, z = Math.sin(th) * k * sz;
    p.push(x * r, dobra(x, z) * r + y0, z * r);
  }
  for (let j = 0; j < lados; j++) {
    const n = (j + 1) % lados;
    idx.push(0, 1 + n, 1 + j);
    for (let i = 0; i < aneis - 1; i++) {
      const a = 1 + i * lados + j, b = 1 + i * lados + n;
      idx.push(a, b, a + lados, b, b + lados, a + lados);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
function fatiaLisa(r, raio, esp, irreg, lados = 16, sz = 0.84) {
  const f = r() * 50, forma = (th) => 1 + irreg * ruido(Math.cos(th) * 2.4 + f, Math.sin(th) * 2.4, f);
  const dobra = (x, z) => 0.16 * ruido(x * 2 + f, z * 2, 1);
  const aneis = lados > 10 ? 3 : 1;
  const a = fatiaPlana(raio, lados, aneis, dobra, esp / 2, forma, sz), b = fatiaPlana(raio * 1.02, lados, aneis, dobra, -esp / 2, forma, sz);
  b.index.array.reverse(); b.computeVertexNormals();
  return juntar([a, b]);
}
function tuboReto(l, r0, r1) {
  const pts = Array.from({ length: 6 }, (_, i) => V(0, (i / 5 - 0.5) * l, 0.004 * Math.sin(i)));
  const g = tubo(pts, (t) => [lerp(r0, r1, t), lerp(r0, r1, t)], 9);
  g.deleteAttribute('aRev');
  return g;
}
function solidaAtlas(g, cel) {
  pintar(g, '#ffffff');
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) uv.set(uvCelula(cel, 0.97, p.getZ(i) * 6), i * 2);
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

/* ───────────────────────── fios (catupiry, barbecue, caldas) ───────────────────────── */
/** Linhas de um padrão, já recortadas no círculo de raio R. Cada linha é uma lista de [x, z]. */
export function linhasDoFio(def, padrao, R, k, r) {
  const linhas = [];
  const riscos = (ang, passoL, ondul) => {
    const c = Math.cos(ang), s = Math.sin(ang), n = Math.ceil(R / passoL);
    for (let i = -n; i <= n; i++) {
      const d = (i + 0.5) * passoL + r.entre(-0.12, 0.12) * passoL, meia2 = R * R - d * d;
      if (meia2 <= 0.02) continue;
      const m = Math.sqrt(meia2) * r.entre(0.9, 0.99), f = r() * 60, pts = [], np = Math.max(10, Math.round(m * 2 / 0.03));
      for (let j = 0; j <= np; j++) {
        const t = lerp(-m, m, j / np), w = d + ondul * ruido(t * 3.4 + f, i * 3.1);
        pts.push([t * c - w * s, t * s + w * c]);
      }
      linhas.push(i & 1 ? pts : pts.reverse());
    }
  };
  if (padrao === 'grade') {
    const p = def.folga ?? 0.3;
    riscos(Math.PI * 0.22, p, 0.05); riscos(Math.PI * 0.72, p, 0.05);
  } else if (padrao === 'gotas') {
    const n = Math.round(30 / k), feitos = [];
    for (let i = 0; i < n * 6 && feitos.length < n; i++) {
      const q = Math.sqrt(r()) * R * 0.88, a = r() * TAU, x = Math.cos(a) * q, z = Math.sin(a) * q;
      if (feitos.some(([u, v]) => Math.hypot(u - x, v - z) < 0.2 * Math.sqrt(k))) continue;
      feitos.push([x, z]);
      const l = r.entre(0.04, 0.1) * k, b = r() * TAU, cv = r.entre(-6, 6), pts = [];
      for (let j = 0; j <= 9; j++) { const t = (j / 9 - 0.5) * 2 * l, w = cv * t * t; pts.push([x + t * Math.cos(b) - w * Math.sin(b), z + t * Math.sin(b) + w * Math.cos(b)]); }
      linhas.push(pts);
    }
  } else {
    riscos(Math.PI * 0.2, def.folga ?? 0.17 * Math.sqrt(k), 0.035);
  }
  return linhas;
}

export const lerCores = (lista) => lista.map(cor);
