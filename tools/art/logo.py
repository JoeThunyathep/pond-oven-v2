# Every picture made from the game's logo. The original is art-src/brand/pond-oven-logo.png (Joe, 2026-12-15): put a new one there and run
#   uv run --with Pillow python tools/art/logo.py
from PIL import Image, ImageFilter
import os
R = os.path.join(os.path.dirname(__file__), "..", ".."); P = lambda *a: os.path.join(R, *a)
src = Image.open(P("art-src/brand/pond-oven-logo.png")).convert("RGBA")
logo = src.crop(src.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox())
def fit(w): return logo.resize((w, round(w * logo.height / logo.width)), Image.LANCZOS)
fit(1000).save(P("assets/img/ui/logo.webp"), quality=88, method=6)          # home page
fit(420).save(P("assets/img/ui/logo-s.webp"), quality=84, method=6)         # loading card, share picture
fit(600).save(P("assets/img/guide/logo.webp"), quality=84, method=6)        # guide pages
CREAM = (255, 243, 220)
def icon(n, k): # the whole logo on cream
    c = Image.new("RGB", (n * 4, n * 4), CREAM); l = fit(round(n * 4 * k)); c.paste(l, ((n * 4 - l.width) // 2, (n * 4 - l.height) // 2), l); return c.resize((n, n), Image.LANCZOS)
for n in (180, 192, 512): icon(n, .9).save(P(f"assets/meta/icon-{n}.png"), optimize=True)
ims = [icon(n, .98) for n in (16, 32, 48)]; ims[-1].save(P("favicon.ico"), sizes=[(16, 16), (32, 32), (48, 48)], append_images=ims[:-1])
bg = Image.open(P("assets/img/bg-shop-wide.webp")).convert("RGB") # the picture shown when the link is shared: the shop, the logo and Uncle Na cheering
k = max(1200 / bg.width, 630 / bg.height); bg = bg.resize((round(bg.width * k), round(bg.height * k)), Image.LANCZOS); top = round((bg.height - 630) * .55); room = bg.crop(((bg.width - 1200) // 2, top, (bg.width - 1200) // 2 + 1200, top + 630))
na = Image.open(P("assets/img/cust-na-cheer.webp")).convert("RGBA"); na = na.crop(na.getbbox()); na = na.resize((round(440 * na.width / na.height), 440), Image.LANCZOS)
l = fit(600); sh = Image.new("RGBA", room.size, (0, 0, 0, 0)); d = Image.new("RGBA", l.size, (60, 25, 10, 0)); d.putalpha(l.getchannel("A").point(lambda v: v * 115 // 255)); x, y = 80, (630 - l.height) // 2
sh.paste(d, (x, y + 10), d); room = Image.alpha_composite(room.convert("RGBA"), sh.filter(ImageFilter.GaussianBlur(8))); room.alpha_composite(l, (x, y)); room.alpha_composite(na, (1150 - na.width, 180)); room.convert("RGB").save(P("assets/meta/og-1200x630.jpg"), quality=88, optimize=True)
print("logo", logo.size)
