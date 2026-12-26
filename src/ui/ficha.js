import { ROTULOS } from '../data/rotulos.js';
import { LOJA } from '../config.js';

const BASE = import.meta.env.BASE_URL;
const el = (tag, props = {}, ...filhos) => { const e = Object.assign(document.createElement(tag), props); e.append(...filhos.filter(Boolean)); return e; };

const pedir = () => el('a', { className: 'botao botao-pedir', href: LOJA.pedidos, target: '_blank', rel: 'noopener', textContent: 'Pedir online' });

/** Painel com nome, descrição, ingredientes na ordem da montagem e a foto do cardápio. */
export class Ficha {
  constructor({ aoIngrediente, aoTrocar }) {
    this.raiz = document.querySelector('#ficha');
    this.aoIngrediente = aoIngrediente; this.aoTrocar = aoTrocar;
    this.fichas = [];
  }

  #ingredientes(sabor, metade) {
    const botoes = sabor.receita.map((c, i) => {
      const b = el('button', { type: 'button', textContent: c.rotulo ?? ROTULOS[c.id] });
      b.addEventListener('click', () => this.aoIngrediente(metade, i));
      return b;
    });
    this.fichas[metade] = botoes;
    return el('ul', { className: 'ingredientes' }, ...botoes.map((b) => el('li', {}, b)));
  }

  mostrar({ a, b, meio, alvo }) {
    this.fichas = [];
    if (!meio) {
      const img = a.foto && el('img', { src: BASE + a.foto, alt: `Foto de ${a.nome}`, width: 254, height: 254, decoding: 'async' });
      const fig = img && el('figure', {}, img, el('figcaption', { textContent: 'Foto do cardápio' }));
      img?.addEventListener('error', () => fig.remove());
      this.raiz.replaceChildren(...[
        el('h2', { textContent: a.nome }), el('p', { className: 'familia', textContent: a.categoria }),
        el('p', { className: 'descricao', textContent: a.descricao }), this.#ingredientes(a, 0), pedir(), fig,
      ].filter(Boolean));
      return;
    }
    const metade = (s, i) => {
      const ativa = alvo === i;
      if (!s) return el('div', { className: 'metade vaga-metade ativa' }, el('h3', { textContent: 'Outra metade' }), el('p', { className: 'descricao', textContent: 'Escolha o segundo sabor na lista.' }));
      const t = el('button', { type: 'button', className: 'trocar', textContent: ativa ? 'Escolha na lista' : 'Trocar esta metade', disabled: ativa });
      t.addEventListener('click', () => this.aoTrocar(i));
      return el('div', { className: `metade${ativa ? ' ativa' : ''}` }, el('h3', { textContent: s.nome }), el('p', { className: 'descricao', textContent: s.descricao }), this.#ingredientes(s, i), t);
    };
    this.raiz.replaceChildren(el('h2', { textContent: 'Meio a meio' }), metade(a, 0), metade(b, 1), pedir());
  }

  /** Durante a montagem, acende cada ingrediente quando ele cai. */
  preparar() { for (const l of this.fichas) for (const b of l ?? []) { b.classList.add('falta'); b.classList.remove('agora'); } }
  acender(metade, i) {
    this.fichas[metade]?.forEach((b, k) => { b.classList.toggle('agora', k === i); if (k === i) b.classList.remove('falta'); });
  }
  concluir() { for (const l of this.fichas) for (const b of l ?? []) b.classList.remove('falta', 'agora'); }
}
