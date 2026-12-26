import * as THREE from 'three';
import { TAU, sorteio, hash } from './util.js';
import { INGREDIENTES } from './ingredientes.js';

/** Anel de ingredientes em órbita da pizza, na abertura. */
const ORBITA = [
  ['azeitona', 13, 1.15], ['tomate', 7, 0.72], ['calabresa', 9, 0.95], ['manjericao', 10, 1.05], ['milho', 26, 1.25],
  ['coalho', 9, 0.95], ['ervilha', 16, 1.2], ['cebola', 7, 0.9], ['biquinho', 10, 1.2], ['palmito', 6, 1],
];

export class Anel {
  constructor(materiais, leve) {
    this.raiz = new THREE.Group();
    this.raiz.rotation.set(0.12, 0, -0.2);
    const r = sorteio(2024);
    this.grupos = ORBITA.map(([id, n, esc]) => {
      const def = INGREDIENTES[id], total = Math.round(n * (leve ? 0.6 : 1));
      const g = def.geo(sorteio(hash(`anel/${id}`)), 0);
      const malha = new THREE.InstancedMesh(g, materiais.criar(def.mat), total);
      malha.frustumCulled = false;
      this.raiz.add(malha);
      return {
        malha,
        itens: Array.from({ length: total }, () => {
          const f = (r() + r()) / 2;
          return { a: r() * TAU, raio: 1.24 + f * 0.46, y: (r() - 0.5) * 0.14, s: esc * r.entre(0.75, 1.15), v: r.entre(0.06, 0.085) * (1.5 - f), eixo: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), g: r() * TAU, vg: r.entre(-0.7, 0.7) };
        }),
      };
    });
    this.m = new THREE.Matrix4(); this.p = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.e = new THREE.Vector3();
  }

  /** `presenca` 1 = em órbita; 0 = foi embora para longe. */
  atualizar(t, presenca) {
    this.raiz.visible = presenca > 0.01;
    if (!this.raiz.visible) return;
    const abre = 1 + (1 - presenca) * 1.6;
    for (const { malha, itens } of this.grupos) {
      itens.forEach((i, k) => {
        const a = i.a + t * i.v, R = i.raio * abre;
        this.p.set(Math.cos(a) * R, i.y, Math.sin(a) * R);
        this.q.setFromAxisAngle(i.eixo, i.g + t * i.vg);
        malha.setMatrixAt(k, this.m.compose(this.p, this.q, this.e.setScalar(i.s * presenca)));
      });
      malha.instanceMatrix.needsUpdate = true;
    }
  }
}
