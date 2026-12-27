import { ROTULOS } from '../data/rotulos.js';
import { descricaoUtil, titulo } from './roteiro.js';

const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...filhos) => { const e = Object.assign(document.createElement(tag), props); e.append(...filhos); return e; };

/** Textos da apresentação: nome, ingredientes que acendem, descrição e foto. */
export class Tela {
  /** `raiz` = caminho até a pasta das fotos. */
  constructor({ raiz }) {
    this.raiz = raiz;
    this.itens = [];
    $('#foto img').addEventListener('error', () => { $('#foto').hidden = true; });
  }

  apresentar(sabor, clima, lado) {
    const { principal, resto } = titulo(sabor.nome);
    document.body.dataset.clima = clima;
    document.body.dataset.lado = lado > 0 ? 'direita' : 'esquerda';
    $('#tipo').textContent = sabor.tipo === 'pizza' ? 'Pizza' : 'Esfiha';
    $('#nome').replaceChildren(...principal.split(' ').flatMap((p, i) => {
      const dentro = el('b', { textContent: p }); dentro.style.setProperty('--i', i);
      return [el('span', {}, dentro), ' '];
    }));
    $('#nome').setAttribute('aria-label', principal);
    $('#complemento').textContent = resto;
    const nomes = sabor.receita.map((c) => c.rotulo ?? ROTULOS[c.id]);
    $('#descricao').textContent = descricaoUtil(sabor.descricao, nomes);
    $('#descricao').hidden = !$('#descricao').textContent;
    this.itens = nomes.map((n) => el('li', { textContent: n }));
    $('#lista').replaceChildren(...this.itens);
    const foto = $('#foto');
    foto.hidden = !sabor.foto;
    if (sabor.foto) { foto.firstElementChild.src = this.raiz + sabor.foto; $('#fotoGrande').src = this.raiz + sabor.foto; }
    this.ajustar();
  }

  /** Maior corpo de letra em que o nome cabe sem partir palavra e o texto todo cabe na altura. */
  ajustar() {
    const nome = $('#nome'), texto = $('#texto');
    if (!nome.textContent) return;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize), altura = texto.clientHeight - parseFloat(getComputedStyle(texto).paddingBottom);
    const cabe = (t) => {
      nome.style.fontSize = `${t}rem`;
      const conteudo = [...texto.children].reduce((h, e) => { const c = getComputedStyle(e); return e.hidden ? h : h + e.offsetHeight + parseFloat(c.marginTop); }, 0);
      return nome.scrollWidth <= nome.clientWidth + 1 && nome.offsetHeight <= 34 * rem && conteudo <= altura;
    };
    let t = 14;
    while (t > 4 && !cabe(t)) t -= 0.5;
    // na entrada o nome ocupa a tela; depois recolhe para a coluna
    const c = $('#cabeca'), largura = Math.max(...[...nome.children].map((s) => s.offsetLeft + s.offsetWidth));
    texto.style.setProperty('--meio', `${innerHeight / 2 - texto.offsetTop - c.offsetTop - c.offsetHeight / 2}px`);
    texto.style.setProperty('--grande', Math.max(1, Math.min(2.1, (innerWidth * 0.88) / largura, (innerHeight * 0.8) / c.offsetHeight)).toFixed(3));
    const d = $('#descricao');
    texto.style.setProperty('--descida', `${d.hidden ? 0 : d.offsetHeight + parseFloat(getComputedStyle(d).marginTop)}px`);
  }

  cena(nome) {
    document.body.dataset.cena = nome;
    if (nome !== 'entrada' && nome !== 'montagem') this.concluir();
  }

  /** O ingrediente `i` acabou de cair. */
  acender(i) { this.itens.forEach((li, k) => { li.classList.toggle('agora', k === i); if (k === i) li.classList.add('caiu'); }); }
  concluir() { for (const li of this.itens) { li.classList.add('caiu'); li.classList.remove('agora'); } }

  clarao() { const c = $('#clarao'); c.classList.remove('vai'); void c.offsetWidth; c.classList.add('vai'); }
  pronta() { document.body.classList.add('pronta'); }
  semPalco() { document.body.classList.add('sem-3d'); $('#fotoGrande').hidden = false; }
}
