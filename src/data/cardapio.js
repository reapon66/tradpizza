/**
 * Cardápio da Tradicional (Santa Cruz das Palmeiras).
 * Cada linha: Nome | descrição | receita
 *
 * Receita = camadas na ordem em que entram na pizza:
 *   id            ingrediente da biblioteca 3D (ver src/three/ingredientes.js)
 *   id:variante   jeito de aplicar (riscos, grade, gotas, centro)
 *   id=Rótulo     troca o nome mostrado na tela ("_" vira espaço)
 */
const TEXTO = {
  'pizza/salgada/Pizzas salgadas': `
Bauru | Molho especial, presunto, mussarela, tomate, azeitona e orégano | molho presunto mussarela tomate azeitona oregano
Calabresa | Molho especial, mussarela, calabresa, cebola, azeitona e orégano | molho mussarela calabresa cebola azeitona oregano
Divina (costela com queijo coalho) | Molho especial, mussarela, costela desfiada, catupiry, queijo coalho, cheiro-verde, azeitona e orégano | molho mussarela costela catupiry:gotas coalho azeitona cheiroverde oregano
Lombo Canadense | Molho especial, mussarela, lombo canadense, catupiry, azeitona e orégano | molho mussarela lombo catupiry:riscos azeitona oregano
Mussarela | Molho especial, mussarela, tomate, finalizada com orégano e azeitona | molho mussarela tomate azeitona oregano
Dois Queijos | Molho especial, mussarela, catupiry, azeitona e orégano | molho mussarela catupiry:gotas azeitona oregano
Três Queijos | Molho especial, mussarela, catupiry, provolone, azeitona e orégano | molho mussarela provolone catupiry:riscos azeitona oregano
Quatro Queijos | Molho especial, mussarela, catupiry, parmesão, provolone, azeitona e orégano | molho mussarela provolone catupiry:gotas parmesao azeitona oregano
Frango com Catupiry | Molho especial, frango, mussarela, catupiry, azeitona e orégano | molho mussarela frango catupiry:riscos azeitona oregano
Frango com Cheddar | Molho especial, frango, mussarela, cheddar, azeitona e orégano | molho mussarela frango cheddar:gotas azeitona oregano
Bacon | Molho especial, mussarela, bacon, tomate, azeitona e orégano | molho mussarela tomate bacon azeitona oregano
Portuguesa | Molho especial, mussarela, presunto, ovo, milho, ervilha, palmito e orégano | molho mussarela presunto palmito ovo milho ervilha oregano
Doritos | Molho especial, mussarela, frango, cheddar e Doritos | molho mussarela frango cheddar:gotas doritos
Milho Bacon | Molho especial, mussarela, milho, bacon, catupiry, azeitona e orégano | molho mussarela milho bacon catupiry:riscos azeitona oregano
Milho Catupiry | Molho especial, mussarela, milho, catupiry, finalizada com orégano e azeitona | molho mussarela milho catupiry:riscos azeitona oregano
Baiana | Molho especial, mussarela, cebola, calabresa, ovo, pimenta, azeitona e orégano | molho mussarela calabresa cebola ovo pimenta azeitona oregano
Margherita | Molho especial, mussarela, provolone, manjericão, tomate, azeitona e orégano | molho mussarela provolone tomate manjericao azeitona oregano
Caipira | Molho especial, mussarela, frango, milho, catupiry, azeitona e orégano | molho mussarela frango milho catupiry:riscos azeitona oregano
Abobrinha | Molho especial, mussarela, abobrinha, catupiry, azeitona e orégano | molho mussarela abobrinha catupiry:riscos azeitona oregano
Palmito | Molho especial, mussarela, palmito, catupiry, azeitona e orégano | molho mussarela palmito catupiry:riscos azeitona oregano
Brócolis com Bacon | Molho especial, mussarela, brócolis, catupiry, bacon e azeitona | molho mussarela brocolis catupiry:gotas bacon azeitona
Strogonoff de Carne | Molho especial, mussarela, strogonoff, catupiry, batata palha e azeitona | molho mussarela strogcarne catupiry:gotas batatapalha azeitona
Strogonoff de Frango | Molho especial, mussarela, strogonoff, catupiry, batata palha e azeitona | molho mussarela strogfrango catupiry:gotas batatapalha azeitona
Camarão | Molho especial, mussarela, camarão ao molho, catupiry e azeitona | molho mussarela camarao catupiry:riscos azeitona
Atum | Molho especial, mussarela, atum, cebola e azeitona | molho mussarela atum cebola azeitona
Atum com Catupiry | Molho especial, mussarela, atum, cebola, catupiry e azeitona | molho mussarela atum cebola catupiry:riscos azeitona
Pepperoni | Molho especial, mussarela, pepperoni, catupiry e azeitona | molho mussarela pepperoni catupiry:gotas azeitona
Lord | Molho especial, mussarela, queijo prato, bacon, cheddar, barbecue e azeitona | molho mussarela prato bacon cheddar:gotas barbecue:riscos azeitona
Frango Supremo | Molho especial, mussarela, frango, catupiry, milho, bacon, palmito, batata palha e azeitona | molho mussarela frango palmito catupiry:gotas milho bacon batatapalha azeitona
Costela BBQ | Molho especial, mussarela, costela, catupiry, barbecue, pimenta biquinho e azeitona | molho mussarela costela catupiry:gotas barbecue:riscos biquinho azeitona
Filé Mignon aos Quatro Queijos | Molho especial, mussarela, filé mignon, parmesão, provolone, catupiry, finalizada com orégano e azeitona | molho mussarela provolone file catupiry:gotas parmesao azeitona oregano
Sensação | Molho especial, mussarela, calabresa, catupiry, bacon, tomate e azeitona | molho mussarela calabresa tomate catupiry:gotas bacon azeitona
Philadelfia | Molho especial, mussarela, lombo defumado, cream cheese, geleia de abacaxi e azeitona | molho mussarela lombo=Lombo_defumado creamcheese:gotas geleiaabacaxi azeitona
Chicken BBQ | Molho especial, mussarela, frango, cream cheese, molho barbecue, azeitona e gergelim | molho mussarela frango creamcheese:riscos barbecue:riscos azeitona gergelim
Brócolis | Molho artesanal, mussarela, brócolis e catupiry | molho=Molho_artesanal mussarela brocolis catupiry:riscos
Burrata | Molho especial, mussarela, tomate, parmesão, sensacional Burrata 150g, finalizada com molho pesto de manjericão | molho mussarela tomate parmesao burrata pesto
Calabresa Especial | Molho artesanal, mussarela, calabresa fatiada, catupiry legítimo | molho=Molho_artesanal mussarela calabresa catupiry:grade
Carne Seca Especial | Molho artesanal, mussarela, carne seca desfiada, catupiry, pimenta biquinho e queijo coalho | molho=Molho_artesanal mussarela carneseca catupiry:gotas coalho biquinho
Cinco Queijos | Massa coberta com nosso molho artesanal, mussarela, catupiry, provolone, parmesão e a autenticidade do queijo gorgonzola | molho=Molho_artesanal mussarela provolone gorgonzola catupiry:gotas parmesao
Costela Gaúcha | Molho artesanal, mussarela, costela bovina desfiada, catupiry original, farofa artesanal, bacon, orégano e azeitonas | molho=Molho_artesanal mussarela costela catupiry:gotas bacon farofa azeitona oregano
Cremosinha | Molho especial, mussarela, frango, cheddar, cream cheese, bacon, azeitona e orégano | molho mussarela frango cheddar:gotas creamcheese:gotas bacon azeitona oregano
Filé com Fritas | Molho especial, mussarela, batata frita, catupiry, filé mignon de respeito, finalizada com azeitona e orégano | molho mussarela file fritas catupiry:gotas azeitona oregano
Filé Mignon com Gorgonzola | Molho artesanal, mussarela, filé mignon, catupiry e pedaços de gorgonzola | molho=Molho_artesanal mussarela file catupiry:gotas gorgonzola
Fritas com Cheddar e Bacon | Molho de tomate artesanal, batata frita, cheddar legítimo, finalizada com bacon crocante, azeitona e orégano | molho=Molho_artesanal fritas cheddar:gotas bacon azeitona oregano
Linguiça com Queijo Colonial | Molho artesanal, mussarela, linguiça toscana defumada, queijo colonial, orégano e azeitonas | molho=Molho_artesanal mussarela linguica colonial azeitona oregano
Margherita Especial | Molho especial, mussarela, tomate, provolone, finalizada com nosso molho pesto especial | molho mussarela provolone tomate pesto
Queijo Brie com Geleia de Pimenta | Molho de tomate artesanal, mussarela, lascas de queijo brie em cada fatia, finaliza com geleia de pimenta, azeitona e orégano | molho=Molho_artesanal mussarela brie geleiapimenta azeitona oregano
Ruffles | Massa de longa fermentação, molho artesanal, mussarela, frango desfiado, catupiry, muito cheddar, finalizada com a crocância da batata Ruffles! | molho=Molho_artesanal mussarela frango catupiry:gotas cheddar:gotas ruffles
`,
  'pizza/doce/Pizzas doces': `
Brigadeiro | Chocolate preto ou branco com granulado | chocolate=Chocolate_preto_ou_branco granulado
Prestígio | Chocolate preto ou branco com coco ralado | chocolate=Chocolate_preto_ou_branco coco
Paçoca com Doce de Leite | Doce de leite Santa Maria (uma delícia) e paçoca | docedeleite pacoca
Bom Bom | Chocolate preto ou branco com bombom | chocolate=Chocolate_preto_ou_branco bombom
Mesclado | Chocolate preto e branco | mesclado=Chocolate_preto_e_branco
Oreo | Chocolate ao leite com pedaços de Oreo e mini Oreo | chocolate oreo minioreo
KitKat | Chocolate ao leite com pedaços de KitKat | chocolate kitkat
M&M | Chocolate ao leite com M&M | chocolate mm
Chocolate com Morango | Chocolate ao leite com fatias de morango | chocolate morango
Uva Verde | Chocolate branco com uvas verdes e um toque de calda de chocolate | branco uva calda
Confete | Chocolate preto ou branco com confete | chocolate=Chocolate_preto_ou_branco confete
Tortuguita com M&M | Chocolate ao leite com Tortuguitas, finalizada com uma porção de M&M | chocolate tortuguita mm
Marshmallow com KitKat | Mesclado com pedaços de KitKat e marshmallow maçaricado | mesclado kitkat marshmallow
Oreo com Ouro Branco | Mesclado com biscoito Oreo e fatias de Ouro Branco | mesclado oreo bombom=Ouro_Branco
Banoffe | Doce de leite, banana, finalizada com canela | docedeleite banana canela
Kinder Bueno com Morango | Chocolate ao leite, Kinder Bueno e morangos frescos | chocolate kinderbueno morango
Kinder Ovo com Maltine Rocks | Chocolate mesclado, Maltine Rocks e Kinder Ovo | mesclado maltine kinderovo
Mousse de Maracujá | Uma explosão de sabor que mistura o docinho do chocolate ao leite com o azedinho do maracujá e a cremosidade do nosso mousse! | chocolate moussemaracuja
Ninho com Kinder Bueno e Morango | Base cremosa de Ninho, morangos frescos e o bombom que todo mundo ama, Kinder Bueno | ninho morango kinderbueno
Banana Nevada | Chocolate branco maçaricado e fatias de bananas | brancotostado banana
Camafeu | Doce de leite Santa Maria, chocolate branco maçaricado, finalizado com nozes. O verdadeiro docinho Camafeu | docedeleite brancofio:riscos nozes
Ferrero Rocher | Chocolate ao leite, Ferrero Rocher e amendoim triturado | chocolate ferrero amendoim
Ferrero Rocher com Morango | Chocolate ao leite, Ferrero Rocher, morango e amendoim triturado | chocolate morango ferrero amendoim
Galak com Morango | Base de chocolate branco, muuuito leite em pó, chocolate Galak e fatias de morango | branco morango galak leiteninho=Leite_em_pó
Gramadense | Chocolate branco, morangos, finalizado com Nutella | branco morango nutellafio:riscos
Kinder Ovo com KitKat | Chocolate mesclado, Kinder Ovo e KitKat branco | mesclado kitkatbranco kinderovo
Kinder Ovo com M&M | Chocolate mesclado, Kinder Ovo e M&M | mesclado kinderovo mm
Maltine Rocks | Chocolate ao leite mesclado com chocolate branco, Ovomaltine em pó, coberto por Ovomaltine Rocks e finalizada com um toque especial de calda de chocolate | mesclado ovomaltine maltine calda
Mousse de Limão | Massa crocante, mousse de limão cremoso, finalizado com chocolate branco maçaricado e raspas de limão siciliano | mousselimao brancofio:riscos raspaslimao
Nutella com Leite Ninho | Nutella original com leite Ninho | nutella leiteninho
Pistache com Avelã | Creme de pistache e avelã com um toque final de pistache triturado por cima | avela pistachefio:riscos pistache
Pistachio | Um delicioso creme de pistache, finalizado com um toque especial de pistache triturado por cima | cremepistache pistache
Rafaello | Chocolate branco, bombom Raffaello e coco ralado | branco raffaello coco
Raffa Nutt | Nutella original, pedaços de bombons Raffaello, finalizada com Kinder Ovos | nutella raffaello kinderovo
Raffaello com Morango | Chocolate branco, bombom Raffaello, morangos picados e coco ralado | branco morango raffaello coco
Tentação | Uma deliciosa base de chocolate mesclado, fatias de morango fresquinho e pedaços de Ouro Branco | mesclado morango bombom=Ouro_Branco
Nutella | Nutella original | nutella
Nutella com Oreo | Nutella original com bolachas mini Oreo | nutella minioreo
Nutella com Morango | Nutella original com fatias de morangos frescos | nutella morango
`,
  'esfiha/salgada/Esfihas salgadas tradicionais': `
Bacon | Base de mussarela e bacon | mussarela bacon
Calabresa | Base de mussarela, calabresa fatiada | mussarela calabresa
Calabresa Acebolada | Base de mussarela, calabresa fatiada e cebola | mussarela calabresa cebola
Calabresa Catupiry | Base de mussarela, calabresa fatiada, finalizada com riscos de catupiry legítimo | mussarela calabresa catupiry:grade
Carne | Nossa tradicional carne moída, bem temperada e suculenta, preparada com aquele sabor que combina perfeitamente com a nossa massa | carnemoida
Milho Catupiry | Base de mussarela, milho e catupiry legítimo | mussarela milho catupiry:grade
Presunto e Queijo | Base de presunto Perdigão ralado e mussarela | presunto=Presunto_ralado mussarela
Queijo | Uma generosa camada de mussarela de ótima qualidade | mussarela
Dois Queijos | Base de mussarela e catupiry legítimo | mussarela catupiry:grade
Frango Catupiry | Base de mussarela, frango desfiado temperadinho, catupiry legítimo | mussarela frango catupiry:grade
Frango Cheddar | Base de mussarela, frango desfiado temperadinho, cheddar Scala | mussarela frango cheddar:grade
Lombo | Base de mussarela, lombo fatiado e catupiry legítimo | mussarela lombo=Lombo_fatiado catupiry:grade
Mussarela | Base de mussarela e tomates fatiados | mussarela tomate
Portuguesa | Base de presunto ralado Perdigão, milho, palmito, ervilha, ovo e mussarela | mussarela presunto=Presunto_ralado palmito ovo milho ervilha
Três Queijos | Base de mussarela, provolone e catupiry legítimo | mussarela provolone catupiry:grade
`,
  'esfiha/salgada/Esfihas salgadas especiais': `
Atum | Base de mussarela, atum e cebola | mussarela atum cebola
Brócolis com Bacon | Base de mussarela, brócolis, catupiry legítimo e bacon | mussarela brocolis catupiry:grade bacon
Carne com Queijo | Nossa deliciosa carne moída, bem temperada e suculenta, e mussarela | carnemoida mussarela:centro
Carne Seca | Base de mussarela, carne seca desfiada e catupiry legítimo | mussarela carneseca catupiry:grade
Cinco Queijos | Base de mussarela, provolone, parmesão e catupiry legítimo | mussarela provolone catupiry:grade parmesao
Costela BBQ | Base de mussarela, costela bovina desfiada, catupiry legítimo e molho barbecue defumado | mussarela costela catupiry:grade barbecue:riscos
Divina | Mussarela, costela bovina desfiada, catupiry e queijo coalho. Uma das queridinhas | mussarela costela catupiry:grade coalho
Doritos | Base de mussarela, frango desfiado temperadinho, cheddar Scala e Doritos | mussarela frango cheddar:gotas doritos
Frango Bacon | Base de mussarela, frango desfiado temperadinho, catupiry legítimo e bacon | mussarela frango catupiry:grade bacon
Linguiça com Queijo Colonial | Base de mussarela, linguiça toscana defumada, queijo colonial | mussarela linguica colonial
Lord | Base de mussarela, bacon, cheddar, queijo prato e molho barbecue defumado | mussarela prato bacon cheddar:gotas barbecue:riscos
Margherita | Base de mussarela, tomate, provolone e manjericão fresco | mussarela provolone tomate manjericao
Milho com Bacon | Base de mussarela, milho, catupiry legítimo e bacon | mussarela milho catupiry:riscos bacon
Palmito | Base de mussarela, palmito picado e catupiry legítimo | mussarela palmito catupiry:grade
Pepperoni | Base de mussarela, pepperoni fatiado e catupiry legítimo | mussarela pepperoni catupiry:grade
Quatro Queijos | Base de mussarela, provolone, parmesão e catupiry legítimo | mussarela provolone catupiry:riscos parmesao
Strogonoff de Carne | Base de mussarela, strogonoff de carne, catupiry legítimo e batata palha | mussarela strogcarne catupiry:grade batatapalha
Strogonoff de Frango | Base de mussarela, strogonoff de frango, catupiry legítimo e batata palha | mussarela strogfrango catupiry:grade batatapalha
`,
  'esfiha/doce/Esfihas doces tradicionais': `
Banoffe | Banana, doce de leite Santa Maria e canela em pó | docedeleite banana canela
Bombom | Chocolate ao leite e bombom Ouro Branco | chocolate bombom=Ouro_Branco
Brigadeiro | Chocolate ao leite, granulados Dori | chocolate granulado
Chocolate | Chocolate ao leite | chocolate
Chocolate com Morango | Chocolate ao leite com morangos fatiados fresquinhos | chocolate morango
Confete | Chocolate ao leite, confete Coloreti | chocolate confete
Paçoca | Doce de leite Santa Maria e paçoca | docedeleite pacoca
Doce de Leite | Doce de leite delicioso Santa Maria | docedeleite
Mesclado | Chocolate ao leite, mesclado com chocolate branco | mesclado
Prestígio | Chocolate ao leite e coco ralado úmido | chocolate coco
Romeu e Julieta | Queijo mussarela e goiabada cremosa | mussarela goiabada:riscos
Uva | Chocolate preto ou branco com generosas fatias de uva | branco=Chocolate_preto_ou_branco uva
`,
  'esfiha/doce/Esfihas doces especiais': `
Banana Nevada | Banana e chocolate branco maçaricado | brancotostado banana
Bombom de Uva | Base de creme de Ninho, uvas verdes sem semente e fios de chocolate ao leite | ninho uva calda=Fios_de_chocolate_ao_leite
Camafeu | Doce de leite, chocolate branco maçaricado, finalizada com nozes. O autêntico sabor do docinho Camafeu | docedeleite brancofio:riscos nozes
Creme de Avelã com Morango | Creme de avelã e morangos fatiados fresquinhos | avela morango
Ferrero Rocher | Chocolate ao leite, Ferrero Rocher e amendoim triturado | chocolate ferrero amendoim
Galak com Oreo | Chocolate ao leite mesclado com chocolate branco, recheada com Galak e mini Oreo | mesclado galak minioreo
Kinder Bueno com Morango | Creme Kinder, mesclado com chocolate ao leite, fatias de morango e Kinder Bueno | mesclado=Creme_Kinder_com_chocolate morango kinderbueno
KitKat | Chocolate ao leite e KitKat ao leite | chocolate kitkat
La Belle | Massa artesanal, creme de Ninho feito na casa e geleia artesanal de morango fresco, produzido em nossa casinha | ninho geleiamorango
M&M's | Chocolate ao leite e M&M | chocolate mm
Maltine Rocks | Chocolate ao leite e Ovomaltine Rocks | chocolate maltine
Marshmallow | Chocolate ao leite, mesclado com chocolate branco e marshmallow maçaricado | mesclado marshmallow
Mousse de Limão | Massa crocante, mousse de limão cremoso, finalizado com chocolate | mousselimao brancofio:riscos=Chocolate
Mousse de Maracujá | Uma explosão de sabor que mistura o docinho do chocolate ao leite com o azedinho do maracujá e a cremosidade do nosso mousse! | chocolate moussemaracuja
Ninho com Creme de Avelã | Creme de avelã com leite Ninho em pó | avela leiteninho
Ninho Maltine | Creme de Ninho na base e Ovomaltine Rocks | ninho maltine
Ninho Maltine Rocks | Massa crocante, base cremosa de creme de leite Ninho, finalizada com Ovomaltine Rocks | ninho maltine
Oreo | Chocolate ao leite com bolacha Oreo | chocolate oreo
Pistachio | Um delicioso creme de pistache, finalizada com um toque especial de pistache triturado por cima | cremepistache pistache
Rafaello | Chocolate branco, bombom Raffaello e coco ralado úmido | branco raffaello coco
Tentação | Chocolate mesclado, morango e Ouro Branco | mesclado morango bombom=Ouro_Branco
Tortuguita M&M | Chocolate ao leite, mesclado com chocolate branco, Tortuguita e M&M | mesclado tortuguita mm
`,
  'esfiha/doce/Esfihas doces Nutt': `
BanaNutt | Nutella original com fatias de banana | nutella banana
Bombom Nutt | Nutella original com fatias de bombom Ouro Branco | nutella bombom=Ouro_Branco
DomNutt | Nutella original com fatias de morangos frescos e bombons de Ferrero Rocher | nutella morango ferrero
Ferrero Nutt | Nutella original com pedaços de bombons Ferrero Rocher | nutella ferrero
LaNut | Nutella original com geleia de morangos | nutella geleiamorango
Nutella com KitKat | Nutella original com pedaços de KitKat | nutella kitkat
Nutella com Marshmallow | Nutella original com marshmallow para assar | nutella marshmallow
Nutella com Morango | Nutella original com fatias de morangos frescos | nutella morango
Nutella com Ninho | Nutella original polvilhada com leite em pó | nutella leiteninho=Leite_Ninho_em_pó
Nutella com Oreo | Nutella original com pedaços de bolacha mini Oreo | nutella minioreo
Nutella com Paçoquinha | Nutella original com pedaços de paçoquinha | nutella pacoca=Paçoquinha
Nutt | Nutella original | nutella
Tentação Nutt | Nutella original com pedaços de Ouro Branco e fatias de morango | nutella bombom=Ouro_Branco morango
`,
};

/** Sabores sem foto no site de pedidos. */
const SEM_FOTO = new Set(['pizza-ninho-com-kinder-bueno-e-morango']);

export const semAcento = (s) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const slug = (s) => semAcento(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const lerReceita = (txt) =>
  txt.trim().split(/\s+/).map((token) => {
    const [, id, variante, rotulo] = token.match(/^([a-z]+)(?::([a-z]+))?(?:=(.+))?$/);
    return { id, variante: variante ?? null, rotulo: rotulo ? rotulo.replaceAll('_', ' ') : null };
  });

export const CARDAPIO = Object.entries(TEXTO).flatMap(([chave, bloco]) => {
  const [tipo, gosto, categoria] = chave.split('/');
  return bloco.trim().split('\n').map((linha) => {
    const [nome, descricao, receita] = linha.split('|').map((s) => s.trim());
    const id = `${tipo}-${slug(nome)}`;
    return {
      id, tipo, gosto, categoria, nome, descricao,
      receita: lerReceita(receita),
      foto: SEM_FOTO.has(id) ? null : `fotos/${id}.webp`,
    };
  });
});

export const porId = new Map(CARDAPIO.map((s) => [s.id, s]));
