/** A página publicada agora aponta para outro script? Página estranha (sem internet, tela de login do wi-fi) não conta. */
export function siteMudou(html, scriptAtual) {
  const novo = html.match(/<script[^>]+src="([^"]+)"/)?.[1];
  return !!novo && novo !== scriptAtual;
}
