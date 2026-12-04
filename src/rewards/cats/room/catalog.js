// Prices are also seeded into the private database catalog. The server charges
// its own price; clients never supply a price or a room owner for purchases.
export const ROOM_CATALOG=[
 ['wall-drywall','Unfinished drywall','wallpaper',0,'#c8c7bf'],['wall-cream','Warm cream','wallpaper',20,'#f4e9d7'],['wall-meadow','Meadow wallpaper','wallpaper',35,'#b9ccb5'],['wall-rose','Rosebud wallpaper','wallpaper',45,'#eac2c8'],['wall-night','Midnight garden','wallpaper',75,'#53677c'],
 ['floor-concrete','Cracked concrete','floor',0,'#9b9e98'],['floor-oak','Honey oak','floor',25,'#cda578'],['floor-checker','Peach checkerboard','floor',35,'#edbaaa'],['floor-terrazzo','Confetti terrazzo','floor',50,'#dbd8c5'],['floor-lavender','Lavender parquet','floor',65,'#c4b2cf'],
 ['curtain-none','Bare alley window','curtains',0,'#b8bab3'],['curtain-linen','Linen & garden window','curtains',15,'#eee1c5'],['curtain-sage','Sage velvet curtains','curtains',30,'#7fa58d'],['curtain-rose','Rose gingham curtains','curtains',35,'#cf929d'],['curtain-stars','Starry curtains','curtains',60,'#6c709e'],
 ['light-bare','Bare light bulb','lighting',0,'#c7bd9c'],['light-warm','Warm pendant','lighting',15,'#e2b676'],['light-moon','Moon pendant','lighting',45,'#e5dbab'],['light-firefly','Firefly garland','lighting',65,'#f2dc94'],
 ['bowl-cream','Ceramic food bowl','bowls',0,'#e3a69b'],['bowl-duo','Mint dinner set','bowls',20,'#81b6aa'],['bowl-fountain','Water fountain','bowls',50,'#91b4ce'],
 ['litter-sand','Sand litter tray','litter',0,'#c5ad93'],['litter-cottage','Cottage litter box','litter',40,'#b9bf9d'],['litter-rose','Rose litter pod','litter',55,'#d5a0b0'],
 ['box-cardboard','Cardboard box','trees',0,'#b29268'],['tree-oak','Little scratching tree','trees',40,'#b3a180'],['tree-cloud','Cloud climbing tree','trees',65,'#c4b2d9'],['tree-forest','Forest cat tower','trees',90,'#80a991'],
 ['bed-peach','Peach cat bed','furniture',0,'#deb1a1'],['sofa-sage','Sage reading sofa','furniture',60,'#91af9c'],['rug-sun','Sunflower rug','furniture',25,'#e7be69'],['shelf-books','Little library','furniture',50,'#ac825f'],['plant-monstera','Leafy corner plant','furniture',25,'#6f9b78'],['cushion-lilac','Lilac floor cushion','furniture',15,'#b7a0c7'],['toy-fish','Fish & yarn basket','furniture',20,'#a9bdc8'],
].map(([id,name,category,price,color])=>({id,name,category,price,color}))
export const roomItem=id=>ROOM_CATALOG.find(item=>item.id===id)
export const ROOM_CATEGORIES=[['furniture','Furniture'],['trees','Trees & boxes'],['bowls','Bowls'],['litter','Litter boxes'],['wallpaper','Wallpaper'],['floor','Floors'],['curtains','Curtains'],['lighting','Lights']]
export const STYLE_CATEGORIES=['wallpaper','floor','curtains','lighting']
export const STARTER_LAYOUT={wallpaper:'wall-drywall',floor:'floor-concrete',curtains:'curtain-none',lighting:'light-bare',items:[{id:'box-cardboard',x:1,y:3,flip:false},{id:'bowl-cream',x:5,y:1,flip:false},{id:'litter-sand',x:1,y:6,flip:false},{id:'bed-peach',x:6,y:5,flip:false}]}
