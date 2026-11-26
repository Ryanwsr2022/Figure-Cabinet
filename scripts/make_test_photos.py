"""Draw made-up "shop photos" of a figure for trying the cutout on this computer.

Three backdrops: a plain studio white, a soft colour gradient, and a busy
room. The files go to dev/test and are never published.
"""

import pathlib
import random

from PIL import Image, ImageDraw, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "dev" / "test"
W, H = 1200, 1600


def gradient(top, bottom):
    image = Image.new("RGB", (W, H))
    draw = ImageDraw.Draw(image)
    for y in range(H):
        t = y / (H - 1)
        draw.line([(0, y), (W, y)], fill=tuple(round(a + (b - a) * t) for a, b in zip(top, bottom)))
    return image


def busy_room(rng):
    image = gradient((196, 178, 160), (120, 104, 96))
    draw = ImageDraw.Draw(image)
    for _ in range(46):
        x, y = rng.randrange(-100, W), rng.randrange(-100, H - 300)
        w, h = rng.randrange(60, 320), rng.randrange(80, 420)
        colour = tuple(rng.randrange(40, 230) for _ in range(3))
        draw.rectangle([x, y, x + w, y + h], fill=colour)
    draw.rectangle([0, H - 260, W, H], fill=(96, 70, 52))
    return image.filter(ImageFilter.GaussianBlur(7))


def figure_layer():
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    cx = W // 2
    d.ellipse([cx - 250, 1380, cx + 250, 1500], fill=(46, 48, 56, 255))            # base
    d.ellipse([cx - 236, 1372, cx + 236, 1476], fill=(70, 74, 86, 255))
    d.polygon([(cx - 60, 1110), (cx - 20, 1110), (cx - 30, 1420), (cx - 80, 1420)], fill=(244, 214, 196, 255))  # legs
    d.polygon([(cx + 20, 1110), (cx + 60, 1110), (cx + 80, 1420), (cx + 30, 1420)], fill=(244, 214, 196, 255))
    d.polygon([(cx - 90, 640), (cx + 90, 640), (cx + 250, 1150), (cx - 250, 1150)], fill=(250, 250, 252, 255))  # white dress
    d.polygon([(cx - 250, 1150), (cx + 250, 1150), (cx + 262, 1190), (cx - 262, 1190)], fill=(40, 96, 190, 255))
    d.rectangle([cx - 92, 620, cx + 92, 668], fill=(40, 96, 190, 255))
    d.polygon([(cx - 90, 660), (cx - 150, 700), (cx - 260, 980), (cx - 220, 1000)], fill=(244, 214, 196, 255))  # arms
    d.polygon([(cx + 90, 660), (cx + 150, 690), (cx + 330, 520), (cx + 300, 490)], fill=(244, 214, 196, 255))
    d.line([(cx + 318, 300), (cx + 318, 1380)], fill=(170, 130, 60, 255), width=9)   # a thin staff
    d.ellipse([cx + 280, 230, cx + 356, 306], fill=(240, 80, 110, 255))
    d.ellipse([cx - 130, 380, cx + 130, 640], fill=(244, 214, 196, 255))             # head
    d.pieslice([cx - 150, 350, cx + 150, 650], 180, 360, fill=(238, 196, 70, 255))   # hair
    for dx, length in [(-150, 420), (-118, 520), (118, 500), (150, 400)]:
        d.polygon([(cx + dx - 16, 500), (cx + dx + 16, 500), (cx + dx + (8 if dx > 0 else -8), 500 + length)], fill=(238, 196, 70, 255))
    for dx in range(-170, -60, 22):                                                    # loose strands
        d.line([(cx + dx, 520), (cx + dx - 60, 900)], fill=(226, 180, 60, 255), width=3)
    d.ellipse([cx - 62, 500, cx - 34, 536], fill=(60, 120, 200, 255))
    d.ellipse([cx + 34, 500, cx + 62, 536], fill=(60, 120, 200, 255))
    return layer


def shadow_layer():
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(layer).ellipse([W // 2 - 330, 1400, W // 2 + 380, 1540], fill=(40, 40, 50, 120))
    return layer.filter(ImageFilter.GaussianBlur(28))


def noisy(image, rng):
    pixels = image.load()
    for _ in range(W * H // 6):
        x, y = rng.randrange(W), rng.randrange(H)
        r, g, b = pixels[x, y]
        n = rng.randrange(-7, 8)
        pixels[x, y] = (max(0, min(255, r + n)), max(0, min(255, g + n)), max(0, min(255, b + n)))
    return image


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    rng = random.Random(7)
    figure = figure_layer()
    backdrops = {
        "studio-white": gradient((252, 252, 252), (226, 228, 232)),
        "soft-blue": gradient((176, 208, 236), (228, 236, 246)),
        "busy-room": busy_room(rng),
    }
    for name, backdrop in backdrops.items():
        scene = backdrop.convert("RGBA")
        if name != "busy-room":
            scene = Image.alpha_composite(scene, shadow_layer())
            ImageDraw.Draw(scene).text((40, H - 70), "(c) SAMPLE SHOP", fill=(150, 150, 156, 255))
        scene = Image.alpha_composite(scene, figure).convert("RGB")
        noisy(scene, rng).save(OUT / f"{name}.jpg", quality=86)
        print("wrote", f"{name}.jpg")
    figure.crop(figure.getbbox()).save(OUT / "already-cut.png")
    print("wrote already-cut.png")


if __name__ == "__main__":
    main()
