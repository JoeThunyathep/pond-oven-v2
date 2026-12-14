# Kitchen growth (release K3): flours, shop icons, finishing, cleaning

The ovens have their own file: `prompt-oven.md`. Everything here is drawn with Codex (gpt-6.2-sol, medium) on a flat backdrop and cut by `tools/art/build_kitchen.py`.
Sheets: `sheets/k3-<name>.webp`. Attach the style picture (bowl, herb pot, cheese bowl, flour sack, lotus pot, plate on the sheet's backdrop; `build_kitchen.py ref <folder>` makes it),
for the icons also the four big ovens (today's `bg-oven.webp` and the three sheets `oven-2` to `oven-4`).

## Prompt

Use your image generation tool once to draw ONE picture, {FORMAT}. Do not write code, do not draw it with scripts. Quality: highest.

It is a sprite sheet for a cozy hand-drawn pizza game. The first attached picture shows props the game already has: the new ones must look as if the same artist painted them on the same day. Copy its style only, do not redraw its props.

ART STYLE: exactly the attached props: storybook illustration in coloured pencil and gouache with visible soft strokes, gentle warm light from the top left, warm muted colours, a CONTINUOUS thin warm brown pencil outline around every piece, never dashed or dotted. Not 3D, not a photo, not vector, not anime. Highlights are soft round or long brush-shaped patches. Never a star-shaped or cross-shaped sparkle, no stars, no glitter.

NO LETTERS, no numbers, no words, no labels with writing, no logos anywhere.

LAYOUT: {LAYOUT} Each piece is alone in its own cell with wide empty space around it and fills about 80 percent of the cell. Nothing touches a neighbour or the picture edge.

{ITEMS}

BACKGROUND: one perfectly flat solid {BG}, edge to edge, also in every gap. No cast shadow on the ground, no table, no lines, no other props. No {BGTINT} tint or glow on the pieces.

## flour | landscape 1536x1024 (3:2) | magenta #FF00FF | pink or purple | Four pieces: two in the upper row, two in the lower row.

Four kinds of pizza flour, seen from the front and a little from above like the attached pot. Each must be recognised by its SHAPE and COLOUR alone, at 60 pixels.
Upper row, left: PLAIN FLOUR. A plump, round, open burlap sack in natural tan with a rolled-down rim, full of white flour with a small heap on top, tied round the neck with a simple brown string. Cosy and ordinary.
Upper row, right: FINE ITALIAN FLOUR. A tall, slim, straight, rectangular bag of smooth white paper, its top folded over neatly twice and held by one small wooden clip, with one broad cornflower-blue band around the middle and a thin blue line above and below it; on the band a small plain white wheat ear. Elegant, crisp edges.
Lower row, left: WHOLE WHEAT. A low, wide, squat sack of coarse dark-brown jute with a patch, its open top showing speckled light-brown flour, and three golden wheat ears tied to its front with a red string. Much wider than high.
Lower row, right: SOURDOUGH. A round glass jar of bubbly cream-coloured starter that has risen over its rim a little under a sage-green gingham cloth lid tied with string, and beside it, half behind, a small cream linen pouch with sage-green stripes. The jar is the main thing: big visible round bubbles in the starter.

## oven-icons | landscape 1536x1024 (3:2) | magenta #FF00FF | pink or purple | Four pieces: two in the upper row, two in the lower row.

Four shop icons of the same small brick pizza oven, whole, seen straight from the front, in exactly the same size and shape each time: a round dome with a short chimney on top, a round arch with a ring of blocks, a glowing fire with two logs in the opening, a stone ledge and a low base. Chubby, compact proportions, about as wide as high, like a toy. Only the material changes. The other attached pictures show the same four ovens close up, in this order.
Upper row, left: TODAY'S OVEN, red brick, pale stone arch and ledge, red brick base.
Upper row, right: PAINTED TILES, red brick dome, arch blocks and base of cream tiles with simple blue and coral flowers.
Lower row, left: COPPER, dome and chimney of hammered copper with rivets, pale stone arch between two copper bands, teal-green tiles on the base.
Lower row, right: THE DUCK KING'S OVEN, ivory dome with gold ribs, white marble arch with gold moulding and round ruby-red stones, a small gold crown on top of the arch, ruby-red panels with gold frames on the base.
At 60 pixels each must be told from the others at a glance: few, big ornaments.

## finish | landscape 1536x1024 (3:2) | magenta #FF00FF | pink or purple | Six pieces: three in the upper row, three in the lower row.

Upper row, left: OLIVE OIL BOTTLE, standing upright, seen from the front: a small round-bellied clear glass bottle with a slim neck and a curved metal pouring spout that points to the left, three quarters full of golden-green olive oil, a small olive twig with two leaves and one green olive tied to the neck with string.
Upper row, middle: THE SAME OLIVE OIL BOTTLE, POURING: the same bottle tilted far over to the left, its neck pointing down to the lower left, the spout being its lowest and leftmost point, the oil inside lying level and reaching the neck. No oil stream and no drop outside the bottle.
Upper row, right: BOWL OF FRESH HERBS: a small round cream pottery bowl with a thin green leaf pattern, seen from above at the same angle as the attached bowl, heaped with mixed fresh herbs: small rocket leaves, oregano sprigs and flat parsley in two or three greens. Not basil.
Lower row, left: A PINCH OF HERBS, seen straight from above: five small separate herb leaves lying loosely close together, rocket, parsley and oregano, each leaf simple, thick and clearly outlined.
Lower row, middle: A SECOND PINCH OF HERBS: four other small leaves and one tiny sprig, another arrangement.
Lower row, right: A THIRD PINCH OF HERBS: five small leaves, again another arrangement, a little wider apart.

## drizzle | square 1024x1024 | blue #0000FF | blue | One piece only, in the middle of the picture.

OLIVE OIL DRIZZLE, seen straight from above, as it lies on a round pizza after somebody has poured a thin stream in a loose spiral and zigzag with the wrist: one long, thin, continuous, flowing ribbon of golden-green oil that loops back and forth over a round area, about 90 percent of the picture wide, open and airy with wide gaps, the ribbon a little thicker in the bends, with a few single round drops of different size near it. The oil is clear warm gold, a little darker along its edges, with soft long light streaks. Here NO brown outline, only a slightly darker golden edge. The whole piece stays inside a circle.

## clean | landscape 1536x1024 (3:2) | blue #0000FF | blue | Six pieces: three in the upper row, three in the lower row.

Upper row, left: CLEANING CLOTH, folded, seen a little from above: a soft cream cotton kitchen cloth with two coral-red stripes along its edge, folded into a loose square with one corner turned up.
Upper row, middle: THE SAME CLOTH IN USE, seen straight from above: lying bunched under an invisible hand, a soft rounded shape about as wide as high with a few big folds, the coral-red stripes following the folds.
Upper row, right: SPONGE WITH FOAM: a chunky rounded yellow sponge with a few large pores and a thin sage-green scrubbing side, seen from above at an angle, with a cushion of thick white foam with round bubbles on its front and top corner.
Lower row, left: FOAM: one loose patch of white soap foam, seen straight from above, made of many round bubbles of different size, with an uneven soft outline; white and cream with very light grey-green shade, a thin light brown pencil outline.
Lower row, middle: CRUMBS, seen straight from above: about fourteen loose separate pizza-crust crumbs of different size, golden brown and toasted brown, and two small bits of white cheese, scattered over an area about as wide as high.
Lower row, right: SAUCE STAIN, seen straight from above: one flat smeared stain of red tomato sauce, a rounded blot with a short wiped tail to the right and three small round splashes beside it, darker at the edge, thinner and lighter in the middle.

## mess | square 1024x1024 | blue #0000FF | blue | One loose group of things that fills a round area in the middle of the picture, about 85 percent of its width.

WHAT IS LEFT ON A PLATE after a pizza has been eaten, seen straight from above, WITHOUT the plate: two or three flat, half-wiped curved smears of red tomato sauce that follow the round shape of a plate, one small puddle of sauce, one thin stretched string of melted cheese, one small gnawed piece of golden crust near the edge on the right, one tiny basil leaf and about twelve single crumbs. Most of the round area stays empty background, so that the plate will show through. Do not draw the plate, no circle, no rim.

## bubbles | landscape 1536x1024 (3:2) | black #000000 | black | Three pieces side by side in one row.

Soap bubbles, here WITHOUT any brown outline: everything is drawn with light on black, so that black means see-through.
Left: ONE BIG SOAP BUBBLE, a perfect circle with a thin, soft, pale sky-blue rim that is brighter at the lower right, faint bands of pale pink, mint and yellow just inside the rim, one soft curved white window-shaped highlight at the upper left and one small round one at the lower right. The middle is pure black.
Middle: ONE SMALL SOAP BUBBLE, the same but simpler: rim, one round highlight.
Right: A CLUSTER of five soap bubbles of different size touching each other, the same look.

## redo | landscape 1536x1024 (3:2) | blue #0000FF | blue | Four pieces: two in the upper row, two in the lower row.

(Second drawing of three things: the first crumbs had four pointed corners like a sparkle, the first stain looked like a comet, the first tilted bottle had lost its foot. Attach the sheet `finish` too. The stain here came out like bacon: see `stain`.)
Upper row, left: OLIVE OIL BOTTLE, POURING: exactly the upright olive oil bottle of the second attached picture, same glass, same round belly, same ROUND GLASS FOOT at its bottom, same metal spout, same string with olive twig, now tilted far over to the left as if a hand pours from it: the spout is the lowest and leftmost point and points down, the foot is at the upper right end and clearly visible. The oil inside lies level and reaches into the neck. No oil stream and no drop outside the bottle.
Upper row, right: SAUCE STAIN, seen straight from above: one flat, thin, round-edged puddle of red tomato sauce, about as wide as high, a soft irregular blob like a cloud, half wiped: two broad pale wipe marks run through it where the wood would show, so it is see-through there (plain background). Two small round drops close beside it. No tail, no spikes, no points.
Lower row, left: CRUMBS, seen straight from above: about twelve separate pizza-crust crumbs of very different size, each a soft ROUNDED lump like a little pebble, a bean or a broken bit of biscuit, golden brown and toasted brown, and two small rounded bits of white cheese, scattered over an area about as wide as high. No crumb has points, spikes or corners, none looks like a star, a flower or a cross.
Lower row, right: MORE CRUMBS: nine other crumbs of the same kind in another arrangement, one of them a longer curved bit of crust.

## stain | landscape 1536x1024 (3:2) | blue #0000FF | blue | Two pieces side by side, one in the left half, one in the right half.

(Third drawing of the stain. Attach the sheet `mess` too: its puddle and its smears have the right look.)
Tomato sauce on a kitchen counter, seen straight from above, in the colour, thickness and brush marks of the sauce in the second attached picture. FLAT and thin, smooth, not meat, no fat streaks, no folds, no holes.
Left: A SAUCE PUDDLE, one smooth rounded blob, a little wider than high, with four or five soft wide bulges, slightly darker along its edge and lighter in the middle, one long soft highlight at the upper left, and three small round drops close around it on different sides.
Right: A SAUCE SMEAR, left after one wipe: one broad, short, gently curved brush-like streak, about twice as long as high, denser at its left end, thin and dry with loose bristle marks at its right end, lying on the slant, and two small round drops below it.
