import * as THREE from 'three';
import { TAU, clamp, lerp, sorteio } from './util.js';
import { MEDIDAS } from './massa.js';

const SEG = 12, LADOS = 6;
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), T = new THREE.Vector3(), L = new THREE.Vector3(), N = new THREE.Vector3();
const CIMA = new THREE.Vector3(0, 1, 0);

/** Queijo esticando entre a fatia puxada e o resto da pizza. */
export class FiosDeQueijo {
  constructor(modelo, n = 26) {
    this.modelo = modelo;
    const r = sorteio(77), m = MEDIDAS[modelo.tipo];
    const solta = modelo.secoes.find((s) => s.solta === 1);
    const lados = [solta.t0, solta.t0 + solta.tl];
    const vizinho = (ang, lado) => modelo.secoes.find((s) => s !== solta && Math.abs((((lado ? s.t0 - ang : s.t0 + s.tl - ang) % TAU) + TAU * 1.5) % TAU - Math.PI) < 1e-3) ?? modelo.secoes.find((s) => !s.solta || s.solta === -1);
    this.solta = solta;
    this.fios = Array.from({ length: n }, (_, i) => {
      const lado = i % 2, ang = lados[lado], q = lerp(0.1, m.interno * 0.93, ((i >> 1) + r.entre(0.1, 0.9)) / (n / 2));
      const mt = modelo.metades[solta.metade];
      const p = new THREE.Vector3(Math.cos(ang) * q, 0, Math.sin(ang) * q);
      p.y = mt.chao(p.x, p.z) - 0.008;
      const de = p.clone(); de.x += r.entre(-0.03, 0.03); de.z += r.entre(-0.03, 0.03);
      return { a: p, b: de, viz: vizinho(ang, lado), raio: r.entre(0.009, 0.024) * (r() < 0.3 ? 1.5 : 1), limite: r() < 0.35 ? r.entre(0.12, 0.4) : 9, barriga: r.entre(0.35, 0.95), fase: r() };
    });
    const nv = n * (SEG + 1) * LADOS;
    this.pos = new Float32Array(nv * 3); this.nor = new Float32Array(nv * 3);
    const idx = [];
    for (let f = 0; f < n; f++) for (let i = 0; i < SEG; i++) for (let k = 0; k < LADOS; k++) {
      const q = f * (SEG + 1) * LADOS + i * LADOS, w = (k + 1) % LADOS;
      idx.push(q + k, q + LADOS + k, q + w, q + w, q + LADOS + k, q + LADOS + w);
    }
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setIndex(idx);
    this.mat = new THREE.MeshPhysicalMaterial({ color: '#ffe3a0', emissive: '#6b4a1c', emissiveIntensity: 0.55, roughness: 0.34, clearcoat: 0.4, clearcoatRoughness: 0.3 });
    this.malha = new THREE.Mesh(this.geo, this.mat);
    this.malha.frustumCulled = false; this.malha.visible = false; this.malha.castShadow = true;
    modelo.raiz.add(this.malha);
  }

  atualizar(f) {
    this.malha.visible = f > 0.01;
    if (!this.malha.visible) return;
    const { pos, nor } = this;
    let v = 0;
    for (const s of new Set([this.solta, ...this.fios.map((x) => x.viz)])) s.grupo.updateMatrix();
    for (const fio of this.fios) {
      A.copy(fio.a).applyMatrix4(fio.viz.grupo.matrix);
      B.copy(fio.b).applyMatrix4(this.solta.grupo.matrix);
      const d = A.distanceTo(B);
      const rompeu = clamp((d - fio.limite) / 0.12);
      const fino = fio.raio / (1 + d * 3);
      for (let i = 0; i <= SEG; i++) {
        let t = i / SEG;
        // depois de romper, cada metade recolhe para o seu lado
        let vivo = 1;
        if (rompeu > 0) {
          const meia = 0.5 - 0.42 * rompeu;
          if (t < 0.5) { const u = t * 2; t = u * meia; vivo = 1 - u ** 3; } else { const u = (1 - t) * 2; t = 1 - u * meia; vivo = 1 - u ** 3; }
        }
        const cai = fio.barriga * d * 0.55 * 4 * t * (1 - t) * (1 + rompeu);
        C.lerpVectors(A, B, t); C.y -= cai;
        T.subVectors(B, A); T.y -= fio.barriga * d * 0.55 * 4 * (1 - 2 * t); T.normalize();
        L.crossVectors(T, CIMA).normalize(); N.crossVectors(L, T);
        const grosso = (fino + (fio.raio * 1.5 - fino) * Math.pow(Math.abs(2 * t - 1), 5)) * Math.max(0.02, vivo);
        for (let k = 0; k < LADOS; k++) {
          const a = (k / LADOS) * TAU, c = Math.cos(a), s = Math.sin(a);
          nor[v] = L.x * c + N.x * s; nor[v + 1] = L.y * c + N.y * s; nor[v + 2] = L.z * c + N.z * s;
          pos[v] = C.x + nor[v] * grosso; pos[v + 1] = C.y + nor[v + 1] * grosso; pos[v + 2] = C.z + nor[v + 2] * grosso;
          v += 3;
        }
      }
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.normal.needsUpdate = true;
  }

  liberar() { this.malha.removeFromParent(); this.geo.dispose(); this.mat.dispose(); }
}
