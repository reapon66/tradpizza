import * as THREE from 'three';
import { TAU, clamp, lerp, passo, ruido, sorteio, hash, cor, misturar, tubo, juntar, uvCaixa } from './util.js';
import { MEDIDAS, alturaMassa, setorMassa, setorManta, superficieManta } from './massa.js';
import { cortar } from './corte.js';
import { INGREDIENTES, linhasDoFio } from './ingredientes.js';
import { ROTULOS } from '../data/rotulos.js';

/** Entram depois do forno, como na cozinha. */
const DEPOIS_DO_FORNO = new Set(['batatapalha', 'doritos', 'ruffles', 'manjericao', 'pesto', 'burrata', 'cheiroverde', 'gergelim', 'farofa']);

/** Relevo do que já foi colocado: cada pedaço novo pousa em cima dos anteriores. */
class Relevo {
  constructor(n = 144) { this.n = n; this.h = new Float32Array(n * n); }
  iniciar(f, dentro) {
    const { n, h } = this;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * 2.1 - 1.05, z = (j / (n - 1)) * 2.1 - 1.05;
      if (dentro(x, z)) h[j * n + i] = f(x, z);
    }
  }
  ler(x, z) {
    const { n, h } = this;
    const u = clamp((x + 1.05) / 2.1) * (n - 1.001), v = clamp((z + 1.05) / 2.1) * (n - 1.001);
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = j * n + i;
    return lerp(lerp(h[q], h[q + 1], a), lerp(h[q + n], h[q + n + 1], a), b);
  }
  carimbar(x, z, r, topo) {
    const { n, h } = this, e = 2.1 / (n - 1);
    const i0 = Math.max(0, Math.floor((x - r + 1.05) / e)), i1 = Math.min(n - 1, Math.ceil((x + r + 1.05) / e));
    const j0 = Math.max(0, Math.floor((z - r + 1.05) / e)), j1 = Math.min(n - 1, Math.ceil((z + r + 1.05) / e));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const d = Math.hypot(i * e - 1.05 - x, j * e - 1.05 - z) / r;
      if (d < 1) { const q = j * n + i; h[q] = Math.max(h[q], lerp(topo, h[q], d ** 4)); }
    }
  }
}

const norm = (a) => ((a % TAU) + TAU) % TAU;
const noSetor = (a, t0, tl) => norm(a - t0) < tl;

const cacheGeo = new Map();
function geometriaDe(id, parte, def, i) {
  const chave = `${id}/${parte}/${i}`;
  let g = cacheGeo.get(chave);
  if (!g) {
    g = def.geo(sorteio(hash(chave)), i);
    g.computeBoundingBox();
    g.userData.fixa = true;
    cacheGeo.set(chave, g);
  }
  return g;
}

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E = new THREE.Vector3(), Pv = new THREE.Vector3();
const CIMA = new THREE.Vector3(0, 1, 0);

/** Pedaços de um ingrediente dentro de uma seção (uma malha instanciada). */
class Pedacos {
  constructor(geo, material, itens, sombra) {
    this.itens = itens;
    this.malha = new THREE.InstancedMesh(geo, material, itens.length);
    this.malha.frustumCulled = false;
    this.malha.castShadow = sombra;
    this.malha.receiveShadow = true;
    if (itens[0].cor) itens.forEach((it, i) => this.malha.setColorAt(i, it.cor));
    this.ultimo = -1;
    this.posicionar(1);
  }
  posicionar(prog) {
    if (prog === this.ultimo) return;
    this.ultimo = prog;
    const { itens, malha } = this;
    for (let i = 0; i < itens.length; i++) {
      const it = itens[i];
      const p = prog >= 1 ? 1 : clamp((prog - it.atraso) / (1 - 0.62));
      let y = it.y, s = it.s;
      Q.copy(it.q);
      if (p < 1) {
        const c = p / 0.74;
        if (c < 1) {
          y += it.queda * (1 - c * c);
          Q.premultiply(Q2.setFromAxisAngle(it.eixo, (1 - c) * it.giro));
          s *= p <= 0 ? 0 : passo(0, 0.16, p);
        } else y += it.queda * 0.035 * Math.sin(Math.PI * (p - 0.74) / 0.26);
      }
      malha.setMatrixAt(i, M.compose(Pv.set(it.x, y, it.z), Q, E.setScalar(s)));
    }
    malha.instanceMatrix.needsUpdate = true;
  }
}

export class Modelo {
  /**
   * @param {{tipo:'pizza'|'esfiha', sabores:object[], materiais:import('./materiais.js').Materiais, leve?:boolean}} op
   *        `sabores`: um sabor, ou dois para meio a meio.
   */
  constructor({ tipo, sabores, materiais, leve = false }) {
    this.tipo = tipo; this.materiais = materiais; this.leve = leve;
    this.m = MEDIDAS[tipo];
    this.raiz = new THREE.Group();
    this.sabores = sabores;
    this.descartaveis = [];
    this.relevo = new Relevo(leve ? 112 : 144);

    const inicio = tipo === 'pizza' ? Math.PI / 2 - TAU / 16 : -Math.PI / 2;
    this.inicio = inicio;
    const oitavo = TAU / 8;
    const meio = sabores.length === 2;
    if (tipo === 'esfiha') {
      this.metades = [{ t0: inicio, tl: TAU }];
      this.secoes = [{ t0: inicio, tl: Math.PI, metade: 0, solta: 1 }, { t0: inicio + Math.PI, tl: Math.PI, metade: 0, solta: -1 }];
    } else if (meio) {
      this.metades = [{ t0: inicio, tl: Math.PI }, { t0: inicio + Math.PI, tl: Math.PI }];
      this.secoes = [{ t0: inicio, tl: oitavo, metade: 0, solta: 1 }, { t0: inicio + oitavo, tl: Math.PI - oitavo, metade: 0, solta: 0 },
        { t0: inicio + Math.PI, tl: Math.PI, metade: 1, solta: 0 }];
    } else {
      this.metades = [{ t0: inicio, tl: TAU }];
      this.secoes = [{ t0: inicio, tl: oitavo, metade: 0, solta: 1 }, { t0: inicio + oitavo, tl: TAU - oitavo, metade: 0, solta: 0 }];
    }
    this.cortes = [...new Set(this.secoes.map((s) => norm(s.t0).toFixed(5)))].map(Number);
    for (const s of this.secoes) { s.grupo = new THREE.Group(); this.raiz.add(s.grupo); }

    this.massa = this.#criarMassa();
    this.metades.forEach((mt, i) => { mt.sabor = sabores[i]; mt.camadas = this.#criarMetade(mt, i); });
    this.temQueijo = sabores.map((s) => s.receita.some((c) => c.id === 'mussarela'));
    this.#roteiro();
    this.montar(Infinity);
  }

  #grupoCamada(secao) { const g = new THREE.Group(); secao.grupo.add(g); return g; }

  #criarMassa() {
    const camada = { id: 'massa', rotulo: 'Massa', tipo: 'massa', grupos: [], materiais: [] };
    // a massa da esfiha é mais clara e enfarinhada, como nas fotos
    const crosta = this.materiais.criar('crosta', this.tipo === 'esfiha' ? { color: new THREE.Color(1.22, 1.42, 1.85) } : {}), miolo = this.materiais.criar('miolo');
    camada.materiais.push(crosta, miolo);
    this.descartaveis.push(crosta, miolo);
    for (const s of this.secoes) {
      const g = this.#grupoCamada(s), geo = setorMassa(this.m, s.t0, s.tl, this.leve);
      for (const [nome, mat] of [['crosta', crosta], ['miolo', miolo]]) {
        const malha = new THREE.Mesh(geo[nome], mat);
        malha.castShadow = malha.receiveShadow = true;
        g.add(malha); this.descartaveis.push(geo[nome]);
      }
      camada.grupos.push(g);
    }
    return camada;
  }

  #criarMetade(mt, iMetade) {
    const { m } = this, sabor = mt.sabor, sementeSabor = hash(sabor.id);
    const secoes = this.secoes.filter((s) => s.metade === iMetade);
    const receita = sabor.receita;
    const camadas = receita.map((c) => ({
      id: c.id, variante: c.variante, rotulo: c.rotulo ?? ROTULOS[c.id], def: INGREDIENTES[c.id],
      tipo: INGREDIENTES[c.id].tipo, grupos: [], pedacos: [], materiais: [], metade: iMetade,
    }));

    // 1. coberturas que cobrem tudo definem o chão
    let chao = (x, z) => alturaMassa(m, x, z);
    let nMantas = 0;
    const temMolho = receita.some((c) => c.id === 'molho');
    for (const c of camadas) {
      if (c.tipo !== 'manta') { for (const s of secoes) c.grupos.push(this.#grupoCamada(s)); continue; }
      const d = c.def, centro = c.variante === 'centro';
      const semente = (sementeSabor % 97) + nMantas * 11;
      const base = chao;
      const sup = superficieManta({
        ...d, semente, alcance: m.interno * (centro ? 0.82 : d.alcance ?? 1), irregular: centro ? 0.12 : d.irregular,
        espessura: d.espessura * (this.tipo === 'esfiha' ? 1.5 : 1),
      }, base);
      const nomeMat = d.queijo ? (temMolho ? 'queijoMolho' : 'queijo') : d.mat;
      const mat = this.materiais.criar(nomeMat, { ...(d.color && { color: d.color }), ...d.aspecto });
      c.materiais.push(mat); this.descartaveis.push(mat);
      const escalaUV = (d.escalaUV ?? 0.5) / (this.tipo === 'esfiha' ? 1.35 : 1);
      for (const s of secoes) {
        const geo = setorManta(sup, base, s.t0, s.tl, { leve: this.leve, escalaUV, semente });
        const malha = new THREE.Mesh(geo, mat);
        malha.receiveShadow = true; malha.castShadow = !!d.queijo;
        const g = this.#grupoCamada(s); g.add(malha);
        c.grupos.push(g); this.descartaveis.push(geo);
      }
      chao = sup.topo; nMantas++;
    }
    mt.chao = chao;
    this.relevo.iniciar(chao, (x, z) => this.metades.length === 1 || noSetor(Math.atan2(z, x), mt.t0, mt.tl));

    // 2. pedaços e fios, na ordem da receita
    let vistos = 0;
    for (const c of camadas) {
      if (c.tipo === 'manta') vistos++;
      const sobManta = c.tipo === 'pecas' && vistos < nMantas;
      const r = sorteio(sementeSabor ^ hash(c.id));
      if (c.tipo === 'pecas') this.#espalhar(c, c.def, 0, mt, secoes, r, sobManta);
      else if (c.tipo === 'fio') this.#fio(c, mt, secoes, r);
      (c.def.extra ?? []).forEach((d, i) => this.#espalhar(c, d, i + 1, mt, secoes, r, c.tipo === 'manta' && vistos < nMantas));
    }
    return camadas;
  }

  #espalhar(camada, def, parte, mt, secoes, r, sobManta) {
    const { m, relevo } = this;
    const miudo = def.n > 150;
    const k = this.tipo === 'pizza' ? 1 : miudo ? 1 + (m.k - 1) * 0.55 : m.k;
    let n = def.n * (mt.tl / TAU) * (this.tipo === 'pizza' ? 1 : (miudo ? 1.02 : 1.16) / (k * k));
    if (this.leve && def.n > 300) n *= 0.6;
    n = def.arranjo === 'centro' ? 1 : Math.max(def.n >= 3 ? 3 : 1, Math.round(n));
    const rp = def.raio * k, R = m.interno * 0.985 - Math.min(rp * 0.8, 0.12);
    const feitos = [];
    const baldes = new Map();
    const evita = rp > 0.04 ? rp * 0.62 : 0;
    const ordem = def.arranjo === 'raios' || def.arranjo === 'roda';
    const longeDoCorte = (x, z, d) => this.cortes.every((c) => {
      const a = Math.cos(c) * x + Math.sin(c) * z;
      return a < 0 || Math.abs(Math.cos(c) * z - Math.sin(c) * x) > d;
    });
    for (let i = 0; i < n; i++) {
      let x = 0, z = 0, giro = r() * TAU;
      if (def.arranjo === 'centro') {
        if (mt.tl < TAU) { const a = mt.t0 + mt.tl / 2; x = Math.cos(a) * 0.4; z = Math.sin(a) * 0.4; }
      } else if (ordem) {
        const a = mt.t0 + ((i + 0.5) / n) * mt.tl, q = def.raioArranjo + (def.arranjo === 'roda' ? r.entre(-0.06, 0.08) : 0);
        x = Math.cos(a) * q; z = Math.sin(a) * q;
        giro = def.arranjo === 'raios' ? -a : r() * TAU;
      } else {
        // candidato mais distante dos vizinhos: distribuição natural, sem amontoar
        const tent = miudo ? 1 : 14;
        let melhor = -1;
        for (let t = 0; t < tent; t++) {
          const q = Math.sqrt(r()) * R, a = mt.t0 + r() * mt.tl;
          const cx = Math.cos(a) * q, cz = Math.sin(a) * q;
          if (def.arranjo === 'nuvem' && ruido(cx * 2.2 + 9, cz * 5.5, 4) + 0.12 < r() * 0.3) { t -= 0.92; continue; }
          let d = 9;
          for (const f of feitos) d = Math.min(d, Math.hypot(f[0] - cx, f[1] - cz));
          d = Math.min(d, 0.06 + (R - q) * 1.4 + rp);
          if (evita && !longeDoCorte(cx, cz, evita)) d *= 0.2;
          if (d > melhor) { melhor = d; x = cx; z = cz; }
        }
      }
      if (!miudo) feitos.push([x, z]);
      const variante = def.arranjo === 'roda' ? i % def.variantes : Math.floor(r() * def.variantes);
      const geo = geometriaDe(camada.id, parte, def, variante);
      const s = k * r.entre(def.escala[0], def.escala[1]);
      const bb = geo.boundingBox, altura = (bb.max.y - bb.min.y) * s;
      // pousa sobre o relevo e acompanha a inclinação
      const d = Math.max(rp * 0.6, 0.012);
      const h0 = relevo.ler(x, z), hx1 = relevo.ler(x + d, z), hx0 = relevo.ler(x - d, z), hz1 = relevo.ler(x, z + d), hz0 = relevo.ler(x, z - d);
      const media = (h0 * 2 + hx1 + hx0 + hz1 + hz0) / 6, teto = Math.max(h0, hx1, hx0, hz1, hz0);
      const chao = miudo ? h0 : lerp(media, teto, 0.45);
      const afunda = sobManta ? 0.5 : def.afunda;
      const y = chao - bb.min.y * s - afunda * altura;
      const nor = Pv.set(-clamp((hx1 - hx0) / (2 * d), -0.7, 0.7) * 0.85, 1, -clamp((hz1 - hz0) / (2 * d), -0.7, 0.7) * 0.85).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(CIMA, nor);
      const inc = def.inclina * r() * (miudo ? 1 : 1);
      const ai = r() * TAU;
      q.multiply(Q2.setFromAxisAngle(E.set(Math.cos(ai), 0, Math.sin(ai)), inc)).multiply(Q2.setFromAxisAngle(CIMA, giro));
      relevo.carimbar(x, z, Math.max(rp * 0.78, 0.016), chao + def.esp * k * (1 - Math.max(0, afunda)));
      const iSec = Math.max(0, secoes.findIndex((sec) => noSetor(Math.atan2(z, x), sec.t0, sec.tl)));
      const alvo = def.arranjo === 'centro' ? secoes.length - 1 : iSec;
      const chave = `${alvo}/${variante}`;
      if (!baldes.has(chave)) baldes.set(chave, { alvo, geo, itens: [] });
      const e = r() * TAU;
      baldes.get(chave).itens.push({
        x, y, z, q, s, atraso: r() * 0.62, queda: miudo ? r.entre(0.35, 0.6) : r.entre(0.75, 1.15), giro: miudo ? 1 : r.entre(-2.4, 2.4),
        eixo: new THREE.Vector3(Math.cos(e), 0.3, Math.sin(e)).normalize(), cor: def.cores ? new THREE.Color(def.cores[i % def.cores.length]) : null,
      });
    }
    const mat = this.materiais.criar(def.mat);
    camada.materiais.push(mat); this.descartaveis.push(mat);
    for (const { alvo, geo, itens } of baldes.values()) {
      const p = new Pedacos(geo, mat, itens, !(miudo && (this.leve || def.raio < 0.013)));
      camada.pedacos.push(p); camada.grupos[alvo].add(p.malha);
      this.descartaveis.push(p.malha);
    }
  }

  #fio(camada, mt, secoes, r) {
    const { m, relevo } = this, def = camada.def, k = m.k;
    const padrao = camada.variante ?? def.padrao;
    const kl = this.tipo === 'pizza' ? 1 : 1.45;
    const larg = def.largura * kl * (padrao === 'gotas' ? 1.6 : 1);
    const linhas = linhasDoFio(def, padrao, m.interno * 0.95, this.tipo === 'pizza' ? 1 : k, r);
    const geos = secoes.map(() => []);
    const c0 = def.cores.map(cor), tosta = def.tosta ? cor(def.tosta) : null, escura = def.tosta ? misturar(tosta, [0, 0, 0], 0.55) : null;
    const secaoDe = (x, z) => secoes.findIndex((s) => noSetor(Math.atan2(z, x), s.t0, s.tl));
    linhas.forEach((linha, iL) => {
      const f = r() * 50, alt = def.altura;
      const comp = linha.reduce((c, p, i) => (i ? c + Math.hypot(p[0] - linha[i - 1][0], p[1] - linha[i - 1][1]) : 0), 0);
      const hs = linha.map(([x, z]) => relevo.ler(x, z));
      const pts = linha.map(([x, z], i) => {
        const h = (hs[Math.max(0, i - 1)] + hs[i] * 2 + hs[Math.min(hs.length - 1, i + 1)]) / 4;
        return new THREE.Vector3(x, h + larg * alt * 0.22, z);
      });
      const g = tubo(pts, (v) => {
        // pontas arredondadas
        const dist = Math.min(v, 1 - v) * (padrao === 'gotas' ? 2.2 : comp / (larg * 2.2));
        const w = larg * (1 + 0.45 * ruido(v * comp * 5 + f, f) + 0.2 * ruido(v * comp * 14, f)) * Math.max(0.05, Math.sqrt(1 - (1 - clamp(dist)) ** 2));
        return [w, w * alt];
      }, this.leve ? 7 : 10, iL / linhas.length, (iL + 1) / linhas.length);
      const p = g.attributes.position, n = g.attributes.normal, col = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), ny = n.getY(i);
        let c = misturar(c0[0], c0[1 + (iL % (c0.length - 1))] ?? c0[0], 0.5 + ruido(x * 9, z * 9, f));
        if (tosta) {
          const q = passo(0.02, 0.36, ruido(x * 13 + 3, z * 13, 5) + 0.35 * ruido(x * 34, z * 34, 2)) * passo(0.1, 0.8, ny);
          c = misturar(c, tosta, q * 0.85); c = misturar(c, escura, passo(0.62, 1, q) * 0.6);
        }
        col.set(c, i * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      cortar(uvCaixa(g, 5), this.cortes, secaoDe, secoes.length).forEach((pedaco, i) => { if (pedaco) geos[i].push(pedaco); });
      pts.forEach((q) => relevo.carimbar(q.x, q.z, larg * 0.95, q.y + larg * alt * 0.8));
    });
    const mat = this.materiais.criar(def.mat);
    camada.materiais.push(mat); this.descartaveis.push(mat);
    geos.forEach((lista, i) => {
      if (!lista.length) return;
      const g = juntar(lista), malha = new THREE.Mesh(g, mat);
      malha.castShadow = malha.receiveShadow = true;
      camada.grupos[i].add(malha); this.descartaveis.push(g);
    });
  }

  /* ───────── montagem ───────── */
  /** Define quando cada camada entra. Metades correm em paralelo. */
  #roteiro() {
    this.eventos = [];
    const doce = this.sabores.every((s) => s.gosto === 'doce') && !this.sabores.some((s) => s.receita.some((c) => c.id === 'mussarela'));
    const massaDur = 0.95, forno = 1.15;
    this.massa.ini = 0; this.massa.dur = massaDur;
    this.eventos.push({ t: 0, camada: this.massa });
    let fim = massaDur, fornoIni = doce ? massaDur : 0;
    const duracao = (c) => (c.tipo === 'manta' ? 0.75 : c.tipo === 'fio' ? 0.95 : c.def.n > 150 ? 0.85 : 1);
    const passar = (lista, t0) => {
      let t = t0;
      for (const c of lista) { c.ini = t; c.dur = duracao(c); this.eventos.push({ t, camada: c }); t += c.dur * 0.78; }
      return lista.length ? t + 0.22 * lista.at(-1).dur : t0;
    };
    if (doce) {
      this.eventos.push({ t: fornoIni, forno: true });
      fim = fornoIni + forno;
      const base = fim;
      for (const mt of this.metades) fim = Math.max(fim, passar(mt.camadas, base));
    } else {
      const antes = this.metades.map((mt) => mt.camadas.filter((c) => !DEPOIS_DO_FORNO.has(c.id)));
      const depois = this.metades.map((mt) => mt.camadas.filter((c) => DEPOIS_DO_FORNO.has(c.id)));
      for (const l of antes) fim = Math.max(fim, passar(l, massaDur - 0.1));
      fornoIni = fim + 0.05;
      this.eventos.push({ t: fornoIni, forno: true });
      const base = fornoIni + forno;
      fim = base;
      for (const l of depois) fim = Math.max(fim, passar(l, base - 0.15));
    }
    this.fornoIni = fornoIni; this.fornoDur = forno; this.doce = doce;
    this.duracao = fim;
    this.eventos.sort((a, b) => a.t - b.t);
  }

  /** Leva a montagem ao instante `t` (segundos). Infinity = pronta. */
  montar(t) {
    this.t = t;
    const pm = clamp(t / this.massa.dur);
    // a bola de massa abre
    const e = 1 - (1 - pm) ** 3, estica = pm >= 1 ? 1 : e + 0.06 * Math.sin(pm * Math.PI * 2) * (1 - pm);
    const rx = lerp(0.24, 1, estica), ry = lerp(1.9, 1, passo(0, 0.85, pm));
    for (const g of this.massa.grupos) { g.scale.set(rx, ry, rx); }
    const pf = clamp((t - this.fornoIni) / this.fornoDur);
    this.calor = pf > 0 && pf < 1 ? Math.sin(Math.PI * pf) : 0;
    const assado = passo(0.15, 0.85, pf);
    for (const mt of this.materiaisDaMassa) { mt.userData.uForno.value = assado; mt.normalScale?.setScalar(lerp(0.3, 1.1, assado)); }
    for (const mt of this.metades) for (const c of mt.camadas) {
      const p = clamp((t - c.ini) / c.dur);
      const visivel = p > 0;
      for (const g of c.grupos) g.visible = visivel;
      if (!visivel) { c.pedacos.forEach((x) => { x.ultimo = -1; }); continue; }
      for (const mat of c.materiais) if (mat.defines?.USA_REV !== undefined) {
        mat.userData.uRev.value = p >= 1 ? 2 : c.tipo === 'manta' ? (1 - (1 - p) ** 2) * 1.08 : p * 1.01;
        if (c.def.queijo) mat.userData.uForno.value = assado;
      }
      for (const x of c.pedacos) x.posicionar(p);
    }
  }
  get materiaisDaMassa() { return this.massa.materiais; }

  /* ───────── separar camadas ───────── */
  separar(f, passoY = 0.19) {
    for (const mt of this.metades) mt.camadas.forEach((c, i) => {
      const y = f * passoY * (i + 1) * (mt.maior ? mt.maior / mt.camadas.length : 1);
      c.alturaExtra = y;
      for (const g of c.grupos) g.position.y = y + (c.pulo ?? 0);
    });
  }
  get niveis() { return Math.max(...this.metades.map((mt) => mt.camadas.length)); }

  /* ───────── fatia ───────── */
  /** f = 0 encaixada, 1 puxada. */
  puxar(f) {
    for (const s of this.secoes) {
      if (this.tipo === 'esfiha') {
        s.grupo.position.set(s.solta * 0.26 * f, 0.035 * f, 0);
        s.grupo.rotation.set(0, 0, s.solta * 0.1 * f);
      } else if (s.solta) {
        const g = f * f * (3 - 2 * f);
        s.grupo.position.set(0, 0.17 * g + 0.05 * Math.sin(g * Math.PI), 0.46 * g);
        s.grupo.rotation.set(0.2 * g, 0, 0);
      }
    }
  }

  liberar() {
    this.raiz.removeFromParent();
    for (const d of this.descartaveis) {
      if (d.isInstancedMesh) d.dispose();
      else if (!d.userData?.fixa) d.dispose();
    }
    this.descartaveis.length = 0;
  }
}
