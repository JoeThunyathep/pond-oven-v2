"""assets/img/ui/btn-cream.webp: the quiet twin of the green plank button. Same painted wood, pale, without the leaf.
    uv run --with Pillow --with numpy python tools/art/cream_button.py"""
import pathlib, numpy as np
from PIL import Image
U = pathlib.Path(__file__).resolve().parents[2] / 'assets/img/ui'
a = np.array(Image.open(U / 'btn-cook.webp').convert('RGBA')).astype(float)
W = a.shape[1]; r = a[:, W // 2:]; a = np.concatenate([r[:, ::-1], r], 1)          # the right half has no leaf: mirror it
rgb, al = a[..., :3], a[..., 3:]; L = rgb @ np.array([.3, .59, .11])
green = np.clip((rgb[..., 1] - rgb[..., 0] - 8) / 40, 0, 1)[..., None]              # wood is green, the outline is brown and stays
stops = [(20, (122, 74, 44)), (70, (176, 120, 74)), (110, (222, 184, 132)), (150, (246, 226, 188)), (185, (253, 242, 215)), (255, (255, 252, 240))]
x = [s[0] for s in stops]; new = np.dstack([np.interp(L, x, [s[1][i] for s in stops]) for i in range(3)])
a = np.dstack([rgb * (1 - green) + new * green, al]).clip(0, 255).astype('uint8')
ys = np.where(a[..., 3].max(1) > 20)[0]; a = a[max(0, ys[0] - 2):ys[-1] + 3]
Image.fromarray(a).save(U / 'btn-cream.webp', quality=92, method=6); print(a.shape)
