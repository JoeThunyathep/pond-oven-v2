# AGENTS.md

Pond Oven, the web game. Static site, no build step for the game itself. Live at <https://pondoven.aspire-haus.com/> (Cloudflare Worker
`pondoven-web`). `README.md` explains the game and the modules, `CHANGELOG.md` every release.

## Rules from the owner
- No four-point sparkle (the glyph or drawn) anywhere. `deploy/build.sh` refuses to build when the glyph comes back.
- Every page has back and home. Leaving a level that is under way asks first.
- It must look like a game, not a web page, and fit every window: nothing overlaps, nothing is cut.

## Where things are
- `js/rig.js` moves the painted characters (blink, gaze, head, breath, wings) and holds the acting (`play(actor, "wave" | "cheer")`, `talk`, `lookAt`).
  `js/rig-data.js` is generated. `js/pizza3d.js` draws the pizza at an angle. `css/r20.css` loads after `style.css`: put new styles there.
- The player's character is `save.hero` (`js/heroes.js`: girl, boy, five ducks). Scenes hold `HUMAN`, which reads it, so never name a sprite for the chef yourself; a missing picture falls back
  to the girl. A brand-new save starts on the welcome page (`js/welcome.js`, `css/welcome.css`, scene `welcome`); `save.welcomed` ends it. Its sizes come from `layout()` there.
- Wide layouts are drawn for at least `WIDE_MIN` design px across (`resize()` in `js/game.js`). Place things from `--wx0` / `--wx1`, not fixed numbers.
- The cache version `?v=YYYYMMDDrNN` is one string in every file. Change it only with `tools/bump.sh`.

- Typing on a phone (`js/keyboard.js`): while a text field has the focus the game is not laid out again, `<body>` has the class `typing`, and `--vt` / `--vb` say what the keyboard hides.
  A new form with a text field sits between them, like `#namecard` in `css/welcome.css`; `node welcome.mjs ../out/keys keys` checks it.
- Accounts and the online rankings: `js/account.js` (dialog, scores), `js/rankings-online.js`, `css/account.css`; the server is `server/` (read `server/README.md`). Accounts are optional: the game must play
  the same when `/api` doesn't answer. `js/cloud-save.js` keeps a logged-in player's progress with the account and `js/cloud-merge.js` joins two devices.
  A new key in `save` travels by itself (the side that changed it wins); a counter or a collection of owned things must be listed at the top of `cloud-merge.js`.
  Raising `save.ver`: pages stop syncing with an account whose `ver` differs from theirs (`readable()` in `cloud-save.js`), so ship the step that upgrades the account's copy together with the new `ver`. `game.js` only calls `startPlay`, `finishPlay`, `dropPlay`, `openAccount`, `offerAccount` and `renderOnline`.
  A new player names the shop and is then offered an account (`offerAccount`); skipping shows once that the save can get lost. Nothing is asked at the booth or when the server doesn't answer.
  Adding a level or changing how many pizzas one has: run `npm test` in `server/`, update `LEVEL_PIZZAS` and deploy the server too, or that level never ranks.
- Privacy and cookies: `js/consent.js` asks once before the first play (old players once on the title page) and sits in Settings. Anything new that is stored on the device needs its line in both languages in
  `privacy.html` (`node consent.mjs` compares them). If it changes what players agreed to, raise `POLICY` and the version at the bottom of the page. The checks aren't asked unless they set `pond.qa.consent` to `ask`.

- The recipe book is `js/recipebook.js` + `css/recipes.css`: one overlay (`#recipes`) over any page, so an order under it is never entered again. It stores nothing: what is met, the counts and the best
  level come from the levels, `days`, `best` and `done`. A new recipe needs a line in `NOTE` there and an entry in `HINTS` of `js/guess.js`.
- Guess orders (`js/guess.js`): `pickGuess(level, orders)` decides from the level alone, never from the save, so a retry asks the same. `when` in a hint is checked against the recipe's `need`: make it as wide
  as the words can be understood, because it decides which cards may stand next to the right one. The bonus is paid once (`save.paid["<level id>:<tray>:g"]`) and never touches score or stars.
  A guess is never a mood order too: `startCustomer()` keeps a mood order that is due (`aiDue`) for the next tray, and `makeCraving()` returns on `order.guess`. Other scripts that play level 6 or later can answer with `__game.pickCard(__game.guess().recipe)`.

- Books: `js/books.js` puts the books of `js/levels/` together. Levels (1 to 30) and pages (1 to 6) are counted through all books; `save.days` knows only the number. A book is open when the last level before
  it has a star (`isOpen`), never by a flag in the save. `DAY_COUNT` is the number of all levels, `BOOK1_END` the end of book 1 (the reward for "all levels" stays there). The card that opens book 2 and the shelf are in `js/pond-page.js`.
  More pages for book 2: add levels and a page in `book02.js`, then `LEVEL_PIZZAS` on the server, at the end only: open pages with fewer levels keep playing.
- Toppings: new ones go to the end of `TOP_ORDER` with `book: 2`. `BASE_TOPS` and `BASE_RECIPES` are what book 1, its mood orders and the daily order may deal, and `ALL` and `THEMES` in `js/secret-menu.js` decide the daily order for
  everybody: never add to these four. Pictures of a later book load with the first level that uses them (`ensureTops` in `js/assets.js`); a level whose pictures don't arrive doesn't start.
- Half and half (request `half`): the rules are in `js/halves.js`, the kitchen's part in `js/halves-ui.js`, styles in `css/pond.css`. `order.need` stays the sum of both sides, so code that asks only for names and counts needs no change;
  what a piece counts for is asked from `tally()`. These orders are never a guess, a mood or a memory order, and never the first serving of a recipe.

## Logo (Joe, 2026-12-15)
The game's only logo is the watercolor one from the pitch slides: `art-src/brand/pond-oven-logo.png`. Use it wherever a Pond Oven logo is shown, in the game, slides, store and posts.
`uv run --with Pillow python tools/art/logo.py` makes every picture from it: home page, loading card, guide, app icons, favicon and the picture for shared links.
The yellow-letter logo (`art-src/sheets/ui-logo-*.webp`, r24 to r32) is retired. Its shape is in `logoTall()` and `LOGO_H` in `js/game.js`: change them with the logo's proportions and run `title.mjs`.

## Characters
- Sheets: `art-src/sheets/` (three figures on flat magenta). Prompt: `art-src/prompt-gesture-sheet.md`. Made with Codex (Granny Sali, icons) and Grok (the others).
- A new or redrawn character: save its sheet as `wave-<id>.webp`, run `tools/art/build_frames.py`, look at `tools/out/frames.png`, then run the checks.

## Guide pages for search engines and AI assistants (Joe, 2026-12-14)
The game is one canvas, so its words live in the guide: `/guide` (Thai) and `/en/guide` (English), plus `/sitemap.xml` and `/llms.txt`.
`deploy/pages.mjs` writes all four into `deploy/dist` at every build; nothing to commit. Guests, recipes, toppings, steps and level names
come from `js/content.js`, `js/config.js` and `js/levels/book01.js`. The text around them is `COPY` in `pages.mjs`: change it when the price,
the books, an account or the devices change. Its logo, shop and table are smaller copies in `assets/img/guide/`
(redo them with cwebp when the originals change). The settings page and the `<noscript>` text link to the guide. Look at it with
`./deploy/build.sh && cd deploy && npx wrangler@latest dev`.

## Checks before a release
`cd tools/qa && npm i && npx playwright install chromium webkit`, then (add `WK=1` for the Safari engine):
- `node tour.mjs ../out/shots 1258x1000,390x844,1000x864,1920x1080,360x640` photographs every page and lists overlaps, cut text and covered buttons. It must say `issues 0`.
- `node play.mjs` plays a level with real drags in both engines. It must say `failures 0`.
- `node resize.mjs ../out/resize` resizes the window on every page and compares it with one opened at that size. It must say `resize issues 0`. Anything placed in a scene's `enter()` must also be placed again from `resize()`.
- `node welcome.mjs ../out/welcome` plays the welcome page with all seven characters and follows each through the game. It must say `welcome issues 0`.
  Every script starts as a returning player; `open(url, w, h, { fresh: true })` starts as a new one, `{ hero: "duck-snow" }` as that character.
- `node title.mjs ../out/title` opens the home page at 21 window shapes: chef and Uncle Na whole, nothing over their faces, no text outside its frame. It must say `title issues 0`.
- `node decorate.mjs ../out/decorate` buys, previews, places and removes decorations at 11 sizes. It must say 0 failures.
- `node account.mjs ../out/acc` walks the account flow on a local server (how to start it is in the file). Don't rebuild `deploy/dist` while it runs: the local server answers 404 for new files for a few seconds and the game stays on the loading screen. It must say `failures 0`. Run it when accounts, rankings or Settings change.
- `node cloud.mjs ../out/cloud` plays on two browsers as two devices of one account (local server, as for `account.mjs`). It must say `failures 0`. Run it when the save or `cloud-*.js` change.
- `node cutoff.mjs ../out/cutoff` drops the network in the middle of saves (local server, as for `account.mjs`): nothing is lost or counted twice. It must say `failures 0`.
- `node consent.mjs ../out/consent` checks the privacy and cookie notice and that `privacy.html` names everything the game stores. It must say `failures 0`.
- `node noapi.mjs` plays with the server refused, hanging and broken. It must say `failures 0`.
- `node cast.mjs ../out/cast`, `smooth.mjs`, `hats.mjs`, `popups.mjs ../out/popups`, `fps.mjs`, `fallbacks.mjs`, `unlock.mjs` cover the rest. Look at the pictures too.
- `node friends.mjs ../out/friends` checks the hearts, the guest card, the letters and the gifts of the customers book (both engines). It must say `failures 0`.
- `node recipes.mjs ../out/recipes` checks the recipe book from home, the level book and an order (a look-up must change nothing), `node guess.mjs ../out/guess` the orders that say only a feeling:
  hint data, rules, tap, mouse, keyboard, retry (both engines). Both must say `failures 0`. Run `guess.mjs` after changing a recipe, a level or an order.
- `node lotus-data.mjs` (no browser) compares book 1, its guesses and 60 days of the daily order with r30, checks the data of book 2 and half and half, and prints what players without skills score in levels 15 to 30. Run it after any
  change to a topping, a recipe, a level or the secret menu. `node lotus.mjs ../out/lotus` plays book 2 in the browser: an old save, level 20's ending, what is downloaded, every new topping, half and half, a whole level, the recipe book
  (a size and a part can be given: `390x844 half`). Both must say `failures 0`.
- `node eat.mjs ../out/eat` (add `meh` for a burnt pizza) and `node undo.mjs ../out/undo` play the meal at the counter and the undo button, `node keys.mjs ../out/keys` makes a pizza from the keyboard. All must say `failures 0`.
- `node playtest.mjs r.jsonl child,average 3,12,20` lets three imperfect players play levels with real touches (add `mouse` for a wide window, `daily` as a level). Run it after changing scores, stars, times or orders, and compare the stars.

## Release
Bump the version, add a CHANGELOG entry, run the checks, commit on `main`, then `./deploy/ship.sh`.
Roll back with `npx wrangler@latest rollback <version id>` in `deploy/`.
Pushing to `main` is always fine without asking, and every push to `main` goes live (Joe, 2026-12-14). Cloudflare has no Git link, so a plain
`git push` changes nothing on the site: commit on `main`, then run `./deploy/ship.sh`, which builds, pushes, deploys and checks the live files.
