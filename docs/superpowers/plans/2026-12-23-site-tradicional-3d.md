# Site 3D da Tradicional: plano de implementação

**Goal:** site estático em que cada sabor do cardápio é montado em 3D e leva ao site de pedidos.
**Architecture:** `menu.json` (cardápio) → `recipes.js` (texto vira lista de camadas) → `PizzaModel`
(massa, bases e ingredientes instanciados por seção) → `Stage` (câmera, luz, laço) → `ui` (seletor e painel).
**Tech Stack:** Vite, Three.js, JS puro, `node --test`.
**Spec:** `docs/superpowers/specs/2026-12-23-site-tradicional-3d-design.md`
**Execução:** nativa, nesta sessão (o cliente já mandou montar).

## Global Constraints
- `base: './'` no Vite: precisa rodar em `usuario.github.io/repo/`.
- URL de pedido só em `src/config.js`. Sem preço e sem adicionais em lugar nenhum.
- Nada carregado de terceiros em tempo de execução (fontes e texturas locais).

## Review Focus
- Sabor sem descrição útil (Ferrero Rocher) → ainda tem receita completa.
- Sabor sem foto (Ninho com Kinder Bueno) → painel sem imagem quebrada.
- Troca rápida de sabor no meio da montagem → não mistura ingredientes nem vaza memória.
- Busca sem acento ("brocolis", "file") → encontra.
- Rolagem da página no celular começando sobre o 3D → a página rola.

## Tarefas
1. **Dados** `scripts/build-menu.mjs`, `src/data/menu.json`, `public/fotos/*.webp`
   - Teste: 87 pizzas, 80 esfihas, ids únicos, nenhum campo de preço, foto existe ou é `null`.
2. **Receitas** `src/data/recipes.js` → `recipeFor(item): {base, layers:[{id,label}]}`
   - Teste: todo sabor tem camadas; todo `id` existe em `INGREDIENTS`; casos fixos
     (Calabresa, Portuguesa, Divina, Banoffe, Ferrero, Mousse de Limão).
3. **Massa, bases e texturas** `scripts/textures.py`, `src/three/{dough,blanket,materials}.js`
4. **Ingredientes** `src/three/ingredients/*.js` → `INGREDIENTS[id].build(ctx)`
   - Teste: todo ingrediente gera geometria sem NaN.
5. **Modelo e animação** `src/three/{pizza,stage,timeline,strands}.js`
   - montar, puxar fatia, separar camadas, meio a meio, destacar ingrediente.
6. **Página** `index.html`, `src/style.css`, `src/ui/*.js`, `src/main.js`
7. **Verificação** desktop, celular, sem WebGL, movimento reduzido.
8. **GitHub Pages** `.github/workflows/deploy.yml`, `README.md`
