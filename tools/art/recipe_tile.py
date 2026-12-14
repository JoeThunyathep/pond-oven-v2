"""assets/img/ui/tile-recipes.webp: the recipe book on the home page, the level book and the order page. Put together from the game's own art: the book's painted page
(book/b01-page) washed out to plain paper with its red ribbon, and the little pizza of the level book (ui/ing-5) on top.
    uv run --with Pillow --with numpy python tools/art/recipe_tile.py"""
import pathlib, numpy as np
from PIL import Image, ImageDraw, ImageFilter
I = pathlib.Path(__file__).resolve().parents[2] / 'assets/img'; K = 4; W, H = 133 * K, 144 * K
pg = Image.open(I / 'book/b01-page.webp').convert('RGBA'); w, h = pg.size
pg = pg.resize((round(98 * K), round(132 * K)), Image.LANCZOS); a = np.array(pg).astype(float); y, x = np.mgrid[0:pg.height, 0:pg.width]; X, Y = x / pg.width, y / pg.height
inner = np.clip(np.minimum.reduce([(X - .13) / .05, (.93 - X) / .04, (Y - .05) / .03, (.94 - Y) / .03]), 0, 1)[..., None]   # the map goes, the painted edge stays
paper = np.array([252, 240, 212]) + (np.random.default_rng(4).normal(0, 2.2, a.shape[:2])[..., None]); a[..., :3] = a[..., :3] * (1 - inner * .93) + paper * inner * .93
book = Image.fromarray(a.clip(0, 255).astype('uint8')).rotate(5, expand=True, resample=Image.BICUBIC)
o = Image.new('RGBA', (W, H)); o.alpha_composite(book, ((W - book.width) // 2, (H - book.height) // 2))
d = ImageDraw.Draw(o)
pz = Image.open(I / 'ui/ing-5.webp').convert('RGBA'); s = 76 * K / pz.width; pz = pz.resize((round(pz.width * s), round(pz.height * s)), Image.LANCZOS)
px, py = (W - pz.width) // 2 + 5 * K, (H - pz.height) // 2 - 9 * K
sh = Image.new('RGBA', o.size); sh.paste((96, 48, 20, 110), (px + K, py + 3 * K), pz.split()[3]); o.alpha_composite(sh.filter(ImageFilter.GaussianBlur(2 * K))); o.alpha_composite(pz, (px, py))
for k, (x0, x1) in enumerate([(44, 94), (50, 84)]): d.line([(x0 * K, (109 + k * 9) * K - 3 * K), (x1 * K, (109 + k * 9) * K)], fill=(150, 104, 70, 255), width=round(2.6 * K))  # two lines of writing
m = o.split()[3].filter(ImageFilter.MaxFilter(9)); out = Image.new('RGBA', o.size); out.paste((107, 62, 42, 255), (0, 0), m); out.alpha_composite(o)                          # the brown outline of the other tiles
out.resize((133, 144), Image.LANCZOS).save(I / 'ui/tile-recipes.webp', quality=92, method=6)
