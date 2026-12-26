# Site de apresentação 3D: Tradicional Pizzaria (Santa Cruz das Palmeiras)

## Intenção
Site de apresentação da pizzaria que leva para o site de pedidos. A pessoa escolhe
o sabor e a pizza (ou esfiha) é montada em 3D na frente dela, ingrediente por ingrediente.

## Decidido com o cliente
- Modelos 3D bem-acabados e interativos, com apresentação conforme o sabor escolhido.
- Todo botão "Pedir" abre `https://tradicionalpalmeiras.agilizae.com.br/home`, direto, sem copiar nada.
- Sem preços e sem adicionais.
- Logo e fotos dos sabores vêm do site de pedidos, com o ok do cliente.
- Vai ao ar pelo GitHub Pages, só depois do ok do cliente.

## O que a página tem
1. Abertura: pizza 3D girando no espaço como planeta, com anel de ingredientes em órbita.
2. Seletor: pizza ou esfiha, salgada ou doce, busca. Pizzas também em meio a meio.
3. Palco 3D: montagem animada, girar, zoom, puxar fatia com queijo esticando, separar camadas.
4. Ao lado do 3D: nome, descrição, ingredientes e foto real.
5. Final: endereço, horário (todo dia, 18h às 23h), WhatsApp e Instagram.

## Regras
- Os ingredientes seguem o texto do cardápio; a aparência segue a foto.
- 87 pizzas e 80 esfihas, todas com receita 3D.
- Celular primeiro. Aparelho fraco recebe versão mais leve. Sem WebGL, mostra a foto.
- Respeita `prefers-reduced-motion`.

## Abordagens
1. **Biblioteca de ingredientes 3D + receitas (escolhida).** Cada ingrediente é modelado uma
   vez e os 167 sabores são montados a partir das receitas. Leve, e permite animar item a item.
2. Um modelo por sabor: 167 arquivos pesados, sem montagem animada.
3. Foto projetada num disco: rápido, mas fica chapado.

## Deixado para quem constrói
Three.js + Vite, geometria procedural, texturas geradas por script, tipografia e layout.
