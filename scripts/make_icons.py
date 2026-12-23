"""Generates the PWA icons (a stack of mahjong tiles on green felt)."""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "app" / "icons"
S = 4  # supersampling factor


def draw_icon(size, maskable):
    W = size * S
    img = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if maskable:
        d.rectangle([0, 0, W, W], fill="#1f6045")
    else:
        d.rounded_rectangle([0, 0, W - 1, W - 1], radius=W * 0.22, fill="#1f6045")
    scale = 0.62 if maskable else 0.8
    tw, th = W * 0.42 * scale, W * 0.56 * scale
    dep = W * 0.045 * scale

    def tile(cx, cy, pips):
        x0, y0 = cx - tw / 2, cy - th / 2
        r = tw * 0.13
        d.rounded_rectangle([x0 - dep * 1.6, y0 + dep * 1.6, x0 + tw - dep * 1.6, y0 + th + dep * 1.6], r, fill=(0, 0, 0, 70))
        d.rounded_rectangle([x0 - dep, y0 + dep, x0 + tw - dep, y0 + th + dep], r, fill="#c9b57f")
        d.rounded_rectangle([x0, y0, x0 + tw, y0 + th], r, fill="#fffbee", outline="#9c8b5c", width=max(1, int(W * 0.004)))
        pr = tw * 0.12
        for (px, py, col) in pips:
            x, y = x0 + tw * px, y0 + th * py
            d.ellipse([x - pr, y - pr, x + pr, y + pr], outline=col, width=int(pr * 0.4))
            d.ellipse([x - pr * 0.35, y - pr * 0.35, x + pr * 0.35, y + pr * 0.35], fill=col)

    c = W / 2
    tile(c - tw * 0.32, c + th * 0.08, [(0.3, 0.25, "#1d4f9c"), (0.7, 0.75, "#1d4f9c")])
    tile(c + tw * 0.32, c - th * 0.05,
         [(0.3, 0.22, "#c0392b"), (0.7, 0.22, "#1e7a3c"), (0.5, 0.5, "#1d4f9c"),
          (0.3, 0.78, "#1e7a3c"), (0.7, 0.78, "#c0392b")])
    return img.resize((size, size), Image.LANCZOS)


OUT.mkdir(exist_ok=True)
draw_icon(192, False).save(OUT / "icon-192.png")
draw_icon(512, False).save(OUT / "icon-512.png")
draw_icon(512, True).save(OUT / "maskable-512.png")
