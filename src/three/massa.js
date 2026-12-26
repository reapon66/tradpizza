import * as THREE from 'three';
import { TAU, clamp, lerp, passo, ruido, fractal, cor, misturar } from './util.js';

/** Medidas em unidades do modelo (raio da pizza = 1). */
export const MEDIDAS = {
  pizza: { interno: 0.862, borda: 0.928, meia: 0.077, alto: 0.122, fundo: 0.042, k: 1 },
  esfiha: { interno: 0.81, borda: 0.9, meia: 0.106, alto: 0.185, fundo: 0.075, k: 1.72 },
};

/** Altura da massa na parte de dentro (onde vai o recheio). */
export function alturaMassa(m, x, z) {
  const r = Math.hypot(x, z);
  return m.fundo + 0.008 * fractal(x * 2.6, 4.2, z * 2.6, 2) + 0.03 * passo(m.interno * 0.93, m.interno * 1.06, r);
}

/** Ponto do perfil da massa: s de 0 (centro de cima) a 1 (centro de baixo). */
function perfil(m, s, th, saida) {
  const c = Math.cos(th), sn = Math.sin(th);
  const n1 = ruido(c * 2.1, sn * 2.1, 9.1), n2 = ruido(c * 5.5, sn * 5.5, 3.3);
  const raio = m.borda * (1 + 0.009 * n1 + 0.005 * n2);
  const alto = m.alto * (1 + 0.24 * n1 + 0.2 * n2);
  const meia = m.meia * (1 + 0.16 * ruido(c * 3.2, sn * 3.2, 21.4));
  let r, y, v;
  const pe = raio - meia;
  if (s < 0.3) {
    r = (s / 0.3) * pe;
    y = alturaMassa(m, c * r, sn * r);
    v = -1;
  } else if (s < 0.86) {
    const t = (s - 0.3) / 0.56;
    const a = Math.PI * (1 - t * 1.36);
    const ca = Math.cos(a), sa = Math.sin(a);
    const y0 = alturaMassa(m, c * pe, sn * pe);
    r = raio + meia * Math.sign(ca) * Math.abs(ca) ** 0.86;
    if (sa >= 0) {
      const b = t < 0.37 ? y0 : lerp(y0, m.fundo * 0.75, passo(0.37, 0.74, t));
      y = b + (alto - b) * sa ** 0.8;
    } else {
      y = lerp(m.fundo * 0.75, 0, clamp(-sa / 0.9));
    }
    const bolha = ruido(c * 13, sn * 13, t * 4 + 1) * 0.5 + ruido(c * 27, sn * 27, t * 7) * 0.28;
    const g = bolha * 0.13 * m.alto * Math.sin(Math.PI * clamp(t * 1.1));
    r += ca * g; y += Math.max(0, sa) * g;
    v = 0.03 + t * 0.95;
  } else {
    const t = (s - 0.86) / 0.14;
    r = lerp(raio + meia * Math.cos(Math.PI * 0.36) * 0.82, 0, t);
    y = 0;
    v = -2;
  }
  saida[0] = c * r; saida[1] = y; saida[2] = sn * r; saida[3] = v;
  return saida;
}

const S_MASSA = (() => {
  const s = [];
  for (let i = 0; i < 10; i++) s.push((i / 10) * 0.3);
  for (let i = 0; i <= 26; i++) s.push(0.3 + (i / 26) * 0.56);
  s.push(0.9, 1);
  return s;
})();

/** Um setor da massa: { crosta, miolo } (duas malhas, dois materiais). */
export function setorMassa(m, t0, tl, leve) {
  const inteiro = tl > TAU - 1e-4;
  const nt = Math.max(8, Math.round((leve ? 150 : 232) * tl / TAU));
  const ns = S_MASSA.length;
  const partes = { crosta: { p: [], n: [], uv: [], i: [] }, miolo: { p: [], n: [], uv: [], c: [], i: [] } };
  const a = [0, 0, 0, 0], b = [0, 0, 0, 0], c = [0, 0, 0, 0], d = [0, 0, 0, 0];
  const du = new THREE.Vector3(), dv = new THREE.Vector3(), n = new THREE.Vector3();
  const claro = cor('#ffffff'), tostado = cor('#c99a5c');
  // faixas [de, até) do perfil que vão para cada material
  const faixas = [['miolo', 0, 10], ['crosta', 10, 36], ['miolo', 36, ns - 1]];
  for (const [alvo, de, ate] of faixas) {
    const g = partes[alvo], ini = g.p.length / 3, larg = ate - de + 1;
    for (let j = 0; j <= nt; j++) {
      const th = t0 + (j / nt) * tl;
      for (let i = de; i <= ate; i++) {
        const s = S_MASSA[i], e = 0.004;
        perfil(m, s, th, a);
        perfil(m, Math.max(0.002, s - e), th, b); perfil(m, Math.min(0.998, s + e), th, c);
        du.set(c[0] - b[0], c[1] - b[1], c[2] - b[2]);
        perfil(m, Math.max(0.02, Math.min(0.98, s)), th - 0.006, b); perfil(m, Math.max(0.02, Math.min(0.98, s)), th + 0.006, d);
        dv.set(d[0] - b[0], d[1] - b[1], d[2] - b[2]);
        n.crossVectors(dv, du).normalize();
        if (s === 0) n.set(0, 1, 0); else if (s >= 0.9) n.set(0, -1, 0);
        g.p.push(a[0], a[1], a[2]);
        g.n.push(n.x, n.y, n.z);
        if (alvo === 'crosta') g.uv.push(th / TAU, 1 - (0.03 + ((s - 0.3) / 0.56) * 0.95));
        else { g.uv.push(a[0] * 2, a[2] * 2); g.c.push(...(de === 0 ? claro : tostado)); }
        if (j < nt && i < ate) {
          const q = ini + j * larg + (i - de);
          g.i.push(q, q + larg, q + 1, q + 1, q + larg, q + larg + 1);
        }
      }
    }
  }
  if (!inteiro) {
    // paredes do corte: o miolo aparece
    const g = partes.miolo;
    for (const [th, sinal] of [[t0, -1], [t0 + tl, 1]]) {
      const contorno = [], pts = [];
      for (const s of S_MASSA) {
        perfil(m, s, th, a);
        const r = Math.hypot(a[0], a[2]);
        contorno.push(new THREE.Vector2(r, a[1])); pts.push([a[0], a[1], a[2], r]);
      }
      const tri = THREE.ShapeUtils.triangulateShape(contorno, []);
      const ini = g.p.length / 3;
      const nx = -Math.sin(th) * sinal, nz = Math.cos(th) * sinal;
      for (const q of pts) {
        g.p.push(q[0], q[1], q[2]); g.n.push(nx, 0, nz); g.uv.push(q[3] * 3, q[1] * 3);
        const casca = passo(0.012, 0, q[1]);
        g.c.push(...misturar(claro, tostado, Math.max(casca, passo(m.borda + m.meia * 0.6, m.borda + m.meia, q[3]) * 0.8)));
      }
      for (const [i, j, k] of tri) {
        const A = pts[i], B = pts[j], C = pts[k];
        // orienta o triângulo para fora do setor
        const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2];
        const vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
        const cx = uy * vz - uz * vy, cz = ux * vy - uy * vx;
        if (cx * nx + cz * nz > 0) g.i.push(ini + i, ini + j, ini + k);
        else g.i.push(ini + i, ini + k, ini + j);
      }
    }
  }
  const montar = (g) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(g.n, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(g.uv, 2));
    if (g.c) geo.setAttribute('color', new THREE.Float32BufferAttribute(g.c, 3));
    geo.setIndex(g.i);
    return geo;
  };
  return { crosta: montar(partes.crosta), miolo: montar(partes.miolo) };
}

/**
 * Coberturas que cobrem a massa toda (molho, queijo, chocolate...).
 * `chao(x, z)` é a altura do que está embaixo. Devolve a função de altura do topo.
 */
export function superficieManta({ alcance, espessura, irregular = 0.02, ondas = 0.006, freq = 5, semente = 0 }, chao) {
  const raioEm = (th) => alcance * (1 + irregular * (ruido(Math.cos(th) * 3 + semente, Math.sin(th) * 3, semente) + 0.6 * ruido(Math.cos(th) * 9, Math.sin(th) * 9 + semente, 2)));
  const topo = (x, z) => {
    const r = Math.hypot(x, z);
    const ro = r / raioEm(Math.atan2(z, x));
    if (ro >= 1) return chao(x, z);
    const e = clamp((ro - 0.93) / 0.07);
    const beira = Math.sqrt(Math.max(0, 1 - e * e));
    return chao(x, z) + (espessura + ondas * fractal(x * freq + semente, semente, z * freq, 2) * 2) * beira;
  };
  return { raioEm, topo };
}

export function setorManta(sup, chao, t0, tl, { leve, escalaUV = 0.5, semente = 0 }) {
  const inteiro = tl > TAU - 1e-4;
  const nt = Math.max(6, Math.round((leve ? 110 : 176) * tl / TAU));
  const nr = leve ? 30 : 46;
  const p = [], n = [], uv = [], rev = [], idx = [];
  // gira a textura por sabor (sem sair do quadrado, para não aparecer emenda)
  const cu = Math.cos(semente * 1.7), su = Math.sin(semente * 1.7);
  const e = 0.004;
  const ponto = (ro, th, abaixo = 0) => {
    const r = sup.raioEm(th) * ro, x = Math.cos(th) * r, z = Math.sin(th) * r;
    const y = ro >= 0.9999 ? chao(x, z) - 0.004 : sup.topo(x, z) - abaixo;
    return [x, y, z];
  };
  const revel = (x, z, ro) => clamp(ro * 0.86 + 0.1 + 0.14 * ruido(x * 4 + semente, 1.5, z * 4));
  for (let j = 0; j <= nt; j++) {
    const th = t0 + (j / nt) * tl;
    for (let i = 0; i <= nr; i++) {
      const t = i / nr;
      const ro = t < 0.8 ? (t / 0.8) * 0.93 : 0.93 + 0.07 * Math.sin(((t - 0.8) / 0.2) * Math.PI / 2);
      const [x, y, z] = ponto(ro, th);
      p.push(x, y, z);
      const ry = ro > 0.985 ? 0.985 / ro : 1;
      const qx = x * ry, qz = z * ry;
      const dx = (sup.topo(qx + e, qz) - sup.topo(qx - e, qz)) / (2 * e);
      const dz = (sup.topo(qx, qz + e) - sup.topo(qx, qz - e)) / (2 * e);
      const l = Math.hypot(dx, 1, dz);
      n.push(-dx / l, 1 / l, -dz / l);
      uv.push((x * cu - z * su) * escalaUV + 0.5, (x * su + z * cu) * escalaUV + 0.5);
      rev.push(revel(x, z, ro));
      if (j < nt && i < nr) {
        const q = j * (nr + 1) + i;
        idx.push(q, q + nr + 1, q + 1, q + 1, q + nr + 1, q + nr + 2);
      }
    }
  }
  if (!inteiro) {
    for (const [th, sinal] of [[t0, -1], [t0 + tl, 1]]) {
      const ini = p.length / 3, nx = -Math.sin(th) * sinal, nz = Math.cos(th) * sinal;
      for (let i = 0; i <= nr; i++) {
        const ro = i / nr;
        const [x, y, z] = ponto(ro, th);
        const yb = Math.min(y, chao(x, z) - 0.004);
        for (const yy of [y, yb]) {
          p.push(x, yy, z); n.push(nx, 0.25, nz);
          uv.push((x * cu - z * su) * escalaUV + 0.5 + (y - yy), (x * su + z * cu) * escalaUV + 0.5 + (y - yy));
          rev.push(revel(x, z, ro));
        }
        if (i < nr) {
          const q = ini + i * 2;
          if (sinal > 0) idx.push(q, q + 1, q + 2, q + 2, q + 1, q + 3);
          else idx.push(q, q + 2, q + 1, q + 2, q + 3, q + 1);
        }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aRev', new THREE.Float32BufferAttribute(rev, 1));
  g.setIndex(idx);
  return g;
}
