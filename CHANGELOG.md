# Pond Oven: Changelog
Web prototype (static HTML/JS/canvas, no build step), live at https://natlada-haus.github.io/pond-oven-v2/. Development stays on the web; the latest web version is the reference for a future native app port (P'Joe). All times are ICT (UTC+7).


## Guide pages · 14 Dec 2026 (no new game version)
- `/guide` and `/en/guide`: how to play, the duck guests, every recipe and the 20 levels, for players, search engines and AI assistants. Written at build time from the game's own data (`deploy/pages.mjs`), with `sitemap.xml` and `llms.txt`.
- Settings link to the guide. The game itself is unchanged.

## 20261214r34 · One logo everywhere · 15 Dec 2026
- The watercolor logo of the pitch slides is the game's logo now: home page, loading card, guide pages, shared result picture, app icons, browser tab and the picture shown when the link is shared.
- The original is `art-src/brand/pond-oven-logo.png`; `tools/art/logo.py` makes every size from it. The home page's sizes fit the new shape on every window.

## 20261214r33 · Book 2: the Lotus Pond · 15 Dec 2026
- Clearing level 20 opens book 2 with its first ten levels, 21 to 30. The King's praise leads to a card, and the page turns to the pond: the same painting at dusk, in a teal cover. Whoever finished book 1 before finds book 2 open and is told so once.
- Ten new toppings: ham, sausage, crab stick, squid, pumpkin, lotus root, garlic, broccoli, morning glory and fresh mozzarella. Nine recipes with them, from Hawaiian to the Floating Market, each with its fans, its note in the recipe book and its own hints.
- Half and half, from level 26: two recipes on one pizza. The order card and the chips show both sides, a stitched line divides the pizza, and a tap chooses the half to work on. A piece on the wrong half gets a ring and hops over with a tap. The first cut runs along the line.
- The guests tell the stories of the new levels. In the pond a mood order offers the new toppings too, with two new moods.
- The ten levels are free. The cards now say that books 3 to 5 will be sold.
- Book 1, its guesses and the daily order stay as they were. The new pictures load with the first level that uses them. "Clear all 20 levels" still means book 1, so nobody loses the golden hat.
- `js/books.js` joins the books, `js/levels/book02.js` holds the levels, `js/halves.js` and `js/halves-ui.js` the half and half; `tools/qa/lotus-data.mjs` and `tools/qa/lotus.mjs` check them. The server knows 30 levels; pages with 20 keep working.

## 20261214r32 · Fairer stars, honest advice · 14 Dec 2026
From 130 pizzas made by three imperfect players (a careful one, an average one, a hurried child):
- Taking the pizza out just after the "almost burnt" warning no longer counts as burnt (it was 64 points and one star). Burnt starts at the dark part of the gauge, as drawn.
- A missing topping is named before you go on, and again on the result page. It cost the third star without a word. A topping dropped on the crust, and sauce on the crust, say so too.
- "To practise" names the step that cost the most points, on the result page and at the end of a level.
- Mood orders no longer replace a tray with a special request, the royal order or a tray you try again. "Lots of cheese" in a mood order fills the bar like the cheese request does.
- Cheese also falls along a quick stroke, so a fast hand covers the pizza instead of leaving a few shreds.
- The Done button lights up when the step is good enough: sauce and cheese at 70%, dough at the ring, every cut made.
- Daily order: each missing or extra piece costs 3 points and a wrong number of slices 8, so remembering the recipe matters.
- Timed levels (16 to 20) have shorter times, and the bonus needs at least one star.
- Guests do something while they wait: smell the oven, look around, sway, greet the chef, who waves back. On short phones a message goes below the pizza instead of over the instruction. The new-outfit message no longer covers the stars.
- At the end of a level the chef dances for three stars, nods for one or two, and shakes it off and waves for none.
- The gold seal of a new recipe no longer fills the card at the end of levels 5, 10, 15 and 20.
- Sir Klah's helmet rivet and cape clasp are round.
- `tools/qa/playtest.mjs` runs the three players on any level.

## 20261214r31 · A recipe book, and guests who say only a feeling · 14 Dec 2026
- Recipe book (home page, level book, and "ดูสูตร" on an order): every pizza with its toppings and counts, how to make it perfect, who loves it and the best level with it. A recipe not met yet is a silhouette with its level.
- Guess the pizza: from level 6 one order in some levels says only a feeling ("I miss the sea today"). Pick one of three cards. The right one at the first try pays 10 coins, a wrong one brings a clearer hint; it can't be failed, and stars and rankings stay the same.
- The cookie notice and the privacy page say plainly that the save of a player with an account is also kept in our database at Cloudflare (D1): what is in it, who can open it and how long it stays. Nothing else is stored than before. Without an account the shop stays on the device.
- `js/recipebook.js` is the book, `js/guess.js` the guessing; `tools/qa/recipes.mjs` and `tools/qa/guess.mjs` check them.

## 20261214r30 · Keep your shop, and a duck that answers what you asked · 14 Dec 2026
- A new player is told once, before the first play, what the game stores (shop and play log on the device, login cookies only with an account, no ads, no tracking). Players from before see it once on the title page. Settings has a row for it, and the privacy page names every cookie and storage key in both languages.
- After naming the shop a new player is offered a free account. It can be skipped, with a warning that a save without an account can get lost.
- Change the password with the old one, or use "ลืมรหัสผ่าน" (forgot password) and set a new one with a code by email.
- On mood and daily orders the guest's reply starts with the taste: what is still missing, or that the craving was met. The bake is praised only when it is the one that was asked for and the pizza came out inside the green band. The tail of the result bubble no longer covers a letter of the last line.
- A perfect pizza from a recipe is no longer told to have more toppings: the guest's own line is shown.

## 20261214r29 · The guests eat your pizza and become friends · 14 Dec 2026
- At the counter the guest takes a slice: it lifts off the plate on strings of melted cheese and is eaten in bites, with crumbs, before the verdict. A guest who finds it burnt or so-so tries it and puts the slice back. A tap skips ahead.
- Guests nod when a step went well, shake their head when it did not, sniff when the pizza is nearly done and dance for three stars. Their eyes follow your hand while you cook.
- Undo (ย้อน, or Ctrl/Cmd+Z) takes back the last topping or cut. A touch the phone interrupts no longer drops a topping or makes a cut.
- The first bake: the needle waits for the tutorial card, and a tap anywhere now closes it.
- Customers book: every guest you serve grows a friendship. Five hearts (at 1, 4, 10, 20 and 35 servings), a letter for each, and small coin gifts from the second on. Tap a card to meet the guest, who waves and answers a tap. The cards are two across on phones, so their text fits in Safari too.
- The whole pizza can be made from the keyboard: arrows stretch, move and aim, Space pours and cuts, 1-5 pick a bowl, Enter goes on, Backspace undoes. The first key on a step says which ones it uses (`js/keys.js`).
- `js/bite.js` is the meal, `js/friends.js` the friendship (claimed gifts live in the save's `rewardSeen`); `tools/qa/eat.mjs`, `tools/qa/undo.mjs` and `tools/qa/friends.mjs` check them.

## 20261214r28 · Accounts, cloud save and online rankings · 14 Dec 2026
- Log in with your email (a 6-digit code, or a password you set later). Always optional: every level plays without an account.
- Your shop is saved with your account and comes back on any device; play on two devices is joined, and the device's own save is kept as a backup first.
- Online rankings under an English display name: today, this week, all time and the daily order. The pond league stays, and takes over when the server doesn't answer.
- Delete your account at any time in Settings. The privacy page is rewritten in Thai and English.
- Server: `server/` (Cloudflare Worker `pondoven-api` on /api/*, D1), deployed on its own; `PAUSE` switches parts of it off without a game release.

## 20261214r27 · Choose your chef: a welcome page and seven characters · 14 Dec 2026
- New players start on a welcome page: choose the chef (a girl, a boy or one of five ducks: เนย, ใบบัว, เบอร์รี, มอคค่า, ปุยหิมะ), then name the chef and the shop. Players with a save never see it.
- The chosen chef is the one on every page: home, corner badge, recipe map, level end, shop, rankings, share card.
- Dress-up has a «ตัวละคร» button to change the character later. The boy wears everything the girl can; ducks keep their own outfits.
- Name fields stay readable above a phone keyboard (`js/keyboard.js`): welcome page, name card and booth.
- New save keys `hero` and `welcomed`. Characters live in `js/heroes.js`, the page in `js/welcome.js`.
- `tools/qa/welcome.mjs` checks all seven characters; `START_AS=duck-snow` runs any other check as that character.

## 20261214r26 · See the shop while you decorate it · 14 Dec 2026
- The decoration and corner tabs of the skills page open a page of their own: the painted room fills the screen and the pieces wait in a low tray that folds away.
- Tap a piece you don't own to see it in the room first (dashed frame, its bonus, a buy button). Tap one you own to place it or put it away. The view moves so the piece is in sight.
- Placed pieces and special corners now show in the room on the home page, at the order and when serving, on phones and in wide windows.
- Plates: tap one and the chef holds it.
- `js/decorate.js` holds the spots for the three rooms; `tools/qa/decorate.mjs` checks the page.

## 20261214r25 · Logo in the middle · 14 Dec 2026
- Home: the logo stands in the middle at every window size, a little smaller on short screens, with the chef on its right and Uncle Na on its left.
- Uncle Na's eyes: the last four-point star highlights are round now.

## 20261214r24 · Logo, hanging shop sign, new Dress-up page · 14 Dec 2026
- Home: the chalkboard is now the Pond Oven logo, and the player's shop name hangs under it on a swinging wooden sign (tap to rename).
- Home: the chef and Uncle Na are whole on every phone, tablet and window. Short screens put logo, sign and speech on the left and the chef on the right; all sizes are worked out from the stage height (`titleFit()`), no longer from window pixels.
- Dress-up: the chef is whole and up to half again as tall, skin colours sit in a small palette that fits, every item shows its picture with price, lock or state on a strip below it, and the names are wooden tags.
- The quiet (cream) buttons are painted wood like the green ones. Long cards fade at the bottom while there is more to read.
- Art for the coming character choice: boy chef and five duck chefs.
- `tools/qa/title.mjs` checks the home page at 21 window shapes.

## 20261214r23 · Resizing the window keeps every page right · 14 Dec 2026
- Shrinking a big window to a phone shape no longer loses the chef on the home page: her place, size and speech bubble are set again for the new shape, and the other way round.
- Same cause, same fix: the recipe map, the guest on the result page, the chef's corner picture, the tutorial card and the guest's speech bubble.
- The guest's portrait stays visible beside the tutorial card on wide windows.
- `tools/qa/resize.mjs` compares every page after a resize with a window opened at that size. `deploy/ship.sh` pushes main and puts it live.

## 20261214r22 · Smoother gestures, lighter oven, tools in the repo · 14 Dec 2026
- Hello and cheer frames melt into each other instead of popping, and the twelve small guests keep their round shape while waving.
- The baking pizza is re-composed only when its shade changes and reuses its canvases (phones keep their memory).
- Going home from the level-end page no longer loses the royal unlock.
- Without WebGL2 the drawn hello and cheer frames still play.
- Corner cards, chef and shop names, the daily close button and the volume row tidied.
- `tools/` holds the checks and the art pipeline, `art-src/` the sprite sheets and prompt, `AGENTS.md` the guide. Nothing there is deployed.

## 20261214r21 · Waddle in, steam, hats and hair · 14 Dec 2026
- Guests waddle in from the pond side with real steps and little dust puffs, then wave.
- Steam is soft puffs instead of ribbons; the pizza rests fully inside the oven with a crisp crust; the served pizza sits on the counter at a believable size.
- Red enamel take-out button, progress bar with a pizza slice.
- Hats: the ponytail swings out from behind every hat, hair falls in front of the straw brim, shirt remnants removed from the long hair and braids.
- Timed levels: the clock has its own place on wide screens (it hid behind the speech bubble). The tutorial card sits under the order card however tall it is. Granny Sali's and Wizard Foo's small portraits are centred.
- Fixed a faint hairline around characters.

## 20261214r20 · Living characters + home everywhere + fits every window · 14 Dec 2026
- Characters are alive (`js/rig.js`, WebGL2 warp over the painted art; plain sprites when WebGL2 or motion is off): they breathe, blink, look around, follow the pointer, turn their heads and talk. Guests wave hello when they arrive and throw both wings up when the pizza is great, on their own drawn frames (`cust-<id>-wave1/wave2/cheer.webp`). Chef Ping waves and cheers with her own bending arms in any outfit. Eye positions per frame: `js/rig-data.js` (generated).
- Granny Sali redrawn: white curls, low reading glasses with a bead chain, bushy brows, rosy droopy cheeks.
- The pizza has depth on the peel, in the oven and at the counter (`js/pizza3d.js`): baked side crust, sunken bed, toppings that stand up.
- Back + home on every page; while cooking the home button sits by the gear and leaving asks first.
- Windows between 1.15:1 and 1.6:1 no longer cram 740-1000 design px: wide layouts always get at least 1060 (`WIDE_MIN`). No overlaps or cut text from 360×640 to 2560×1080.
- Skills page: new goods cards, breadstick scrollbar, the support link is now a tip-jar sticker by the chef. Dress-up tabs, skin colours and Save stay inside their cards. Settings use duck switches and a pizza-slice slider.
- No four-point sparkle anywhere (text, particles, icons, eye glints).
- Styles for this release are in `css/r20.css`.
- Art: Codex and Grok image generation, checked and registered by hand.

## 20261211r19 · Memory + Speed Challenge for ✦ ออเดอร์พิเศษประจำวัน · 13 Dec 2026
- Daily challenge trays only (Normal Mode untouched: recipe visible, no timer): the order screen shows the full recipe plus a cozy note "จำสูตรให้ดีนะก๊าบ! ตอนทำจะซ่อนสูตรและเริ่มจับเวลา".
- While cooking the recipe is hidden. The top-left card shows the duck customer, ✦ ออเดอร์พิเศษ, a live count-up stopwatch (00:00) and a "แอบดูโพย (1)" button: one peek per tray reveals toppings, bake and slice count for 4 s (countdown) and costs -5.
- Hidden means hidden: slice guides, slice count text, bowl order (shuffled) and topping progress no longer leak the recipe.
- Scoring: accuracy + speed bonus (<=45 s +5, <=75 s +3, <=105 s +1) - 5 if peeked, clamped 0..100. Result screen shows score, time pill (เวลา 00:42) and a bonus / peek badge. Daily time = sum of tray times.
- Inline thin-stroke SVG icons only (no OS emoji), no visible AI wording.


## 20261211r14 · Floor-anchored characters + centred CTA + minimal cookbook labels · 13 Dec 2026
- Root cause: the painted room is cover-fitted (and, since r13, overscaled 1.035 for parallax) but the ducks were placed by viewport % — so on wide laptop windows (1440×800) the duck's feet landed on the counter planks / tablecloth, floating in front of the wood. Characters are now placed from the rendered image rows of the stone floor (incl. the r13 overscale), so feet stay on the floor at every window shape.
- Order + serve on wide windows now use the same painted room as the title (stone floor in view); phones keep the portrait counter room with a guaranteed floor row for the feet. Title ducks (Chef Ping + Uncle Na) share one floor row on every size. Vertical parallax moves ducks with the floor (feet never slide on it); horizontal depth is kept.
- «ทำเลย!» is truly centred on every window (it was pinned 20 px from the right edge of the 390-wide stage → off-centre on desktop). The phone chef badge is slimmer so it never touches the button.
- Cookbook: level names now show ONLY on the selected circle (desktop + phone) as one petite parchment tag that avoids the chef and neighbouring circles.
- Wide order/serve do not draw the optional shop decor props (they are placed in the portrait-counter art); phones unchanged.

## 20261211r13 · 2.5D storybook diorama · 13 Dec 2026
- Depth: title, order and result are now three paper layers. The painted backdrop (very slightly overscaled so no edge ever shows) drifts up to ±5 px against the pointer, a touch drag or optional device tilt, while the ducks and the plate drift ±7 px the other way. Spring-damped; reduced motion = flat and still.
- Cookbook: the page arrows turn the page like a real watercolor storybook (~320 ms 3D page lift from the spine, warm moving fold shadow, level circles ink in after the turn). No layout shift; buttons stay instant.
- Result: move the mouse or drag a finger over the plated pizza and it tilts in real 3D (rotateX / rotateY, max ±10°) with a warm glaze highlight sliding across the cheese and the contact shadow shifting underneath; it springs back when you let go. The AI ตรวจหน้า overlay and the steam tilt with the pizza.

## 20261211r12 · Visual polish for the stage · 13 Dec 2026
- Living watercolor: slow cream steam curls off a fresh pizza (after the oven and on the result), soft diagonal pond-window sunbeams + golden dust motes on title / order / result, a gentle oven-light pulse behind the result, and the ducks breathe a little more (feet stay planted). Canvas only, no blur filters; reduced-motion = still.
- Secret Menu: no OS emoji anywhere (✨ 🍕 🔥 and the slice wheel are now thin-stroke cocoa / amber / sage SVG icons).
- Result: desktop breakdown sits on a cream parchment card for projector contrast; soft watercolor shadows under the plate and every duck's feet.
- AI check: the toggle now reads «AI ตรวจหน้า · เปิด/ปิด», hand-drawn watercolor contours (topping clusters, empty gaps, crust line), a one-time scan sweep, and a one-line legend (หน้าแน่น · ช่องว่าง · ขอบสุก).
- Cookbook map: earned stars sit in one tight centred row on top of each level node.
- Fix: guest ducks (e.g. เป็ดเบอร์รี่) showed a broken-image box on the result screen because only a neutral pose exists; missing mood poses now fall back to the neutral pose. On phones the customer now stands beside the plate instead of on it.

## 20261211r9 · Nadda iPhone fixes · 11 Dec 2026
- Phone title: the painted shop is framed higher so เชฟปิ๊ง and ลุงนา stand on the stone floor in front of the counter (not on the cloth), with firmer contact shadows.
- Chalkboard: the player's shop name is now the big line 1 (tap to rename, auto-shrinks for long names); "Pond Oven" is a quiet line 2; the English tagline is gone from the board.
- Phone cookbook: the painted map is the hero (~67% of the screen), the parchment dock is compact (level + recipe left, «เล่นด่าน X» right, 4 tiles below, page number in the book header), and level circles are smaller (~39px).
- Dress-up is the only source of the chef's look: the skills slot never changes her hat anywhere. Tools tab «หมวก» → «สกิล» (skill names, same bonuses), look-only hats removed from it, header «สกิล & เครื่องมือเชฟ», menu tile «สกิลเชฟ».

## 20261211r7 · Team Mega-Polish · 11 Dec 2026
- Clean first visit: naming is opt-in from the tile or pencil, with a short เชฟปิ๊ง greeting and an existing painted Uncle Na duck, gentle reduced-motion-aware breathing and a contact shadow.
- Balanced framed cookbook recipe card with a primary level CTA, selection-specific ingredients, deep cocoa parchment text, one Quests and one Settings control, and 48 px mobile map controls. Mobile keeps the selected label clear of the other level numbers.
- Oven tutorial pauses baking; Levels 1–2 have a generous green window and every level has at least 0.65 seconds. Dough snaps at 100%, dismisses its hint and glows. Warm raw/golden/charred crust rendering preserves the pizza silhouette and smoke. Burnt results cap at one star and 64 points, including AI critic totals.
- Coin multipliers round up. Cleared-level replays pay 35% of normal order coins; retrying the same replay tray cannot farm another payment.
- Sharp customer reaction portraits on results; 810×1080 JPEG share cards include custom shop/chef names, a reaction quote, score badge and v2 watermark, with generous footer space.
- Crisp cocoa customer mystery silhouettes and short duck bios; readable regular-weight Shop buttons, full dress-up labels, larger touch targets, and a solid sticky Settings header containing its close control.
- Consistent demo purchase labels before tapping, cosmetic/bonus labels, voluntary pizza-tip copy and Books 3–5 recipe teasers. Added bilingual privacy page, font license and Mali/Cadson Demak credits.
- Updated canonical/OG/Twitter/schema/share URLs, robots/sitemap, accessible viewport and all runtime cache keys. Favicon derived from existing `assets/meta/icon-192.png` using Python Pillow; no new illustration assets.
- One regular font request; deferred cookbook/gameplay backgrounds, customer sprites and world art; lazy album thumbnails. Text fixes batch only changed subtrees and ignore ticking HUD nodes. Production debug/cheat hooks are disabled; localhost QA requires explicit opt-in. Judge AI Brain stays available.
- Validated in Chromium at 1920×1080, 1366×768 and touch 390×844, plus title framing at 1440×900; real-pointer Level 1 runs, AI craving/inspector, burn/scoring/economy, share, Settings, Tools and privacy checks. Evidence and logs live under `/tmp/pond-oven-v2-test/`.

## 20261211r6b · 11 Dec 2026
- Full-body live chef on the Tools screen, reusing the outfit compositor with equipped tool hats and free preview buttons. Desktop chef stands beside the board; phone preview keeps the item list clear.
- Matching 16:9 shop interior generated with Codex image_generation (327 KB WebP), with visible counter and stone floor. Wide title chef stands on the floor clear of Start and menu cards; portrait room art is preserved.
- Smooth eased entrances, grounded breathing and shadows, oven steam/firelight and window dust, cooking puffs and softer slice feedback. Both particle pools share a 40-effect cap and stop under Reduce Motion.
- Settings fix: audio unlock no longer resets native checkbox clicks. All four preferences persist; independent SFX mute, music pause/resume, reduced-motion body state, and haptics gating apply immediately. Switch knobs stay centred.
- Readable 460 px desktop AI Brain drawer, larger HUD pill, single craving tag, spacious critic bars and short reviews with two facts from the actual pizza.

## 20261211r6 · 11 Dec 2026
- On-device AI Craving Orders: Thai mood fragments, flavor/texture desires, a visible opt-in, and a guaranteed second-order introduction on the first played day. All ten toppings are available in two cozy pantry trays using the existing art and gestures.
- AI Pizza Critic: cosine flavor alignment, normalized topping geometry, sauce/cheese coverage, actual bake and cut symmetry; craving rewards use the existing star/coin economy and retry payment cap. Classic recipe scoring remains intact.
- Adaptive Pond Director: local EMA style profile, favorite ingredients, 2–4 desire complexity, mood variation, and bounded ±15% optional patience pacing.
- Live parchment AI Brain inspector with paired taste bars, topping map, director meters and honest on-device / AI-assisted production disclosure. No network or external model.

## v1, 29 Nov 2026: first playable (commit 7e6768a)
- One-pizza vertical slice for mobile portrait. A duck customer orders, then 6 touch steps: dough stretch, sauce swirl, cheese sprinkle, topping drag, oven timing (under/perfect/burnt), slice swipes.
- Score 0–100, stars and coins (localStorage). 3 customers and recipes rotate.
- Light WebAudio SFX and quack; mute and volume control.
- Art drawn in code (SVG/canvas). Title kept in one place (`js/config.js`).
- **Why:** Nadda wanted to try the Tiny Pizza-style idea quickly on her iPhone.

## v2, 29 Nov 2026: hand-drawn reskin (commit ebe6d53)
- New art direction approved by Nadda: soft brown line art, grain texture, warm light, orange −15%.
- Backgrounds, ducks, toppings and bowls are painted sprites made with Codex CLI image_generation, then keyed and saved as WebP.
- Painterly pizza rendering. The customer stands in front of the counter, and the speech bubble is positioned so it never covers the hat on small phones.
- Name set to **Pond Oven**.
- **Why:** her style references; the code-drawn look felt too flat.

## v4, 30 Nov 2026: pizza polish (commit 687ecc1)
- Melted-mozzarella cheese stamps, plus a painted peel and plate (Codex).
- Softer code fire to match the painted oven, and painted light rays on the result screen.
- **Why:** "พัฒนาพิซซ่ามา". The cheese looked blobby, and the peel and plate looked plain.

## v5, 30 Nov 2026: real game loop (levels, shop, requests, reactions)
**Why:** Nadda played v4 on her iPhone: "เล่นเพลินแต่เรื่อยไป ไม่มี challenge ไม่มีด่าน ได้เหรียญเอาไปทำอะไร". Then 10 teammates playtested and reviewed it (team-review/*.md), and she approved the whole list.
- **Day map:** 12 ramped days, then endless "วันพิเศษ" days. Each day has a goal and 1–3 stars, any day can be retried, and the next day unlocks at 1★. There is no game over (4+).
  - **What ramps:** orders per day 2 → 6, topping counts, a narrower perfect-bake zone, tighter dough tolerance, star thresholds, and an optional time bonus from Day 8.
  - **Where:** content lives in `js/content.js`.
- **6 ducks:** Uncle Na, Granny Sali, Sir Klah, plus new Princess Mali (Day 4), Wizard Foo (Day 6) and Captain Hoi (Day 8).
  - Each has their own Thai voice lines and happy/neutral/meh sprites.
  - 11 recipes, 10 toppings; new toppings: olive, chili, pineapple, onion, shrimp.
- **Special requests** that are scored (an unmet request costs −12 and is listed on the result): 4 or 6 slices, no spicy, thin crust (a bigger outer dough ring), extra crispy (pull in the late part of the green zone), extra cheese, no X.
- **Coin shop:** chef hats (drawn on Chef Pang), plates (used on serve, result and share card), and shop decor (drawn in the shop scene).
  - Prices are fixed; you buy directly with coins and can place or put away. Saved in localStorage.
  - There is one locked "เร็ว ๆ นี้" premium teaser, with no purchase flow.
- **Customers while cooking:** the customer stays on screen and reacts in their own voice.
  - Final face by score: happy needs ≥85, not burnt and complete; 60–84 is neutral; under 60 is meh.
  - A pizza that isn't happy is capped at 2★.
- **Share card:** a 1080×1350 "สูตรใหม่!/เสิร์ฟแล้ว!" card, shared with Web Share (files) or downloaded as PNG.
- **Font:** KabKab Rounded (Mali by Cadson Demak, renamed; SIL OFL 1.1), self-hosted as WOFF2. Mitr and Fredoka were removed.
- **Art:** painted dough sprite and golden baked rim. New sprites made with Codex CLI image_generation, then keyed, given the −15% orange pass and saved as WebP.
- **Copy:**
  - One name, "Pond Oven", with the tagline "ร้านพิซซ่าริมบึงของเชฟเป็ด"; "prototype" and "AI concept-grade" removed.
  - Thai-first step labels and recipe names; the dough instruction is clearer.
- **Safe area:** buttons sit ≥ max(inset, 20px) + 12px from the bottom.
- **Fixes:**
  - The "Perfect dough!" toast only shows at ≥95.
  - Settings is a real full-screen modal and pauses the game.
  - An off-recipe topping costs −15 and is listed (dragging it off restores the score).
  - A "รีบเอาออก!" warning shows before burning.
- **Tests:** `qa/test.mjs` (Playwright, real touch gestures, iPhone 390×844).
- **Port notes for native:**
  - Game data (days, recipes, requests, prices) is in `js/content.js` and `js/config.js`.
  - Saves use the localStorage key `STORAGE_KEY` in config.
  - Art is in `assets/img/*.webp`.

## v5b, 30 Nov 2026: tutorial, Easy/Challenge, daily goal, star corners
Why: playtesters found v5 too easy (a good player scored 98 every time) and new players missed the press-and-hold cheese step.
- **First-play tutorial:** each step is shown once with an animated finger (Thai + small English). The cheese step shows press-and-hold clearly. Players can skip it, and it can be replayed from Settings. Existing v5 saves don't see it automatically.
- **Chef Pang's opening line:** a speech bubble on the title screen with a gentle quack. Tapping him cycles through his lines.
- **Easy / Challenge modes:** the toggle is on the Day map and in Settings. In Challenge the perfect-bake zone narrows across the days (Day 12 is about ¼ as wide as Easy), scoring is stricter and coins are ×1.25. In a simulated good-player check, Challenge Day 12 averaged 90 (best 93) and Easy averaged 97.
- **Daily goal:** one goal per calendar day from a rotation of 7, worth 20–30 coins.
- **Retry button:** "ลองใหม่ให้ดีขึ้น" appears after 0–2 stars and replays the same order.
- **Star corners (shop tab "มุมพิเศษ"):**
  - Lantern corner (6★): garland and tint, plus the festival recipe "กระทงริมบึง".
  - Winter corner (15★): snow, plus the recipe "อุ่นใจหน้าหนาว".
- **Fix:** the "แชร์รูป" share image is now built before the tap, so sharing no longer silently does nothing.
- **Deferred to the next round:** clean-photo mode, replay clip, in-shop photo mode.
- **Known gaps:**
  - Not yet tested on a real phone or in Safari.
  - About 42–45 fps in headless testing with the festival on.
  - Retrying keeps the coins from the failed attempt.
  - The festival art is drawn in code.
- **Next (v5c, planned):**
  - Cookbook level select: 20 levels per book, 15 books, 300 levels in total.
  - Memory-recall Challenge mode.
  - Gameplay-tool coin shop and Duck Kingdom story.
  - "เลี้ยงพิซซ่าเชฟเป็ด" tip jar (UI only).
  - Roadmap and monetization docs are in the project folder (ROADMAP-300.md, MONETIZATION-proposal.md).

## v5c, 30 Nov 2026: ตำราพิซซ่าของราชาเป็ด (branch v5c · commit แรก 7065183 + push 2)
**ทำไม:** ทำตาม brief v5c ที่น้องนัดดาอนุมัติ: ด่านแบบตำรา, โหมดเดียว, ราชโองการประจำวัน, ร้านเครื่องมือเชฟ, ช่วงปลดล็อกหลังด่าน 20
- **ตำราเล่ม 1 หมู่บ้านเป็ด:** 20 ด่าน (4 หน้า × 5) ทุก 5 ด่านได้สูตรใหม่ ด่าน 20 = ออเดอร์ราชา หน้าตำราค่อย ๆ ลงสีเมื่อผ่านด่าน
- **โหมดเดียว:** เอา Easy/Challenge ออก ความยากขึ้นตามด่าน
- **ราชโองการประจำวัน 3 ข้อ** (หมุน 30 วัน มีภารกิจจำหน้าพิซซ่า) + หีบของพระราชาเมื่อทำครบ
- **ร้านเครื่องมือเชฟ:** หมวก/จาน/ของแต่งร้านมีพลังเล็ก ๆ 3 ขั้น ซื้อด้วยเหรียญจากการเล่นเท่านั้น
- **เล่นซ้ำ:** เหรียญจ่ายตามรอบที่ดีที่สุด (ไม่บวกซ้ำ)
- **ช่วงปลดล็อก (เดโม):** ราชาชม → การ์ด "เปิดตำราเล่ม 2–5 · ฿199" (ราคาจาก getStorePrice) · บรรทัด "เล่ม 6–15 … ฿99 … ไม่ขายล่วงหน้า" · ปุ่มกู้การซื้อคืน → แค่ข้อความเดโม ไม่มีการจ่ายเงินจริง
- **ชั้นตำรา:** แอบดูเล่ม 2 บึงบัว, เล่ม 3–5 ล็อก, เล่ม 6–15 "เร็ว ๆ นี้"
- **กระปุกเลี้ยงพิซซ่าเชฟเป็ด** (฿29/฿99/฿199): แสดงข้อความเดโม + เชฟปังขอบคุณ ไม่ได้ของ
- **เอฟเฟกต์ v2 + เสียงชุด A**
- **ทดสอบ:** `?debug=l20`, `?debug=unlock`, `?debug=all`

### Push 2 (30 Nov 2026 เย็น)
- **ปุ่ม "ทำเลย!" วาดมือ:** ใช้รูปไม้หยกพร้อมใบไม้ (btn-cook.webp) แทนปุ่มเขียวแบน ตัวหนังสือขาวขอบเขียวเข้ม กดแล้วยุบลงนิดหน่อย ใช้กับปุ่มเขียวทุกปุ่ม (ตกลง/ปิด/แชร์/เล่นภารกิจนี้/ซื้อ/ใส่) ปุ่มสูงอย่างน้อย 44px
- **เชฟปังหน้าแรกไม่ลอยแล้ว:** เท้าวางบนพื้นหน้าเคาน์เตอร์ มีเงานุ่ม ๆ ใต้เท้า ตอนหายใจขยับแค่ตัว เท้าไม่ยก (เช็กแล้ว 390×844, 375×667, 430×932) ทุกเป็ดได้เงานุ่มแบบเดียวกัน
- **ป้าย "ราชโองการสำเร็จ!" หน้าผลลัพธ์:** เป็นกระดาษวาดมือ ขึ้นบรรทัดใหม่ได้ ไม่ล้นจอแล้ว (ขอบซ้ายขวาเหลือ 16px)
- **กระดานราชโองการ:** แถวหีบของพระราชาไม่บีบตัวหนังสือแล้ว
- ชีสและการวาดชีสเหมือนเดิมทุกอย่าง

### ยังค้างอยู่
- หน้า 2–4 ของตำรา: ระดับสียังใช้รูปของหน้า 1
- ยังไม่ได้เช็ก 45fps บนเครื่องจริง (ในเครื่องทดสอบ ~58–60fps)
- เพลงประกอบ (BGM) รอนัดดาเลือก
- บอททดสอบยังเล่นด่าน 20 ครบ 3 ถาดไม่ได้ (ค้างขั้นซอสถาดที่ 3; ต้องเช็กว่าเป็นที่บอทหรือที่เกม)
- หน้าตั้งค่าบนจอ 844: ป้ายหัวข้อชิดขอบบน และกระปุกเลี้ยงพิซซ่าอยู่ล่างสุดต้องเลื่อนดู
- ราชายังไม่มีรูปตัวเป็ด (ใช้ตราประทับแทน)

### v5c รายละเอียดจาก Claude Code (one-round build, ทำคู่ขนานกับ push 2)
**Why:** Nadda's decisions (30 Nov 17:38): make Pond Oven clearly its own game (skill + Royal Duck Kingdom, not a café), one mode only, the D4 cookbook level select, real (small) perks in the shop, daily royal decrees, and hand-drawn FX + the A sound set. Built on local branch `v5c` (not pushed).
- **Cookbook level select (D4 · banner B)** แทนแผนที่วันแบบเดิม
  - หน้าตำราเป็นภาพฉาก Codex 1 ภาพ (`assets/img/book/b01-page.webp`) ลงสี 3 ระดับด้วยโค้ดจากภาพเดียว (`js/cookbook.js`, port จาก `sepia.py compose3`): ยังไม่เล่น = สีจาง ~30% + ครีม + แม่กุญแจ · ด่านปัจจุบัน = ~60% + แสงเรือง + ประกายช้า ๆ · ผ่านแล้ว = สีเต็ม
  - ภาพแต่ละระดับ pre-render ครั้งเดียวแล้ว cache (ไม่มี filter ทุกเฟรม) · ผ่านด่านครั้งแรก โซนนั้นค่อย ๆ ลงสีเป็นวงกว้างออกจากปุ่มด่าน ~0.8 วิ + เสียงกล่องดนตรี
  - ริบบิ้นแดงชื่อสูตร + แถบกระดาษไอคอนวัตถุดิบวาดมือ (ตัวหนังสือขาวขอบหมึก #4a2212) + ตราครั่งทอง "ด่าน 5 / ปลดล็อก" · ปุ่มกลม/เหรียญ/ดาว/กุญแจ/แท็บมุมหน้า เป็นภาพวาดทั้งหมด (ไม่มีอีโมจิ)
  - แถบเมนูล่างใช้ไอคอนชุด C: ราชโองการ · เครื่องมือ · สมุดเป็ด · ตั้งค่า
  - ชั้นตำรา: เล่ม 1 เปิด · เล่ม 2 บึงบัว "แอบดูเล่ม 2" (ภาพจาง + teaser) · เล่ม 3–5 ล็อก · เล่ม 6–15 "เร็ว ๆ นี้" · หัวตำราไม่มีราคา
  - หน้า 2–4 ใช้ภาพฉากเดียวกับหน้า 1 ไปก่อน (ภาพเฉพาะหน้ามาทีหลัง) แต่สูตร/วัตถุดิบตาม ROADMAP
- **เล่ม 1 = 20 ด่าน** (`js/levels/book01.js`, data-driven ตามโครงสร้างใน brief): 12 วันเดิมจัดใหม่ + 8 ด่านใหม่ · ทุก 5 ด่านปลดล็อกสูตรของหน้า (มะเขือเทศโหระพา · ผักรวม · เห็ดอบหอม · กุ้งสับปะรด) · ด่าน 20 = ออเดอร์พิเศษจากราชา (กุ้งสับปะรด ×2 + "ถาดหลวงสี่สูตร" = 1 ถาด 6 ท็อปปิ้งจาก 4 สูตร; ยังไม่แบ่ง 4 ส่วน)
  - ความยากขึ้นตามด่านอย่างเดียว (curve `difficulty(book, index)`): ช่วงอบแคบลง แป้ง/ซอส/หั่นละเอียดขึ้น เกณฑ์ดาวสูงขึ้น · ผู้เล่นจำลองระดับ "ทั่วไป" ไม่มีของจากร้านผ่านครบ 20 ด่าน ≥1 ดาว
- **โหมดเดียว:** เอาสวิตช์ง่าย/ท้าทายออกทุกที่ (UI, save, เหรียญ ×1.25) · เอา "วันพิเศษ" ไม่รู้จบออก · save เดิมย้ายอัตโนมัติ (ความคืบหน้า 12 วัน → 20 ด่านตามสัดส่วน, ของที่ซื้อแล้วกลายเป็นของมีพลังขั้น 1)
- **ราชโองการประจำวัน** (`js/quests.js` + `quests-data.js` จาก `daily-quests-30.json`): วันละ 3 ข้อ หมุน 30 วัน · แถบความคืบหน้า · ปุ่มรับรางวัล · หีบของพระราชา · รีเซ็ตเที่ยงคืน · ภารกิจที่ยังทำไม่ได้สลับเป็นข้อสำรองระดับเดียวกัน · ข้อความสงบ "ภารกิจใหม่พรุ่งนี้" ไม่มีนับถอยหลัง
  - **ภารกิจจำหน้าพิซซ่า:** เป็ดโชว์หน้าพิซซ่า 4–5 วิ (นับถอยหลัง) แล้วซ่อน → ทำตามปกติ → ขั้นท็อปปิ้งวางจากความจำ (มีแค่การ์ด "?") · ให้คะแนนจากชนิด/จำนวน + ตำแหน่ง (ระยะถึงชิ้นที่ใกล้สุด) · ดูซ้ำฟรี 1 ครั้ง ครั้งต่อไป −5
- **ร้านเครื่องมือเชฟ = ระบบของมีพลัง** (`js/perks.js`, `getPerk(stat)` + เพดาน): หมวก/จาน/ของแต่งร้าน หมวดละ 1 ชิ้น · 3 ขั้น · ซื้อด้วยเหรียญเท่านั้น · ของเริ่มต้นไม่มีพลัง · ของแต่งเดิมยังเป็นของสวยไม่มีพลัง · แถบ "ใส่อยู่" 3 ช่อง (ตาม mockup F)
- **เลี้ยงพิซซ่าเชฟเป็ด** (UI อย่างเดียว): ฿29 / ฿99 / ฿199 ในร้านและตั้งค่า → โน้ต "เร็ว ๆ นี้ · ยังไม่เปิดรับเงิน (เดโม)" + เชฟปังขอบคุณ · ไม่ได้อะไร · TODO parental gate · ไม่มีโค้ดจ่ายเงินจริง
- **ช่วงปลดล็อก (P0-1):** ผ่านด่าน 20 ครั้งแรก → หน้า 4 ลงสีเต็ม → ราชาเป็ดชม (ตราหลวงวาดมือ) → การ์ดปลดล็อก (ราคาจาก `getStorePrice('full_unlock')` placeholder) · ปุ่มซื้อ/กู้การซื้อ = โน้ตเดโม · บรรทัด "เล่ม 6–15 ขายแยกเล่มละ ฿99 เมื่อทำเสร็จแล้วเท่านั้น" อยู่ในการ์ดและตั้งค่า · debug: `?debug=l20`, `?debug=unlock`, `?debug=all`
- **แก้ฟาร์มเหรียญจากการลองใหม่:** แต่ละออเดอร์ของด่านจ่ายเฉพาะรอบที่ดีที่สุด (จ่ายส่วนต่าง ขั้นต่ำ 0) · ดาวเก็บค่าสูงสุด · ราชโองการนับออเดอร์เดิมได้ครั้งเดียว · โบนัสดาวจ่ายเฉพาะดาวใหม่ · มี Playwright check
- **FX v2 วาดมือ** (`js/fx.js`, sprites Codex ≤160px WebP): ฝุ่นแป้ง · หยด/กระเซ็นซอส · ท็อปปิ้งเด้ง + วงหมึก · ไอน้ำ + ประกายตอนออกจากเตา · ดาว + ประกาย + เหรียญบินเข้าป้ายไม้มีมงกุฎ + กระดาษสี · ตราประทับผ่านด่าน · ปุ่มเด้ง + วงหมึกตอนแตะ · ไม่เกิน 40 ชิ้นบนจอ, drawImage + transform/opacity เท่านั้น, ต่ำกว่า 45fps ลดจำนวนเอง · "ลดการเคลื่อนไหว" ในตั้งค่า + ตาม iOS
- **เสียงชุด A ทุกช่อง** (port จาก `make-sfx.py` เป็น WebAudio ใน `js/audio.js`, ไม่มีไฟล์เสียง): cheese-A, topping-A, sauce-A, correct-A, wrong-A · สุ่ม pitch ±3–6% · throttle ตาม spec
- ปุ่มหลัก (ทำเลย!, เริ่ม, ต่อไป, ด่านต่อไป) เป็นป้ายไม้วาดมือแทนปุ่มเขียวแบน · ชีสยังเหมือนเดิมทุกอย่าง
- ไม่มี: พลังงาน โฆษณา กล่องสุ่ม จ่ายเพื่อชนะ การจ่ายเงินจริง · C2–C9 ยังไม่ทำ
- QA (Playwright, iPhone 14, real touch): L1 เล่นจริงครบ · เช็คเหรียญลองใหม่ · รับรางวัลราชโองการ · ภารกิจจำ · ซื้อ/ใส่/อัปของ · tip jar · ด่าน 20 ผ่าน debug · ช่วงปลดล็อก · ลดการเคลื่อนไหว · 0 console error · FX ผลลัพธ์ ~51fps (headless, DPR3) · ภาพใน `qa/v5c/`
- แก้ระหว่าง QA: แตะปุ่มติดกันเร็ว ๆ แล้วปุ่มไม่ทำงาน (ตัวกันซูมดับเบิลแทป) → ปุ่มไม่ถูกกันแล้ว
- หมายเหตุ: ทำคู่ขนานกับงาน "push2" ของทีม (ปุ่มหยก btn-cook.webp, toast กระดาษ, เงาเป็ด) บน branch เดียวกัน · ป้ายไม้ (sign-wood) ยังใช้กับปุ่มหลักอื่น ๆ (เริ่มเลย, เริ่มด่าน, ต่อไป, เสร็จแล้ว, ด่านต่อไป)
- เรื่อง "บอทเล่นด่าน 20 ไม่ครบ" ใน push 2: บอทของ Claude Code (`qa/v5c.mjs`, FROM=l20) เล่นด่าน 20 ครบ 3 ถาด ได้ 281 คะแนน 3 ดาว → ที่ค้างเป็นที่บอท (ซอส 94% ไม่ถึงเกณฑ์ผ่านเอง ต้องกด "เสร็จแล้ว") ไม่ใช่เกม

## v5c push 3, 30 พ.ย. 2026 19:45: ใส่เพลงพื้นหลังชั่วคราว
- เพลงพื้นหลังเปลี่ยนจากเสียงกล่องดนตรีที่สร้างด้วยโค้ด มาเป็น **bgm-C "royal oven stroll"** (92 bpm, B♭ major, felt piano + celesta + strings + walking bass) เป็นเพลงที่แต่งและสังเคราะห์เองทั้งหมด นัดดาบอกว่า "ใช้ไปก่อน" (19:30)
- เล่นวนแบบ AudioBuffer loop ไม่มีช่องว่างตรงรอยต่อ ใช้ไฟล์ `assets/music/bgm-C.ogg` และถ้าเปิด ogg ไม่ได้จะใช้ `.mp3` แทน เสียงค่อย ๆ ดังขึ้นตอนเริ่ม ปุ่มปิดเสียงและแถบระดับเสียงที่มีอยู่ใช้กับเพลงนี้ได้ด้วย
- ยังรอ: เพลงใหม่อีก 2 แบบ (D/E) ที่ฟีลใกล้เพลงอ้างอิงมากกว่าเดิม ให้นัดดาเลือก

## v5c push 4, 30 พ.ย. 2026 23:30: แก้ตามที่ณัฎลองบน iPhone (22:50–22:57)
- **การ์ดลูกค้าด้านบน (ตอนทำพิซซ่า):** ชื่อลูกค้ากับชื่อสูตรตัดขึ้นบรรทัดใหม่ได้ ไม่ล้นขอบการ์ดแล้ว ขอบในการ์ดกว้างอย่างน้อย 10px ป้าย "? วางจากความจำ" อยู่ในการ์ดครบ ลองกับชื่อยาวสุด "เจ้าหญิงมะลิ · มะเขือเทศโหระพา" ที่จอ 390×844 และ 375×667 แล้ว ไม่ชนป้ายเหรียญ
- **ร้านเครื่องมือเชฟ:** รายการของสูงขึ้นมาก จอเตี้ย (เช่น Safari ที่มีแถบเครื่องมือ) ก็เห็นอย่างน้อย 3 การ์ด เลื่อนดูได้ ขอบล่างจางลงนุ่ม ๆ และเว้นที่ท้ายรายการ ถ้าจอเตี้ย เชฟปังจะตัวเล็กลงและขยับขึ้นให้ยังเห็นหมวก ชื่อของที่ใส่อยู่ขึ้นได้ 2 บรรทัด ไม่มี "…" แล้ว
- **หมวก:** ปรับขนาดและตำแหน่งแยกทีละใบ (หมวกปราชญ์ใบเสจ หมวกสายฟ้า หมวกนวดแป้ง หมวกนักอบ หมวกมงกุฎทอง หมวกลายจุดชมพู) ให้ขอบหมวกแนบหน้าผากพอดี ไม่ใหญ่เกินและไม่ลอยแล้ว เวลาใส่หมวกจะลบหมวกขาวเดิมของเชฟออก จะได้ไม่มีขอบขาวโผล่ข้าง ๆ ใช้แบบเดียวกันทุกที่ที่วาดเชฟ (หน้าแรก ตอนทำพิซซ่า ร้าน)
- **หัวข้อแบบกระดานชอล์ก (HDR-3 ที่ณัฎเลือก):** ภาพ `assets/img/ui/chalk-title.webp` (กระดานใหญ่ มีมงกุฎกับรูปพิซซ่า) และ `chalk-section.webp` (แถบกระดานใส่กรอบไม้) ตัวหนังสือสีชอล์กขาว #fbf6ea เรืองนิด ๆ บรรทัดรองสีเหลืองชอล์ก #f6dd8a ใช้กับป้ายชื่อเกม "Pond Oven" ที่หน้าแรก, ป้าย "เสิร์ฟแล้ว!/สูตรใหม่!" กับป้าย "ถาด 1/3" ตอนดูผล, ร้านเครื่องมือเชฟ, ตั้งค่า, ราชโองการ, ชั้นตำรา, สมุดเป็ด, การ์ดเริ่มด่าน, สรุปด่าน, ป้ายบทสอน, หัวตำรา และหัวการ์ดปลดล็อกเล่มต่อไป ไม่เหลือริบบิ้นชมพูแบน ๆ แล้ว
- หัวข้อของหน้าตั้งค่าไม่โดนตัดตอนเลื่อนแล้ว (ย้ายเข้ามาอยู่ในกรอบ)
- ทดสอบ: ภาพหน้าจออยู่ที่ `qa/v5c/push4-*.png` ไม่มี console error และไม่มี request ที่ล้มเหลว

## v5c push 5, 30 พ.ย. 2026 ~23:59 (local, ยังไม่ push): วาดหมวกร้านใหม่ทั้ง 6 ใบ + หัวข้อร้านไม่โดนตัด
**ทำไม:** นัดดาดูภาพ push 4 (23:42–23:43): หมวกขาวเดิมสูง ฟู นั่งบนหัว เห็นคิ้ว แต่หมวกในร้านเตี้ย กว้าง กดลงมาทับหน้าผาก/คิ้ว และโดนขอบบนตัด ปรับขนาดอย่างเดียวไม่พอ ต้องวาดใหม่
- **หมวกใหม่ 6 ใบ (Codex CLI image_generation ทีละภาพ):** ทรงเดียวกับหมวกขาวเดิม คือยอดฟู 3 ก้อน (ก้อนกลางสูงสุด) ขอบหมวกแคบ มุมมอง 3/4 ลายเส้นสีไม้ระบายแบบเดียวกัน ยังคงเอกลักษณ์เดิม: ใบเสจเขียว, สายฟ้า (ขาว+แถบแดง+สายฟ้าเหลือง), นวดแป้ง (ไหมพรมถักเปีย+ปอมปอม), นักอบ (ครีม+รวงข้าว+ถุงมือจิ๋ว), มงกุฎทอง (เหลืองทอง+ขอบมงกุฎ), ลายจุดชมพู ไฟล์ `assets/img/hats/hat-*.webp` ต้นฉบับ/prompt/contact sheet อยู่ที่ `mockups/hats-v2/` ไฟล์หมวกเก่ายังอยู่ครบ (hats-0..3.webp, shop/perk-bolt/baker.webp)
- **ตำแหน่งเดียวกับหมวกขาว:** หมวกวาดไว้ "หลังหัว" เหมือนหมวกขาวต้นฉบับ แล้ววาดเชฟที่ลบเฉพาะหมวกขาวออก (`assets/img/chef-nohat.webp` ตัดตามเส้นหัว เก็บหัวกับจุกผมไว้) ทับด้านบน หัวกับจุกผมจึงบังขอบหมวก หมวกนั่งบนกระหม่อม คิ้วไม่โดนบังทุกใบ ขนาดเทียบพื้นที่/ความกว้างกับหมวกขาว (กว้าง 242–252 จาก 243 ของหมวกขาว) ไม่บีบสัดส่วน ใช้ค่าเดียวกันทุกที่ที่วาดเชฟ (หน้าแรก ตอนรับออเดอร์ ร้าน มินิเชฟ) ผ่าน `drawDuckSprite` ใน `js/art.js`
- **ร้าน: เชฟไม่โดนตัดหัว:** คำนวณที่ว่างด้านบนรวมความสูงหมวกที่ใส่ (`hatRise`) ลองจอ 390×844, 360×780 และจอเตี้ย 390×664 ยอดหมวกอยู่ใต้แถบเหรียญทุกจอ กล่องคำพูดหน้าแรกก็เผื่อความสูงหมวกด้วย
- **หัวข้อ "ร้านเครื่องมือเชฟ":** ชื่ออยู่บรรทัดเดียวเสมอ (ถ้าฟอนต์บนเครื่องกว้างกว่า จะลดขนาดลงทีละ 1px ไม่ต่ำกว่า 14px) บรรทัดรองตัดเป็น 2 บรรทัดได้สวย ๆ แถบกว้างขึ้นเล็กน้อย ยังใช้ฟอนต์ KabKab
- ไม่แตะเพลง/เสียง ไม่เปลี่ยนชีสขาวฝอย เชฟยืนบนพื้นเหมือนเดิม
- ทดสอบ: `qa/push5.mjs` → `qa/v5c/push5/` (b-composite-7hats-vs-white.png = หมวก 7 ใบเทียบหมวกขาว สเกลเดียวกัน มีเส้นคิ้ว/กระหม่อม) ไม่มี console error ไม่มี request ล้ม

## loop r1 (local, not pushed), 1 ธ.ค. 2026: ความยากไต่ระดับจริง + หน้าผล + กรอบพิเศษ + การ์ดแชร์ + ร้าน + ตั้งค่า
**ทำไม:** รีวิวทีม 1 ธ.ค. (Pond Oven 78/100) และ Creative Director (7/10) — ความยากแบน (avg 92 ที่ด่าน 1, 88 ที่ด่าน 20, 3 ดาวแทบอัตโนมัติ), ปุ่มถาดต่อไปทับแถวคะแนน, คำขอกรอบพิเศษพลาดโดยไม่บอกเหตุผล, การ์ดแชร์ไม่มีพิซซ่า, ร้านเหรียญรายการโดนบีบ/ชื่อขาด, ตั้งค่าไม่คลุม HUD
- **ความยาก (P0):** ทุกด่านมีความเร็วเข็มอบของตัวเอง 0.20 → 0.268 (ด่าน 19) → 0.275 (ด่าน 20) ช่องอบแคบลงอีกนิด (ครึ่งช่อง 0.12 → 0.055) ความคลาดเคลื่อนแป้งที่ยอมได้ 1.0 → 0.5 ต้องทาซอส 90% → 96% โรยชีส 85% → 95% (แถบความคืบหน้าใช้ค่าของด่านนั้นแล้ว) ท็อปปิ้งเกินชิ้นหักหนักขึ้น 7% → 12% ต่อชิ้น หั่นเบี้ยว/ไม่ตรงกลางหักหนักขึ้น ด่าน 16–19 มีคำขอที่ 2 บ่อยขึ้น (req2 0.25/0.35/0.45/0.55) เกณฑ์ดาว: 1★ 50 → 60, 2★ 70 → 87, 3★ 86 → 89 (ด่าน 20 = 88) ไม่มี game over ไม่มีพลังงาน ไม่มีเวลาที่ทำให้แพ้
  - **Why:** ให้ผู้เล่นทั่วไปผ่าน 1 ดาวได้ทุกด่าน (เหลือระยะอย่างน้อย +13) แต่ 2 ดาวต้องใช้ฝีมือตั้งแต่ราวด่าน 14 และ 3 ดาวต้องเล่นดีตั้งแต่ด่าน 8
  - `scoreSim` จำลองตามจริง: ใช้ออเดอร์จริงของด่าน (จำนวนท็อปปิ้ง คำขอ ช่องกรอบ) ความคลาดเคลื่อนตอนกดอบวัดเป็น "วินาที" คูณความเร็วเข็ม ท็อปปิ้งพลาดเพิ่มตามจำนวนชิ้น คำขอพลาด −12 (avg 25→50%, good 5→10%) กรอบพิเศษตัดสินจากจังหวะที่จำลองจริง ผล: avg 92 (ด่าน 1) → 76 (ด่าน 19) → 73 (ด่าน 20) ตารางเต็ม `_studio/pond-oven-loop/round-1/difficulty-after.md`
- **หน้าผล:** วางกล่องดาว/คะแนน/ชิปให้อยู่เหนือปุ่ม "ถาดต่อไป/สรุปวัน" และปุ่มแชร์เสมอ (วัดตำแหน่งจริง) แล้วย่อ/ขยับพิซซ่าให้อยู่ระหว่างกล่องคำพูดกับกล่องคะแนน
  - **Why:** ปุ่มไม้ทับแถว ท็อปปิ้ง/อบ/หั่น จนอ่านไม่ออก
- **กรอบพิเศษ:** บนเกจอบมีวงเล็บ + ป้าย "กรอบ" (ไอคอนไฟ) เหนือช่วงเขียวเข้มท้ายช่อง ถ้าพลาด หน้าผลจะบอกเหตุผลเป็นภาษาไทย เช่น "อบกรอบพิเศษ: ต้องเอาออกช่วงเขียวเข้มท้ายช่อง −12" คำขออื่นที่พลาดก็มีเหตุผลด้วย (หั่นได้กี่ชิ้น, ยังมีพริก, ชีสยังไม่หนาพอ ฯลฯ) toast เดิมยังอยู่
  - **Why:** อบได้ 100 แต่คำขอไม่ผ่านโดยไม่รู้ว่าทำผิดตรงไหน
- **การ์ดแชร์:** ถ่ายภาพพิซซ่าที่หั่นแล้วบนจาน พร้อมคะแนน/ดาว/ระดับความพอใจ/ลูกค้า ไว้ตอนเปิดหน้าผล การ์ดจึงตรงกับผลนั้นเสมอ (ภาพพิซซ่าวาดใหม่หลังจอเปลี่ยนขนาดด้วย)
  - **Why:** CD เจอการ์ดที่มีแต่แป้งเปล่าและดาวว่าง
- **ร้านเหรียญ:** การ์ดในรายการไม่หดตัวในช่องเลื่อนแล้ว (ต้นเหตุที่ชื่อขาดและกล่องทิปโผล่ใต้แท็บ) หัวข้อหมวดบอก "ของแต่งสวย ไม่มีพลัง" ครั้งเดียว แต่ละการ์ดมีประโยคบรรยากาศแทน กล่องทิปกับตำราเล่ม 2–5 ย้ายไปอยู่ส่วนแยกท้ายรายการ แท็บสูง ≥44px (ที่จอ 360 ด้วย) ราคาและข้อความเรื่องราคาไม่เปลี่ยน
  - **Why:** CD ข้อ 2 รายการของแคบ ชื่อขาด และคำว่า "ไม่มีพลัง" ทุกแถวทำให้ไม่อยากได้
- **ตั้งค่า:** พื้นหลังทึบเต็มจอ ซ่อน HUD ทั้งหมดระหว่างเปิด (เหรียญ เฟือง เสียง ปุ่มตำรา) และกดของด้านหลังไม่ได้ เลื่อนได้จนสุดถึงปุ่มตกลง มีปุ่มปิดกลม 48px ติดมุมบนขวา
  - **Why:** CD ข้อ 3 ปุ่มหลังแผงโผล่ และท้ายแผงโดนตัด
- **เล็ก ๆ:** หัวใจ/แสงฉาย/คอนเฟตติบนหน้าผลแสดงเฉพาะลูกค้าพอใจมาก (ไหม้/เฉย ๆ ไม่มี) โหนดด่านในตำรากดได้ ≥44px ที่จอ 360 ด้วย ป้าย "ครบตามสูตร!" และ toast ตอนทำพิซซ่าเป็นป้ายกระดานชอล์กทึบ วางเหนือพิซซ่า ไม่โปร่งทับอาหาร การ์ดออเดอร์: ชื่อลูกค้าบรรทัดหนึ่ง ชื่อสูตรอีกบรรทัด (ไม่มี "ลุงนา ·" ห้อย)
- ไม่มีภาพ/เสียงใหม่ ไม่เปลี่ยนราคา ไม่แตะเพลง
- ทดสอบ: `_studio/pond-oven-loop/qa/loop-play.mjs` (เล่นจริงด้วย touch) + `qa/fix1-check.mjs` + `qa/diff-table.mjs` ที่ 390×844 และ 360×780 ภาพอยู่ที่ `_studio/pond-oven-loop/round-1/fix1-shots/`

## loop r2 (local, not pushed), 1 ธ.ค. 2026: เส้น 2 ดาว + ไหม้จำกัด 1 ดาว + ป้ายไม่ทับคำพูด + ปุ่มใหญ่ขึ้น + เสียงเกจ
**ทำไม:** รายการที่ทีมอยากได้จากรีวิว round 1 และงานค้างของ loop r1 (`_studio/pond-oven-loop/round-1/STATUS-fix1.md`)
- **เส้น 2 ดาว:** ความชัน 2★ 17 → 25 (ไม่เกิน 3★ − 1) 1★ และ 3★ เท่าเดิม ผล avg: 2★ ได้ถึงราวด่าน 10 แล้วเริ่มหลุดที่ด่าน 11–13 (−1/0/−1) และหลุดชัดตั้งแต่ด่าน 14 1★ ยังเหลือระยะอย่างน้อย +13 ทุกด่าน ตาราง `_studio/pond-oven-loop/round-2/difficulty-after.md`
  - **Why:** เดิม avg ได้ 2★ ถึงด่าน 14 ช้ากว่าเป้า (ด่าน 12–13)
- **อบไหม้:** ถ้าเข็มเลยเข้าช่องไหม้ (สีน้ำตาลเข้ม) ถาดนั้นได้สูงสุด 1 ดาว หน้าผลบอก "ไหม้ — ลองเอาออกเร็วขึ้น · สูงสุด 1 ดาว"
  - **Why:** พิซซ่าไหม้แต่อย่างอื่นดีหมดเคยได้ 83 / 2 ดาว
- **ป้าย toast บนขั้นเตรียม:** วัดตำแหน่งป้าย ("ครบตามสูตร!" ฯลฯ) กับกล่องคำพูดลูกค้า ถ้าทับ ป้ายเลื่อนไปทางซ้าย (ยังอยู่เหนือพิซซ่า) ถ้ายังไม่พอค่อยลงไปใต้กล่องคำพูด
  - **Why:** งานค้าง r1: ป้ายทับคำพูดราว 1 วินาที
- **ลูกค้าด่าน 1–3:** ด่าน 3 ให้ยายสาลีเปิดถาดแรก ลุงนา/ยายสาลีสลับกันทีละถาดตลอดด่าน 1–3 (ก่อนด่าน 6 มีแค่สองตัวนี้ ไม่เปลี่ยนลำดับการแนะนำตัวละคร)
  - **Why:** ผู้เล่นรู้สึกว่าเจอลุงนาทุกถาด
- **ปุ่มลองใหม่:** ถ้าถาดนั้นได้น้อยกว่า 2 ดาว ปุ่มลองใหม่ (ปุ่มเดิม ลองถาดเดียว) จะเขียนว่า "ลองถาดนี้อีกครั้ง"
  - **Why:** บอกให้ชัดว่าลองแค่ถาดนี้ ไม่ต้องเริ่มด่านใหม่
- **จุดแตะ ≥44px (จอ 360 ด้วย):** ปุ่มเฟือง/เสียง/ปุ่มบนตำรา ขยายพื้นที่แตะแบบมองไม่เห็น ปุ่มราชโองการ ปุ่มซื้อ/ใส่อยู่ในร้าน ลิงก์เล็กในตั้งค่าและการ์ดปลดล็อก แถบเสียง ภาพไม่เปลี่ยน
  - **Why:** มาตรฐาน pro-standard (≥44px) หลายจุดยังเป็น 35–42px
- **สมุดเป็ด:** "คุณยายนักอบ ·" ไม่ห้อยท้ายบรรทัดแล้ว (ชื่อกับจุดอยู่ด้วยกัน)
  - **Why:** กฎตัดบรรทัดไทย
- **เสียงเกจอบ:** จังหวะกรอบเป็นเสียงสองโน้ตไล่ขึ้น (ต่างจากเสียงเข้าช่องเขียว) เพิ่มเสียงติ๊กสั้นเมื่อเข็มเลยช่องเขียว และติ๊กสองครั้งก่อนเข้าช่องไหม้ ใช้ซินธ์เดิม ไม่มีไฟล์เสียงใหม่ ปิดเสียงแล้วเงียบ
  - **Why:** เสียงเตือนกรอบกับเขียวเหมือนกันจนแยกไม่ออก ไม่มีเสียงเตือนก่อนไหม้
- **ร้าน:** แถว "ใส่อยู่" เตี้ยลง (50 → 41px ที่จอ 390) รายการเห็นมากขึ้น ตำแหน่งหัวร้าน/หมวกเชฟไม่เปลี่ยน ราคาไม่เปลี่ยน
  - **Why:** ทีมอยากเห็นของในร้านมากขึ้นต่อหน้าจอ

## loop r3 (local, not pushed), 1 Dec 2026
- **เกณฑ์ดาว:** ตั้งแต่ด่าน 16 2 ดาวต้องได้ต่ำกว่า 3 ดาวอย่างน้อย 5 คะแนน (2★ = min(3★ − 5, สูตรเดิม)) 3 ดาวไม่เปลี่ยน ผู้เล่นระดับกลางยังเหลือระยะเหนือ 1 ดาวอย่างน้อย +13
  - **Why:** เดิม 2★ = 88 กับ 3★ = 89 ห่างกันแค่ 1 คะแนน ดูเหมือนตั้งมั่ว ๆ
- **Safe area:** ปุ่มด้านล่างอยู่สูงจากขอบจออย่างน้อย inset + 16px บน iPhone ที่มีรอยบาก (เดิม inset + 12) ถ้า inset เป็น 0 จะได้ 32px เท่าเดิม HUD ด้านบนอยู่ต่ำกว่า inset + 10px อยู่แล้ว (viewport-fit=cover ตั้งไว้แล้ว)
  - **Why:** CD #5: ปุ่มชิดแถบโฮมเกินไปบนจอที่มีรอยบาก
- **ร้าน:** การ์ดสินค้าเตี้ยลง (ลด padding/line-height) ที่จอ 390×844 เห็นครบ 4 ใบในทุกแท็บ ชื่อไม่ถูกตัด ไม่ได้แตะพื้นที่เหนือหัวเชฟ/หมวก ราคาไม่เปลี่ยน
  - **Why:** ทีมอยากเห็นการ์ดครบ 4 ใบต่อหน้าจอ (รอบ 2 ได้ 3 ใบกับอีกบางส่วน)
- **เคล็ดลับอบกรอบ:** ออเดอร์กรอบพิเศษครั้งแรกจะมีการ์ดเคล็ดลับขึ้นหนึ่งครั้งก่อนขั้นอบ ("อบกรอบพิเศษ = เอาออกตอนเข็มอยู่ช่วงเขียวเข้มท้ายช่อง") ใช้สไตล์การ์ดบทสอนเดิม บันทึกในเซฟว่าเคยแสดงแล้ว ไม่มีภาพใหม่
  - **Why:** ผู้เล่นไม่รู้ว่าออเดอร์กรอบต้องเอาออกช้ากว่าปกติ
- **สรุปท้ายด่าน:** มีบรรทัด "ขั้นที่ควรฝึก: <ขั้น>" (มีภาษาอังกฤษตัวเล็ก) จากขั้นที่คะแนนเฉลี่ยต่ำสุดของด่านนั้น จะขึ้นก็ต่อเมื่อขั้นนั้นได้ต่ำกว่า 0.9
  - **Why:** ทีมอยากให้บอกว่าควรฝึกขั้นไหนต่อ
- **ลิงก์ในหน้าตั้งค่า:** วัดซ้ำที่จอ 360 แล้วพื้นที่กดสูง 45px (≥ 44) ไม่ต้องแก้
  - **Why:** STATUS รอบ 2 บอกว่ายังไม่ได้วัดซ้ำ
- **loop r3b:** อบไหม้จริง (เข็มเข้าโซนดำ) คะแนนส่วน "อบ" = 0 จึงไม่เห็น "91 คะแนนแต่ 1 ดาว" อีก ส่วนเกินเขียวเล็กน้อยยังหักแบบเดิม
  - **Why:** รอบ 3 เล่นถาดไหม้ได้ 91 คะแนนแต่ 1 ดาว ผู้เล่นจะงงว่าทำไม

## loop mockups-in (local, not pushed), 1 ธ.ค. 2026
พี่นัดดาเลือกภาพ A B C D ครบทุกอัน (t24u «ชอบทุกอันเลย») ใส่ในเกมเฉพาะในเครื่อง ยังไม่ push ยังไม่ขึ้นเว็บ ราคา / เพลง bgm-C / ความสมดุลไม่เปลี่ยน
- **A ตราประทับราชา:** หน้าชมของราชาเป็ดใช้ตราครั่งแดงมีหน้าเป็ดสวมมงกุฎ (Codex CLI แล้ว key พื้นครีม + ส้ม −15% เป็น WebP) แทนตราทองวงกลมว่าง ตราทองเดิมยังใช้ที่แบนเนอร์ตำราและร้าน
  - **Why:** วงกลมกลางตราว่าง ทีมกับ CD อยากได้ตราประทับที่มีหน้ากษัตริย์
- **B ถ้วยชีสขูด:** ขั้นโรยชีสใช้ชามไม้ชีสฝอยแทนก้อนชีสเหลืองที่วาดในโค้ด ขนาดใกล้ของเดิม ยังกดค้างแล้วลากเหมือนเดิม
  - **Why:** ก้อนชีสขาวบนโต๊ะดูเป็นก้อน ไม่เหมือนชีสขูดที่โรย
- **C ช่องสะสมที่ล็อก:** สมุดเป็ด ช่องที่ยังไม่เจอใช้ซองจดหมาย / กรอบเงาเป็ด / ใบหนังกุญแจ สลับกัน แทนหน้าเทากรองสี ชื่อ «ยังไม่เจอ» กับเลขด่านยังอยู่
  - **Why:** วงกลมเทาดูเป็นช่องว่าง ไม่สื่อว่าเป็นของสะสมที่ล็อกอยู่
- **D พรีวิว 4 โลก:** การ์ดเปิดตำราเล่ม 2–5 มีแถวรูป บึงบัว / ทุ่งข้าวสาลี / ป่าเห็ด / ปราสาทราชาเป็ด พร้อมคำบรรยาย ราคา ฿199 ไม่เปลี่ยน
  - **Why:** การ์ดมีแต่ชื่อโลกเป็นตัวอักษร ดูไม่ออกว่าแต่ละเล่มเป็นโลกแบบไหน

## loop mockups-in typography (local → live), 1 ธ.ค. 2026
พี่นัดดาอนุญาตให้ขึ้นเว็บ (t27u «ขึ้นได้ ดูพวกสัดส่วน text อะไรดีๆนะ») ปรับตัวอักษรและสัดส่วนก่อน push
- **การ์ดเปิดตำราเล่ม 2–5:** ชื่อโลก 8.5px ตัวหนา → 11px น้ำหนัก 500 ตัดเป็น 2 บรรทัดตามคำ (ทุ่ง / ข้าวสาลี, ปราสาท / ราชาเป็ด) ช่องว่างและการ์ดโปร่งขึ้น ราคา ฿199 ไม่เปลี่ยน
- **สมุดเป็ด:** ชื่อ 13px น้ำหนัก 600, คำบรรยาย/เลขด่าน 11px (เดิม 9px) ช่องที่ล็อกใหญ่ขึ้น (76×84)
- **หน้าชมของราชา:** เนื้อ 16px น้ำหนัก 500, ชื่อ 18px น้ำหนัก 600, บรรทัดอังกฤษ 11px เว้นระยะมากขึ้น
- **บทสอน/คำใบ้ในครัว:** ภาษาอังกฤษบนการ์ดและลิงก์อย่างน้อย 11px, คำใบ้บนจอ 600 แทน 700
- **ถ้วยชีสคำใบ้:** ชัดขึ้น (ความโปร่ง 0.88, กว้าง 80)
  - **Why:** ตัวอักษรบางจุดเล็กและแน่นเกินไป ถ้วยชีสตอนยังไม่กดดูจาง ช่องล็อกในกริดเล็ก

## responsive wide-window, round 2 (branch responsive-fullwindow, not live), 11 ธ.ค. 2026
- จอกว้าง (กว้าง ≥600 และอัตราส่วน ≥1.15): ฉากภาพวาดเต็มจอเหมือนเดิม ไม่ mirror ไม่เบลอ; UI ขยายตามความสูงจอ (ความสูงออกแบบ ~640–700 แทน 780) จึงใหญ่ขึ้นราว 11% ที่ 1920×1080
- หน้าแรก: เชฟยืนบนเคาน์เตอร์ ใหญ่เท่าที่ป้ายชื่อร้านเว้นที่ให้ และไม่เกินความละเอียดภาพต้นฉบับ
- มือถือแนวตั้ง: ไม่เปลี่ยน (โค้ดเดิม)
  - **Why:** UI/ตัวละครเล็กและไม่ยืนบนฉากเมื่อเปิดบนเดสก์ท็อป

## responsive wide-window, round 3 (branch responsive-fullwindow, not live), 11 ธ.ค. 2026
- จอกว้าง: UI สเกลตามความสูงจอ (ความสูงออกแบบ 640) ≈ 1.22× ของ live ที่ 1920×1080
- หน้าทำพิซซ่า (แป้ง/ซอส/ชีส/ท็อปปิ้ง/หั่น): ทิ้งแถบตารางแคบ → เคาน์เตอร์ไม้กว้าง + ผ้าตารางหมากรุกคลุมเกือบเต็มความกว้าง (ภาพ tile ตัดจากภาพโต๊ะเดิม) + ถาดไม้กลมใต้พิซซ่า; พิซซ่าใหญ่ ≈ 58% ของความสูงจอ; ชามท็อปปิ้งเรียงแถวกว้างบนโต๊ะ; การ์ดออเดอร์ซ้ายบน, ชิปขั้นตอนกลางบน, เหรียญขวาบน; แถบความคืบหน้า/ปุ่มเสร็จแล้วอยู่ระดับเดียวกับชาม
- เตา: เกจไม่ซ้อนปุ่มเอาออกบนจอกว้างมาก; ปุ่มหน้าเชฟย้ายไปมุมจอ; หน้าผล: พิซซ่าย่อลงแทนทับปุ่มลองใหม่
- หน้าแรก 4:3: ลดขนาดบับเบิลเชฟ; เชฟยืนบนเคาน์เตอร์ข้างป้ายเริ่มเลย
- มือถือแนวตั้ง: ไม่เปลี่ยน
  - **Why:** หน้าทำพิซซ่าบนเดสก์ท็อปดูเหมือนโทรศัพท์แปะบนจอ UI/พิซซ่าเล็ก

## Round 4 (wide windows)
- Desktop layouts for cookbook, dress-up, tools, customers, settings, intro, result, day-end (chef beside the card); oven/serve pizza ~1.7x, bigger starting dough; title chef feet on counter; bigger HUD text, readable Done; chef avatar always bottom-right; ultrawide table fills width; unsharp mask on up-scaled backgrounds. Phone portrait untouched (all rules gated on body.wide).

## r15 — Daily Challenge

Bangkok-date daily challenges with rotating memory, special-order and three-tray formats; monthly stamps and milestone coins; four complete, scrollable leaderboards; and local booth play with a self-contained QR code. Result breakdowns no longer overlap, the next button fits its label, and the speech-bubble tail enters with its panel. Daily runs use a consistent starting difficulty and the requested slice count.
