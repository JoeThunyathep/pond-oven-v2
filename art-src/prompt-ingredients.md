# Pizza ingredients (toppings3-0 to toppings3-9)

Three sheets drawn with Codex (gpt-6.2-sol, medium): `sheets/toppings3-a.webp`, `-b`, `-c`. Attach one picture: the ten older toppings (`toppings-*`, `toppings2-*`) on the
sheet's own backdrop, for style only. Sheet A is on bright green (pink, red and white things), B on magenta (green things), C on blue. C is the second drawing of squid (the first was purple
all round, like the onion), mozzarella (looked like a moon), garlic (gold on gold cheese) and morning glory (too thin); those four on A and B are not used.
For C the prompt says "four pizza toppings" and "two pieces in the upper row, two in the lower row".
Then run `tools/art/build_toppings.py` and look at `tools/out/ingredients.png`. The script also turns the red outlines of B and C brown, the garlic's purple skin straw brown (it looked like a shallot), the mozzarella milk white and the morning glory a quieter green.
Files: 0 ham, 1 sausage, 2 crab stick, 3 squid, 4 pumpkin, 5 lotus root, 6 garlic, 7 broccoli, 8 morning glory, 9 mozzarella.
A topping without a painted bowl gets its bowl from the game (`buildBowl` in `js/assets.js`), so there is no bowl to draw.

## Prompt

Use your image generation tool once to draw ONE picture, landscape 1536x1024 (3:2). Do not write code, do not draw it with scripts. Quality: highest.

It is a sprite sheet of five pizza toppings for a cozy hand-drawn pizza game. The attached picture shows the ten toppings the game already has: the new ones must look as if the same artist painted them on the same day. Copy its style only, do not redraw any of its ten toppings.

ART STYLE: exactly the attached art: painted storybook food, soft gouache and coloured-pencil strokes that follow the form, simple big shapes with few details, gentle warm light from the top left, slightly darker warm shade at the bottom right. Every piece has one CONTINUOUS warm reddish-brown outline of the same thickness as in the attached art (about 3% of the piece's width), also around holes. Colours are warm and a little muted. Highlights are small soft round or brush-shaped patches, never star-shaped or cross-shaped. Not 3D, not a photo, not vector, not anime.

VIEW: lying flat, seen straight from above with only a thin edge of thickness showing at the bottom, like the attached tomato slice and olive ring.

SIZE AND SHAPE: every piece is compact, about as wide as it is high, and fills the same size of box, about 400 pixels. The pieces will be seen only 30 pixels wide, so each needs a bold silhouette and strong big areas of colour that tell it from all the others at a glance. No thin threads, no loose crumbs.

LAYOUT: three pieces in the upper row, two in the lower row, each alone in its own cell with wide empty space around it. Nothing touches a neighbour or the picture edge.

{ITEMS}

BACKGROUND: one perfectly flat solid {BG}, edge to edge, also inside every open hole and gap. No cast shadow, no plate, no text, no labels, no lines, no other props. No {BGTINT} tint or glow on the pieces.

## ITEMS, sheet A (BG = bright green #00FF00, BGTINT = green)

Upper row, left: HAM. One thin square slice of cooked ham with softly rounded corners, the top right corner folded over towards the middle. Clear rose pink meat with two or three paler pink marbled patches, and a creamy white fat rim with a thin golden-brown rind along the edge.
Upper row, middle: SAUSAGE. Two thick oval slices of smoked sausage cut on the slant, the upper one overlapping the lower one. Dark reddish-brown skin around the side, a tan-salmon cut face with a few small cream and brown specks. No seeds.
Upper row, right: CRAB STICK. Two short chunky pieces of surimi crab stick lying side by side on the diagonal, touching each other, cut on the slant at both ends. Each is a thick white rounded bar with a broad bright red-orange stripe along its top side; the white part shows three or four soft lengthwise strand lines, the cut end shows a white spiral. Together they form a compact, almost square shape.
Lower row, left: SQUID. One thick, slightly uneven ring of squid with a fairly small open hole, and in front of its lower right side one small bunch of four short fat curled tentacles joined at the top. The flesh is ivory white with a soft mauve-pink shade, the outer skin of the ring and the tentacles is dusty mauve-purple with a few pale round suckers. It must not look like an onion ring.
Lower row, right: FRESH MOZZARELLA. One thick round slice of fresh mozzarella, solid, no hole, with a gently wavy, slightly melted uneven edge. Clean milky white, cooler and whiter than everything else, with soft pale blue-grey shade at the lower right, one shallow dent and two or three soft torn layers on the surface. It must not look like an egg: no yellow, no dome in the middle.

## ITEMS, sheet B (BG = magenta #FF00FF, BGTINT = pink or purple)

Upper row, left: PUMPKIN. One chunky crescent wedge of pumpkin, short and very thick in the middle, curved like a smile and lying on the slant. Deep orange flesh, a paler yellow-orange hollow on the inner curve with a few soft fibres, and a broad dark green rind along the whole outer curve with two paler green stripes.
Upper row, middle: LOTUS ROOT. One round slice of lotus root with a gently scalloped outer edge. Pale beige-tan flesh with a thin light brown skin. Seven large teardrop holes in a ring around one small round hole in the middle. The holes are NOT open to the background: they are painted in dark warm brown shade, so the pattern is bold.
Upper row, right: GARLIC. Two plump peeled garlic cloves leaning together at their pointed tips, roasted: creamy ivory with toasted golden-brown sides and darker brown pointed tips, each shaped like a fat curved teardrop. One soft crease line on each.
Lower row, left: BROCCOLI. One small broccoli floret lying on its side: a round, bumpy cloud-shaped dark green crown with clearly visible small round buds, on a short thick pale green stalk that splits into two branches. The stalk points to the bottom left.
Lower row, right: MORNING GLORY (Thai water spinach, pak bung). One short piece: a thick, smooth, light green hollow stem, bent in a curve, its cut end showing a round open tube, with three long narrow arrow-shaped leaves in fresh mid green fanning out from its upper end. The leaves are long, smooth-edged and pointed with two small lobes at the base and one pale middle vein; they must not look like basil leaves. The whole piece is compact, about as wide as it is high.

## ITEMS, sheet C (BG = blue #0000FF, BGTINT = blue)

Four pieces this time, two in the upper row and two in the lower row, each alone in its own quarter of the picture.

Upper row, left: SQUID. One thick, slightly uneven ring of cooked squid with an open hole, and in front of its lower right side one small bunch of four short fat curled tentacles joined at the top. The ring is plain creamy ivory white all over, with only soft warm beige-pink shade on its lower side: NO purple on the ring, so it can't be taken for an onion ring. Only the tentacles are coloured: dusty rose-mauve, simple and fat, each with three pale round suckers.
Upper row, right: FRESH MOZZARELLA. One thick soft slice of fresh mozzarella that has begun to melt on a hot pizza: a plump, smooth, glossy milky-white disc with a soft irregular rounded outline like a small puddle, five or six gentle bulges of different width, a little wider than high. Warm clean milk white, like cream and fresh milk, with very soft pale cream shade near the lower right edge, one big soft highlight at the upper left and two short curved stretch folds. Smooth and juicy, not rough, not cracked, no grey, no crater. Not an egg, no yellow.
Lower row, left: GARLIC. Three plump peeled garlic cloves in a tight triangle cluster touching each other, like petals with their pointed tips meeting in the middle. Each is shaped like a fat curved teardrop, pale creamy ivory with one soft crease line; a small toasted golden-brown patch on the rounded end and a thin strip of rose-purple papery skin along one side. The cluster is as wide as it is high.
Lower row, right: MORNING GLORY (Thai water spinach, pak bung). One compact sprig, as wide as it is high: a short, very thick, smooth, pale yellow-green hollow stem whose cut end at the lower left shows a round open tube, and three BIG long arrow-shaped leaves in deep fresh green fanning out from its upper end, each leaf a third as wide as it is long, smooth-edged, pointed, with two small lobes at the base and one bold pale middle vein. The leaves start right at the stem and overlap a little at their bases, so there are no small gaps between them. They must not look like basil leaves.
