const NS = 'http://www.w3.org/2000/svg';

/** Nome de cada camada, ligado a ela por um fio, quando a pizza está separada. */
export class Etiquetas {
  constructor(palco) {
    this.palco = palco;
    this.raiz = document.querySelector('#etiquetas'); this.guias = document.querySelector('#guias');
    this.itens = [];
  }
  montar(modelo) {
    this.limpar();
    const duas = modelo.metades.length === 2;
    const nova = (camada, texto, lado) => {
      const span = document.createElement('span'), linha = document.createElementNS(NS, 'path');
      span.textContent = texto; this.raiz.append(span); this.guias.append(linha);
      this.itens.push({ camada, lado, span, linha, w: span.offsetWidth, h: span.offsetHeight });
    };
    nova(modelo.massa, 'Massa', -1);
    modelo.metades.forEach((mt, k) => mt.camadas.forEach((c, i) => nova(c, c.rotulo, duas ? (k ? 1 : -1) : i % 2 ? -1 : 1)));
  }
  limpar() { this.raiz.replaceChildren(); this.guias.replaceChildren(); this.itens = []; }

  atualizar() {
    const f = this.palco.fSeparar;
    const op = Math.max(0, (f - 0.55) / 0.45);
    this.raiz.style.opacity = this.guias.style.opacity = op;
    if (!op || !this.itens.length) return;
    const q = this.raiz.getBoundingClientRect(), beira = q.width > 520 ? 14 : 6;
    for (const lado of [-1, 1]) {
      const l = this.itens.filter((i) => i.lado === lado);
      for (const i of l) { const p = this.palco.pontoDaCamada(i.camada, lado, 0.74); i.px = p.x - q.left; i.py = p.y - q.top; i.y = i.py - i.h / 2; }
      l.sort((a, b) => a.y - b.y);
      // empurra para não encavalar
      for (let n = 1; n < l.length; n++) l[n].y = Math.max(l[n].y, l[n - 1].y + l[n - 1].h + 4);
      const sobra = l.length ? l.at(-1).y + l.at(-1).h - (q.height - 66) : 0;
      if (sobra > 0) for (let n = l.length - 1, teto = Infinity; n >= 0; n--) { l[n].y = Math.min(l[n].y, n === l.length - 1 ? l[n].y - sobra : teto); teto = l[n].y - (l[n - 1]?.h ?? 0) - 4; }
      for (const i of l) {
        const x = lado < 0 ? beira : q.width - beira - i.w, y = Math.max(0, i.y);
        i.span.style.transform = `translate(${x}px, ${y}px)`;
        const sx = lado < 0 ? x + i.w + 3 : x - 3, sy = y + i.h / 2;
        const livre = (i.px - sx) * -lado > 12;
        i.linha.setAttribute('d', livre ? `M${sx} ${sy}L${sx - lado * 10} ${sy}L${i.px} ${i.py}` : '');
      }
    }
  }
}
