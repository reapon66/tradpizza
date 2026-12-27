# Tradicional Pizzaria

Site de apresentação da Tradicional Pizzaria, de Santa Cruz das Palmeiras. A pessoa escolhe um dos 167 sabores, vê a pizza ou a esfiha ser montada em 3D e segue para o site de pedidos.

## Rodar no computador

Precisa do Node 22 ou mais novo.

```bash
npm install
npm run dev
```

`npm test` confere cardápio, receitas e modelos 3D. `npm run build` gera a versão final em `dist/`.

## Colocar no ar pelo GitHub Pages

1. Crie um repositório no GitHub e envie esta pasta para a branch `main`.
2. No repositório, abra **Settings → Pages** e, em **Source**, escolha **GitHub Actions**.
3. Pronto: cada envio para a `main` testa, monta e publica o site. O endereço aparece na aba **Actions**.

## Modo TV

Abra `/demo` no navegador do computador ou TV box ligado na TV. Ele apresenta todos os sabores em ordem sorteada, sem parar, e só repete depois que todos passaram (cerca de 70 minutos por volta).

- **Tela cheia:** Enter ou clique. Para já abrir em tela cheia ao ligar o aparelho, use o Chrome em modo quiosque: `google-chrome --kiosk https://reapon66.github.io/tradpizza/demo/`
- **Pular sabor:** seta para a direita.
- **Aparelho fraco:** se engasgar, abra `/demo/?leve`.
- **Cardápio novo:** ao fim de cada volta a página confere se o site foi publicado de novo e se atualiza sozinha.

## Onde mudar cada coisa

| O quê | Onde |
| --- | --- |
| Horário, telefone, endereço, link de pedidos, sabor da abertura | `src/config.js` |
| Sabores, descrições e receitas | `src/data/cardapio.js` |
| Nome dos ingredientes | `src/data/rotulos.js` |
| Forma e cor de cada ingrediente em 3D | `src/three/ingredientes.js` |
| Tempo de cada cena na TV | `src/demo/roteiro.js` |
| Cenário da TV | `src/demo/cenario.js` |
| Fotos dos sabores | `public/fotos/` (mesmo nome do `id` do sabor) |

### Acrescentar um sabor

Copie uma linha parecida em `src/data/cardapio.js`, troque o nome, a descrição e a receita, e coloque a foto em `public/fotos/`. A receita é a ordem em que os ingredientes caem. Depois rode `npm test`: ele avisa se faltar foto ou se algum ingrediente ainda não existir em 3D.

### Link direto para um sabor

Coloque o `id` do sabor depois do `#`, por exemplo `/#pizza-calabresa`. Serve para divulgar um sabor no Instagram ou no WhatsApp.

## Texturas

As imagens em `public/tex/` são geradas por `scripts/texturas.py` (Python com `numpy`, `scipy` e `pillow`). Só é preciso rodar de novo para mudar a aparência da massa, do queijo ou dos molhos.
