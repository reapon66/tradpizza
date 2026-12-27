import * as THREE from 'three';

/** Liga o recurso de "aparecer aos poucos" (uRev) e o de "assar" (uForno) nos materiais prontos do three. */
function comRevelacao(shader) {
  shader.uniforms.uRev = this.userData.uRev;
  shader.uniforms.uForno = this.userData.uForno;
  shader.uniforms.uCru = this.userData.uCru;
  shader.uniforms.uLeite = this.userData.uLeite;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\n#ifdef USA_REV\nattribute float aRev;\nvarying float vRev;\n#endif')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USA_REV\nvRev = aRev;\n#endif');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform float uRev;\nuniform float uForno;\nuniform vec3 uCru;\nuniform float uLeite;\n#ifdef USA_REV\nvarying float vRev;\n#endif')
    .replace('#include <map_fragment>', `
      #ifdef USA_REV
        if (vRev > uRev) discard;
      #endif
      #include <map_fragment>
      diffuseColor.rgb = mix(uCru * (0.75 + 0.5 * diffuseColor.g), diffuseColor.rgb, uForno);`)
    // queijo e creme espalham luz por dentro: sem isto a sombra deles fica cinza de gesso
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * diffuseColor.rgb * vec3(1.0, 0.93, 0.8) * uLeite;');
}

const base = {
  crosta: { map: 'crosta', normalMap: 'crosta_n', roughness: 0.78, normal: 1.1, cru: '#f3e2c0' },
  miolo: { leite: 0.2, normalMap: 'grao_n', color: '#efd6a4', roughness: 0.92, normal: 1.4, cru: '#f5e8cc', vertexColors: true },
  queijo: { leite: 0.16, map: 'queijo', normalMap: 'queijo_n', roughness: 0.44, clearcoat: 0.35, clearcoatRoughness: 0.32, normal: 0.8, cru: '#f8efd2', rev: true },
  queijoMolho: { leite: 0.14, map: 'queijo_molho', normalMap: 'queijo_n', roughness: 0.44, clearcoat: 0.35, clearcoatRoughness: 0.32, normal: 0.8, cru: '#f8efd2', rev: true },
  molho: { map: 'molho', normalMap: 'molho_n', roughness: 0.5, clearcoat: 0.22, clearcoatRoughness: 0.35, normal: 0.9, rev: true },
  creme: { leite: 0.34, map: 'creme', normalMap: 'creme_n', roughness: 0.34, clearcoat: 0.55, clearcoatRoughness: 0.22, normal: 1, rev: true },
  mesclado: { leite: 0.26, map: 'mesclado', normalMap: 'creme_n', roughness: 0.34, clearcoat: 0.55, clearcoatRoughness: 0.22, normal: 0.8, rev: true },
  tostado: { leite: 0.26, map: 'tostado', normalMap: 'creme_n', roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.4, normal: 0.9, rev: true },
  fio: { leite: 0.34, normalMap: 'grao_n', roughness: 0.36, clearcoat: 0.45, clearcoatRoughness: 0.3, normal: 0.35, rev: true, vertexColors: true },
  calda: { normalMap: 'grao_n', roughness: 0.16, clearcoat: 0.9, clearcoatRoughness: 0.1, normal: 0.1, rev: true, vertexColors: true },
  fatia: { leite: 0.12, map: 'fatias', normalMap: 'fatias_n', roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.28, normal: 0.9, vertexColors: true },
  fatiaSeca: { map: 'fatias', normalMap: 'fatias_n', roughness: 0.72, normal: 1, vertexColors: true },
  umido: { leite: 0.14, normalMap: 'grao_n', roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3, normal: 0.9, vertexColors: true },
  brilho: { normalMap: 'grao_n', roughness: 0.2, clearcoat: 0.85, clearcoatRoughness: 0.12, normal: 0.12, vertexColors: true },
  seco: { normalMap: 'grao_n', roughness: 0.86, normal: 1.3, vertexColors: true },
  folha: { normalMap: 'grao_n', roughness: 0.55, normal: 0.6, vertexColors: true, side: THREE.DoubleSide },
};
const EM_SRGB = new Set(['crosta', 'queijo', 'queijo_molho', 'molho', 'creme', 'mesclado', 'tostado', 'fatias']);

export class Materiais {
  constructor({ leve = false, anisotropia = 4, raiz = import.meta.env?.BASE_URL ?? './', aoCarregar } = {}) {
    this.leve = leve; this.raiz = raiz;
    this.anisotropia = anisotropia;
    this.texturas = new Map();
    this.gerente = new THREE.LoadingManager(aoCarregar);
    this.carregador = new THREE.TextureLoader(this.gerente);
  }

  get nomes() { return Object.keys(base); }

  textura(nome) {
    let t = this.texturas.get(nome);
    if (!t) {
      t = this.carregador.load(`${this.raiz}tex/${nome}.webp`);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = this.anisotropia;
      if (EM_SRGB.has(nome)) t.colorSpace = THREE.SRGBColorSpace;
      this.texturas.set(nome, t);
    }
    return t;
  }

  /** Cada camada ganha o próprio material: o programa da GPU é o mesmo, só os controles mudam. */
  criar(nome, extra = {}) {
    const d = { ...base[nome], ...extra };
    const op = {
      roughness: d.roughness, color: d.color ?? '#ffffff', vertexColors: !!d.vertexColors, side: d.side ?? THREE.FrontSide,
      envMapIntensity: d.envMapIntensity ?? 1,
    };
    if (d.map) op.map = this.textura(d.map);
    if (d.normalMap) {
      op.normalMap = this.textura(d.normalMap);
      op.normalScale = new THREE.Vector2(d.normal ?? 1, d.normal ?? 1);
    }
    const fisico = !this.leve && d.clearcoat;
    if (fisico) { op.clearcoat = d.clearcoat; op.clearcoatRoughness = d.clearcoatRoughness; }
    else if (d.clearcoat) op.roughness = d.roughness * 0.75;
    const m = fisico ? new THREE.MeshPhysicalMaterial(op) : new THREE.MeshStandardMaterial(op);
    m.userData = {
      uRev: { value: 2 }, uForno: { value: 1 }, uCru: { value: new THREE.Color(d.cru ?? '#ffffff') }, uLeite: { value: d.leite ?? 0 },
    };
    if (d.rev) m.defines = { ...m.defines, USA_REV: '' };
    m.onBeforeCompile = comRevelacao;
    return m;
  }
}
