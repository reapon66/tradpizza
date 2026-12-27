# Modo demo para TV: `/demo`

## Intenção
Uma TV na pizzaria fica apresentando o cardápio sozinha. O foco é cada sabor: nome, animação, descrição.

## Decidido com o cliente
- Página própria em `/demo`, com cenário feito para isso.
- Sabores em ordem sorteada, sem parar.
- Em cima diz só "Pizza" ou "Esfiha"; o destaque é o nome do sabor, que entra junto com a animação.
- Sem QR code. Sem preço e sem adicionais (regra do site).
- Só vai ao ar quando o cliente mandar.

## O que aparece
Balcão de ardósia escura com as estrelas das fotos da casa, forno a lenha aceso ao fundo e uma tábua
giratória sob um foco de luz. Os ingredientes do sabor ficam em volta da tábua. A cor do ambiente segue a família do sabor.

Cada sabor, em cerca de 20 segundos:
1. **entrada**: o nome entra grande, câmera baixa, forno à vista.
2. **montagem**: a massa abre, os ingredientes caem um a um e o nome de cada um acende.
3. **fatia**: câmera perto, a fatia sai (a esfiha parte ao meio), com o queijo esticando quando há queijo.
4. **camadas**: as camadas se separam com etiquetas. Com menos de 3 ingredientes vira **rasante**, um passeio de perto.
5. **vitrine**: inteira de novo, com descrição, ingredientes e foto pequena.
6. **troca**: o brilho do forno cobre a tela e entra o próximo.

## Regras
- Ninguém repete antes de todos os 167 passarem; a volta seguinte não começa pelo último da anterior.
- Feito para rodar dias: não acumula memória, volta sozinho se a placa de vídeo cair, pega a versão nova do site ao fim de uma volta.
- Legível de longe (menor texto perto de 32 px em 1080p) e com margem para TV que corta as bordas.
- Sem botões nem cursor. Enter ou clique põe em tela cheia; seta para a direita passa de sabor.
- Aparelho fraco recebe versão leve; sem 3D, usa as fotos.

## Abordagens
1. **3D ao vivo com os modelos do site (escolhida).** Acompanha o cardápio sozinho. Pede computador ou TV box com Chrome.
2. Vídeo gravado: roda em qualquer TV, mas precisa ser refeito a cada mudança do cardápio.
3. Fotos em sequência: as fotos têm 254 px e ficam borradas em tela cheia.
