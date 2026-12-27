/** Tempo de cada cena, em segundos. Mexa aqui para deixar a apresentação mais calma ou mais rápida. */
export const RITMO = {
  entrada: 1.1,
  montagem: 0.6, // velocidade: 1 = igual ao site, menor = mais devagar, para dar tempo de ler
  fatia: 3.9,
  camadas: 4.8,
  rasante: 4.4,
  vitrine: 6.8,
  troca: 0.6,
};

/** Divide um sabor em cenas emendadas. `montagem` = duração da montagem do modelo, em segundos. */
export function roteiro({ montagem, ingredientes }) {
  const cenas = [
    ['entrada', RITMO.entrada],
    ['montagem', montagem / RITMO.montagem],
    ['fatia', RITMO.fatia],
    ingredientes >= 3 ? ['camadas', RITMO.camadas] : ['rasante', RITMO.rasante],
    ['vitrine', RITMO.vitrine],
    ['troca', RITMO.troca],
  ];
  let t = 0;
  return cenas.map(([nome, dura]) => { const ini = t; t += dura; return { nome, ini, fim: t }; });
}

export const cenaEm = (cenas, t) => cenas.find((c) => t < c.fim) ?? cenas.at(-1);

/** Quando a descrição só repete o único ingrediente ("Nutella original"), a lista já diz tudo. */
export const descricaoUtil = (descricao, nomes) => (nomes.length === 1 && nomes[0].toLowerCase() === descricao.toLowerCase() ? '' : descricao);

/** "Divina (costela com queijo coalho)" → nome grande e complemento. */
export function titulo(nome) {
  const [, principal, resto] = nome.match(/^(.*?)(?:\s*\((.+)\))?$/);
  return { principal, resto: resto ?? '' };
}
