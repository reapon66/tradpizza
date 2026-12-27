/** Sorteio de baralho: todo mundo sai uma vez antes de alguém repetir. */
export class Baralho {
  constructor(itens, acaso = Math.random) {
    this.itens = [...itens]; this.acaso = acaso;
    this.monte = this.#embaralhar();
    this.voltas = 0; this.ultimo = null;
  }

  #embaralhar() {
    const m = [...this.itens];
    for (let i = m.length - 1; i > 0; i--) {
      const j = Math.floor(this.acaso() * (i + 1));
      [m[i], m[j]] = [m[j], m[i]];
    }
    return m;
  }

  proximo() {
    if (!this.monte.length) {
      this.monte = this.#embaralhar();
      this.voltas++;
      // a emenda entre duas voltas também não repete (a carta de cima é a última da lista)
      if (this.monte.length > 1 && this.monte.at(-1) === this.ultimo) this.monte.unshift(this.monte.pop());
    }
    return (this.ultimo = this.monte.pop());
  }
}
