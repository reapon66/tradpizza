/** Girar, inclinar e aproximar com mouse, dedo ou teclado, sem roubar a rolagem da página. */
export function gestos(area, palco, { aoTocar } = {}) {
  const dedos = new Map();
  let andou = 0, pinca = 0, inicio = 0;
  const soltar = (e) => {
    if (!dedos.delete(e.pointerId)) return;
    if (!dedos.size) {
      palco.arrastando = false; area.classList.remove('pegando');
      if (e.type === 'pointerup' && andou < 7 && performance.now() - inicio < 450) aoTocar?.(e.clientX, e.clientY);
    }
    pinca = 0;
  };
  area.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    if (!dedos.size) { andou = 0; inicio = performance.now(); }
    dedos.set(e.pointerId, [e.clientX, e.clientY]);
    area.setPointerCapture(e.pointerId);
    palco.arrastando = true; area.classList.add('pegando');
  });
  area.addEventListener('pointermove', (e) => {
    const d = dedos.get(e.pointerId);
    if (!d) return;
    const dx = e.clientX - d[0], dy = e.clientY - d[1];
    d[0] = e.clientX; d[1] = e.clientY;
    andou += Math.abs(dx) + Math.abs(dy);
    if (dedos.size === 2) {
      const [a, b] = [...dedos.values()], q = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinca) palco.darZoom(q / pinca);
      pinca = q;
    } else palco.arrastar(dx, e.pointerType === 'touch' ? 0 : dy);
  });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) area.addEventListener(t, soltar);
  // pinça do touchpad chega como ctrl + roda; a roda comum continua rolando a página
  area.addEventListener('wheel', (e) => { if (e.ctrlKey) { e.preventDefault(); palco.darZoom(Math.exp(-e.deltaY * 0.01)); } }, { passive: false });
  area.addEventListener('keydown', (e) => {
    const p = { ArrowLeft: [-28, 0], ArrowRight: [28, 0], ArrowUp: [0, -28], ArrowDown: [0, 28] }[e.key];
    if (p) { e.preventDefault(); palco.arrastar(...p); palco.vGiro = 0; }
    else if (e.key === '+' || e.key === '=') palco.darZoom(1.2);
    else if (e.key === '-') palco.darZoom(1 / 1.2);
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); aoTocar?.(); }
  });
}
