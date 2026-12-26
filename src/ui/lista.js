import { CARDAPIO } from '../data/cardapio.js';
import { buscar } from '../busca.js';

const BASE = import.meta.env.BASE_URL;
const $ = (s, r = document) => r.querySelector(s);

/** Lista de sabores: abas, busca e a folha de tela cheia no celular. */
export class Lista {
  constructor(aoEscolher) {
    this.aoEscolher = aoEscolher;
    this.raiz = $('#escolha'); this.lista = $('#lista'); this.campo = $('#busca');
    this.tipo = 'pizza'; this.gosto = 'salgada'; this.atuais = new Set();
    for (const b of this.raiz.querySelectorAll('[data-tipo], [data-gosto]')) {
      b.addEventListener('click', () => {
        if (b.dataset.tipo) this.tipo = b.dataset.tipo; else this.gosto = b.dataset.gosto;
        this.campo.value = '';
        this.desenhar();
      });
    }
    this.campo.addEventListener('input', () => this.desenhar());
    this.campo.addEventListener('focus', () => { if (matchMedia('(max-width: 820px)').matches) this.abrir(); });
    this.campo.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); $('.sabor', this.lista)?.click(); }
    });
    $('#fecharLista').addEventListener('click', () => this.fechar());
    this.raiz.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.aberta) { e.preventDefault(); this.fechar(); } });
    matchMedia('(max-width: 820px)').addEventListener('change', () => this.fechar());
    this.lista.addEventListener('click', (e) => {
      const b = e.target.closest('.sabor');
      if (!b) return;
      const era = this.aberta;
      this.fechar();
      this.aoEscolher(b.dataset.id, era);
    });
    this.desenhar();
  }

  get aberta() { return this.raiz.classList.contains('aberta'); }
  abrir() {
    if (this.aberta) return;
    this.raiz.classList.add('aberta'); document.body.classList.add('lista-aberta');
    // o resto da página fica fora do teclado e do leitor de tela
    for (const el of document.querySelectorAll('.topo, .abertura, .cena, .ficha, .loja, .rodape')) el.inert = true;
    this.desenhar();
  }
  fechar() {
    if (!this.aberta) return;
    this.raiz.classList.remove('aberta'); document.body.classList.remove('lista-aberta');
    for (const el of document.querySelectorAll('[inert]')) el.inert = false;
    this.campo.value = ''; this.campo.blur();
    this.desenhar();
  }

  marcar(ids) {
    this.atuais = new Set(ids);
    for (const b of this.lista.querySelectorAll('.sabor')) b.setAttribute('aria-current', this.atuais.has(b.dataset.id));
    this.#mostrarAtual();
  }
  /** Vai para a aba onde o sabor mora. */
  irPara(sabor) {
    if (this.tipo !== sabor.tipo || this.gosto !== sabor.gosto) { this.tipo = sabor.tipo; this.gosto = sabor.gosto; this.desenhar(); }
  }
  #mostrarAtual() {
    const b = $('.sabor[aria-current="true"]', this.lista);
    if (!b) return;
    const l = this.lista, r = b.getBoundingClientRect(), q = l.getBoundingClientRect();
    if (l.scrollWidth > l.clientWidth + 4) l.scrollBy({ left: r.left - q.left - (q.width - r.width) / 2, behavior: 'smooth' });
    else if (r.top < q.top || r.bottom > q.bottom) l.scrollBy({ top: r.top - q.top - q.height / 2 });
  }

  desenhar() {
    const texto = this.campo.value.trim();
    for (const b of this.raiz.querySelectorAll('[data-tipo]')) b.setAttribute('aria-pressed', !texto && b.dataset.tipo === this.tipo);
    for (const b of this.raiz.querySelectorAll('[data-gosto]')) b.setAttribute('aria-pressed', !texto && b.dataset.gosto === this.gosto);
    const itens = texto ? buscar(texto) : CARDAPIO.filter((s) => s.tipo === this.tipo && s.gosto === this.gosto);
    const grupos = new Map();
    for (const s of itens) { if (!grupos.has(s.categoria)) grupos.set(s.categoria, []); grupos.get(s.categoria).push(s); }
    const f = document.createDocumentFragment();
    for (const [nome, sabores] of grupos) {
      if (grupos.size > 1) { const h = document.createElement('h3'); h.textContent = nome; f.append(h); }
      for (const s of sabores) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'sabor'; b.dataset.id = s.id;
        b.setAttribute('aria-current', this.atuais.has(s.id));
        if (s.foto) {
          const img = document.createElement('img');
          Object.assign(img, { src: BASE + s.foto, alt: '', width: 50, height: 50, loading: 'lazy', decoding: 'async' });
          b.append(img);
        } else { const i = document.createElement('i'); i.textContent = s.nome[0]; b.append(i); }
        const n = document.createElement('span'); n.textContent = s.nome; b.append(n);
        f.append(b);
      }
    }
    if (!itens.length) { const p = document.createElement('p'); p.className = 'vazio'; p.textContent = `Nenhum sabor com “${texto}”. Tente outro nome ou um ingrediente.`; f.append(p); }
    this.lista.replaceChildren(f);
    this.lista.scrollTo(0, 0);
    if (!texto) this.#mostrarAtual();
  }
}
