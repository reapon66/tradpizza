import * as THREE from 'three';

/**
 * Corta uma malha pelos planos verticais que passam no centro da pizza e separa os pedaços por seção,
 * fechando a face do corte. Sem isto o fio de catupiry mostraria a emenda na borda da fatia.
 * @param {THREE.BufferGeometry} g malha indexada
 * @param {number[]} cortes ângulos dos cortes
 * @param {(x:number, z:number)=>number} secaoDe seção de um ponto (-1 = fora)
 * @returns {(THREE.BufferGeometry|null)[]}
 */
export function cortar(g, cortes, secaoDe, nSecoes) {
  const nomes = Object.keys(g.attributes), tam = nomes.map((n) => g.attributes[n].itemSize), larg = tam.reduce((a, b) => a + b, 0);
  const nv = g.attributes.position.count, iPos = tam.slice(0, nomes.indexOf('position')).reduce((a, b) => a + b, 0);
  const iNor = tam.slice(0, nomes.indexOf('normal')).reduce((a, b) => a + b, 0);
  const v = Array.from({ length: nv }, (_, i) => {
    const linha = new Float32Array(larg);
    let o = 0;
    nomes.forEach((n, k) => { for (let c = 0; c < tam[k]; c++) linha[o++] = g.attributes[n].array[i * tam[k] + c]; });
    return linha;
  });
  const planos = cortes.map((c) => [-Math.sin(c), Math.cos(c), Math.cos(c), Math.sin(c)]);
  const lado = (p, a) => p[0] * a[iPos] + p[1] * a[iPos + 2];
  const naFrente = (p, a) => p[2] * a[iPos] + p[3] * a[iPos + 2] > 0;
  const saida = Array.from({ length: nSecoes }, () => ({ v: [], idx: [], mapa: new Map(), faces: planos.map(() => []) }));
  const por = (s, a) => {
    let q = s.mapa.get(a);
    if (q === undefined) { q = s.v.length; s.v.push(a); s.mapa.set(a, q); }
    return q;
  };
  const ix = g.index.array;
  for (let t = 0; t < ix.length; t += 3) {
    let polis = [[v[ix[t]], v[ix[t + 1]], v[ix[t + 2]]]];
    const tocou = [];
    planos.forEach((p, k) => {
      const novos = [];
      for (const poli of polis) {
        const d = poli.map((a) => lado(p, a));
        if (d.every((x) => x >= -1e-7) || d.every((x) => x <= 1e-7) || !poli.some((a) => naFrente(p, a))) { novos.push(poli); continue; }
        const A = [], B = [];
        poli.forEach((a, i) => {
          const j = (i + 1) % poli.length, b = poli[j];
          (d[i] >= 0 ? A : B).push(a);
          if ((d[i] >= 0) !== (d[j] >= 0)) {
            const f = d[i] / (d[i] - d[j]), m = a.map((x, c) => x + (b[c] - x) * f);
            A.push(m); B.push(m);
          }
        });
        novos.push(A, B); tocou.push(k);
      }
      polis = novos;
    });
    for (const poli of polis) {
      if (poli.length < 3) continue;
      const cx = poli.reduce((s, a) => s + a[iPos], 0) / poli.length, cz = poli.reduce((s, a) => s + a[iPos + 2], 0) / poli.length;
      const s = saida[secaoDe(cx, cz)];
      if (!s) continue;
      const q = poli.map((a) => por(s, a));
      for (let i = 1; i < q.length - 1; i++) s.idx.push(q[0], q[i], q[i + 1]);
      for (const k of tocou) poli.forEach((a, i) => {
        const b = poli[(i + 1) % poli.length], p = planos[k];
        if (Math.abs(lado(p, a)) < 1e-6 && Math.abs(lado(p, b)) < 1e-6 && naFrente(p, a)) s.faces[k].push([a, b, Math.sign(p[0] * cx + p[1] * cz)]);
      });
    }
  }
  return saida.map((s) => {
    if (!s.idx.length) return null;
    // tampa: leque a partir do meio da face cortada
    s.faces.forEach((seg, k) => {
      if (seg.length < 3) return;
      const p = planos[k], fora = -seg[0][2], n = [p[0] * fora, 0, p[1] * fora];
      const meio = new Float32Array(larg);
      for (const [a] of seg) a.forEach((x, c) => { meio[c] += x / seg.length; });
      const plana = (a) => { const c = a.slice(); c.set(n, iNor); s.v.push(c); return s.v.length - 1; };
      const im = plana(meio);
      for (const [a, b] of seg) {
        const ux = a[iPos] - meio[iPos], uy = a[iPos + 1] - meio[iPos + 1], uz = a[iPos + 2] - meio[iPos + 2];
        const wx = b[iPos] - meio[iPos], wy = b[iPos + 1] - meio[iPos + 1], wz = b[iPos + 2] - meio[iPos + 2];
        const giro = (uy * wz - uz * wy) * n[0] + (ux * wy - uy * wx) * n[2];
        if (giro >= 0) s.idx.push(im, plana(a), plana(b)); else s.idx.push(im, plana(b), plana(a));
      }
    });
    const r = new THREE.BufferGeometry();
    let o = 0;
    nomes.forEach((nome, k) => {
      const arr = new Float32Array(s.v.length * tam[k]);
      s.v.forEach((a, i) => { for (let c = 0; c < tam[k]; c++) arr[i * tam[k] + c] = a[o + c]; });
      r.setAttribute(nome, new THREE.BufferAttribute(arr, tam[k]));
      o += tam[k];
    });
    r.setIndex(s.idx);
    return r;
  });
}
