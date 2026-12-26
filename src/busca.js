import { CARDAPIO, semAcento } from './data/cardapio.js';
import { ROTULOS } from './data/rotulos.js';

const limpar = (t) => semAcento(t).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const indice = CARDAPIO.map((s) => ({
  s, nome: limpar(s.nome), tudo: ` ${limpar([s.nome, s.descricao, s.categoria, ...s.receita.map((c) => c.rotulo ?? ROTULOS[c.id])].join(' '))}`,
}));

/** Busca por nome ou ingrediente, sem ligar para acento. Quem casa pelo nome vem primeiro. */
export function buscar(texto) {
  const termos = limpar(texto).split(' ').filter(Boolean);
  if (!termos.length) return [];
  return indice
    .filter(({ tudo }) => termos.every((t) => tudo.includes(` ${t}`)))
    .map((i) => ({ ...i, peso: termos.every((t) => ` ${i.nome}`.includes(` ${t}`)) ? 0 : 1 }))
    .sort((a, b) => a.peso - b.peso)
    .map(({ s }) => s);
}
