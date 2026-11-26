"""Draw the sample figures in samples/.

The repository holds no photos of real figures. These six are made-up
characters, drawn here from plain shapes on a clear background and trimmed to
the figure, the way a cutout is. An empty cabinet can show them, so that the
page can be tried before any photo is added. Run this again after changing one:

    python3 scripts/make_samples.py

Each figure is drawn in a space of its own, and BOX gives the part of that
space the figure takes up (left, top, width, height), which becomes the edge of
the picture. Measure it again in a browser after changing a figure:
document.querySelector("svg > g").getBBox().
"""

import math
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "samples"

SKIN = "#f7d9c4"
INK = "#27323f"
BLUSH = "#f0a39b"


def base(cx, cy, rx, ry, top, side, depth=10):
    """A round stand: its top face, and the rim below it."""
    return (
        f'<ellipse cx="{cx}" cy="{cy + depth}" rx="{rx}" ry="{ry}" fill="{side}"/>'
        f'<rect x="{cx - rx}" y="{cy}" width="{2 * rx}" height="{depth}" fill="{side}"/>'
        f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{top}"/>'
    )


def face(cx, cy, r, eye=INK):
    """A head with two eyes, a little colour in the cheeks and a smile."""
    dx = r * 0.36
    eyes = "".join(
        f'<ellipse cx="{cx + side * dx:.1f}" cy="{cy + r * 0.14:.1f}" rx="{r * 0.1:.1f}" ry="{r * 0.17:.1f}" fill="{eye}"/>'
        f'<circle cx="{cx + side * dx + r * 0.03:.1f}" cy="{cy + r * 0.07:.1f}" r="{r * 0.035:.1f}" fill="#ffffff"/>'
        f'<ellipse cx="{cx + side * dx * 1.55:.1f}" cy="{cy + r * 0.44:.1f}" rx="{r * 0.14:.1f}" ry="{r * 0.07:.1f}" fill="{BLUSH}" opacity="0.75"/>'
        for side in (-1, 1)
    )
    smile = (
        f'<path d="M{cx - r * 0.1:.1f} {cy + r * 0.5:.1f} q{r * 0.1:.1f} {r * 0.1:.1f} {r * 0.2:.1f} 0" '
        f'fill="none" stroke="{eye}" stroke-width="{max(2, r * 0.04):.1f}" stroke-linecap="round"/>'
    )
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{SKIN}"/>' + eyes + smile


def limb(path, colour, width):
    return f'<path d="{path}" fill="none" stroke="{colour}" stroke-width="{width}" stroke-linecap="round" stroke-linejoin="round"/>'


def star(cx, cy, outer, inner, colour):
    points = []
    for step in range(10):
        radius = outer if step % 2 == 0 else inner
        angle = -math.pi / 2 + step * math.pi / 5
        points.append(f"{cx + radius * math.cos(angle):.1f},{cy + radius * math.sin(angle):.1f}")
    return f'<polygon points="{" ".join(points)}" fill="{colour}"/>'


def aurora():
    hair, dress, trim, boots = "#f3c64f", "#4f9fe0", "#ffffff", "#2f5f9e"
    return "".join(
        [
            base(150, 470, 112, 20, "#5b6b7e", "#3d4a5a"),
            f'<path d="M92 112 C68 232 84 332 108 374 L150 300 L192 374 C216 332 232 232 208 112 Z" fill="{hair}"/>',
            f'<rect x="129" y="330" width="18" height="132" rx="8" fill="{SKIN}"/>',
            f'<rect x="153" y="330" width="18" height="132" rx="8" fill="{SKIN}"/>',
            f'<path d="M125 416 h26 v48 h-34 q0 -14 8 -16 z" fill="{boots}"/>',
            f'<path d="M149 416 h26 v32 q8 2 8 16 h-34 z" fill="{boots}"/>',
            f'<path d="M120 188 L180 188 L212 344 Q150 372 88 344 Z" fill="{dress}"/>',
            f'<path d="M88 344 Q150 372 212 344 L216 362 Q150 392 84 362 Z" fill="{trim}"/>',
            f'<path d="M130 188 L150 214 L170 188 Z" fill="{trim}"/>',
            limb("M122 198 Q94 246 102 298", SKIN, 15),
            limb("M178 198 Q222 178 238 128", SKIN, 15),
            f'<rect x="142" y="158" width="16" height="36" fill="{SKIN}"/>',
            face(150, 112, 54),
            f'<path d="M95 118 C90 54 128 44 150 46 C174 44 212 54 205 118 C190 92 170 80 150 82 C130 80 110 92 95 118 Z" fill="{hair}"/>',
            limb("M238 128 L246 96", "#c9d3dd", 5),
            star(248, 66, 34, 14, "#ffd166"),
        ]
    )


def vega():
    hair, jacket, shorts, accent = "#27b8a9", "#ff6b6b", "#2d3a4b", "#ffe066"
    return "".join(
        [
            base(140, 428, 96, 17, "#ff9eb1", "#e0718a"),
            f'<path d="M86 104 C76 150 84 176 100 190 L180 190 C196 176 204 150 194 104 Z" fill="{hair}"/>',
            limb("M124 300 L112 420", SKIN, 17),
            limb("M156 300 L176 420", SKIN, 17),
            f'<path d="M98 404 h28 v22 h-36 q0 -14 8 -22 z" fill="{accent}"/>',
            f'<path d="M164 404 h28 q8 8 8 22 h-36 z" fill="{accent}"/>',
            f'<path d="M108 268 L172 268 L182 318 L142 310 L100 318 Z" fill="{shorts}"/>',
            f'<path d="M112 178 L168 178 L180 276 L100 276 Z" fill="{jacket}"/>',
            f'<path d="M136 178 L140 276 L146 276 L144 178 Z" fill="{accent}"/>',
            limb("M114 190 Q84 216 104 250", jacket, 16),
            limb("M166 190 Q206 160 214 96", jacket, 16),
            f'<circle cx="214" cy="90" r="11" fill="{SKIN}"/>',
            f'<rect x="133" y="152" width="14" height="30" fill="{SKIN}"/>',
            face(140, 106, 52),
            f'<path d="M86 112 C80 48 116 38 140 40 C166 38 202 50 194 112 C184 84 164 72 140 74 C118 72 96 86 86 112 Z" fill="{hair}"/>',
            f'<path d="M150 44 q22 -34 44 -8 q-24 -4 -30 18 z" fill="{hair}"/>',
        ]
    )


def noir():
    hair, gown, trim, glove = "#3a2a5c", "#1e2140", "#c9a227", "#f4f1ea"
    return "".join(
        [
            base(160, 596, 128, 22, "#3b3f5c", "#25283f"),
            f'<path d="M108 96 C76 250 86 420 104 500 L160 380 L216 500 C234 420 244 250 212 96 Z" fill="{hair}"/>',
            f'<path d="M128 188 L192 188 L250 590 Q160 618 70 590 Z" fill="{gown}"/>',
            f'<path d="M70 590 Q160 618 250 590 L252 600 Q160 630 68 600 Z" fill="{trim}"/>',
            f'<path d="M134 250 Q160 262 186 250 L188 262 Q160 274 132 262 Z" fill="{trim}"/>',
            limb("M132 198 Q106 236 150 262", glove, 14),
            limb("M188 198 Q214 236 170 262", glove, 14),
            f'<path d="M150 262 L196 222 L204 234 L162 272 Z" fill="{trim}"/>',
            f'<rect x="152" y="140" width="16" height="52" fill="{SKIN}"/>',
            face(160, 100, 48),
            f'<path d="M110 106 C104 46 140 38 160 40 C182 38 216 48 210 106 C196 80 178 72 160 86 C146 72 124 80 110 106 Z" fill="{hair}"/>',
            f'<path d="M196 58 l10 -22 l8 20 l22 2 l-18 12 l6 22 l-18 -14 z" fill="{trim}"/>',
        ]
    )


def chibi():
    hair, dress, trim, boots = "#f3c64f", "#4f9fe0", "#ffffff", "#2f5f9e"
    return "".join(
        [
            base(150, 282, 92, 14, "#5b6b7e", "#3d4a5a", 8),
            f'<path d="M60 124 C44 190 60 232 84 246 L216 246 C240 232 256 190 240 124 Z" fill="{hair}"/>',
            f'<rect x="126" y="236" width="18" height="44" rx="8" fill="{boots}"/>',
            f'<rect x="156" y="236" width="18" height="44" rx="8" fill="{boots}"/>',
            f'<path d="M124 186 L176 186 L196 250 Q150 264 104 250 Z" fill="{dress}"/>',
            f'<path d="M104 250 Q150 264 196 250 L198 260 Q150 276 102 260 Z" fill="{trim}"/>',
            limb("M124 196 Q104 214 108 232", SKIN, 13),
            limb("M176 196 Q196 214 192 232", SKIN, 13),
            face(150, 110, 92),
            f'<path d="M56 122 C48 22 112 4 150 6 C192 4 254 22 244 122 C226 76 190 58 150 62 C112 58 76 76 56 122 Z" fill="{hair}"/>',
            star(226, 52, 22, 9, "#ffd166"),
        ]
    )


def conductor():
    tin, dark, light, accent = "#9fb3c8", "#52667a", "#dbe6f0", "#e76f51"
    return "".join(
        [
            base(150, 448, 104, 18, "#6b7f93", "#465869"),
            f'<rect x="118" y="340" width="26" height="104" rx="6" fill="{dark}"/>',
            f'<rect x="156" y="340" width="26" height="104" rx="6" fill="{dark}"/>',
            f'<rect x="108" y="428" width="44" height="20" rx="8" fill="{tin}"/>',
            f'<rect x="148" y="428" width="44" height="20" rx="8" fill="{tin}"/>',
            f'<rect x="92" y="190" width="116" height="164" rx="22" fill="{tin}"/>',
            f'<rect x="112" y="214" width="76" height="52" rx="8" fill="{light}"/>',
            f'<circle cx="132" cy="240" r="9" fill="{accent}"/>',
            f'<rect x="150" y="232" width="28" height="6" rx="3" fill="{dark}"/>',
            f'<rect x="150" y="244" width="20" height="6" rx="3" fill="{dark}"/>',
            f'<rect x="112" y="286" width="76" height="10" rx="5" fill="{dark}"/>',
            f'<rect x="112" y="306" width="76" height="10" rx="5" fill="{dark}"/>',
            limb("M94 214 Q58 250 70 304", dark, 18),
            f'<circle cx="70" cy="308" r="14" fill="{tin}"/>',
            limb("M206 214 Q244 190 240 126", dark, 18),
            f'<circle cx="240" cy="122" r="14" fill="{tin}"/>',
            limb("M240 122 L276 42", light, 5),
            f'<circle cx="276" cy="42" r="6" fill="{accent}"/>',
            f'<rect x="138" y="166" width="24" height="28" fill="{dark}"/>',
            f'<rect x="84" y="66" width="132" height="106" rx="26" fill="{tin}"/>',
            f'<rect x="100" y="88" width="100" height="56" rx="16" fill="{INK}"/>',
            f'<circle cx="128" cy="116" r="13" fill="#ffe066"/>',
            f'<circle cx="172" cy="116" r="13" fill="#ffe066"/>',
            f'<rect x="146" y="38" width="8" height="30" fill="{dark}"/>',
            f'<circle cx="150" cy="30" r="12" fill="{accent}"/>',
            f'<rect x="68" y="98" width="18" height="40" rx="6" fill="{dark}"/>',
            f'<rect x="214" y="98" width="18" height="40" rx="6" fill="{dark}"/>',
        ]
    )


def whale():
    body, belly, fin, mark = "#6fb8f2", "#e9f5ff", "#4a94d6", "#ffd166"
    return "".join(
        [
            f'<path d="M388 150 C430 110 446 70 470 54 C476 96 468 132 446 160 C470 172 486 190 492 214 C456 214 420 202 392 178 Z" fill="{fin}"/>',
            f'<path d="M30 190 C30 96 120 44 232 44 C330 44 404 96 404 172 C404 246 330 286 220 286 C110 286 30 262 30 190 Z" fill="{body}"/>',
            f'<path d="M36 214 C70 262 140 286 220 286 C306 286 372 262 396 214 C340 240 276 250 212 250 C140 250 80 238 36 214 Z" fill="{belly}"/>',
            f'<path d="M196 214 C176 252 196 280 236 284 C226 258 226 236 232 214 Z" fill="{fin}"/>',
            f'<ellipse cx="104" cy="160" rx="10" ry="15" fill="{INK}"/>',
            f'<circle cx="107" cy="153" r="4" fill="#ffffff"/>',
            f'<ellipse cx="80" cy="194" rx="16" ry="8" fill="{BLUSH}" opacity="0.75"/>',
            f'<path d="M46 204 q26 20 54 6" fill="none" stroke="{INK}" stroke-width="4" stroke-linecap="round"/>',
            star(290, 132, 30, 12, mark),
            f'<path d="M214 46 C204 22 188 10 170 6 M228 44 C232 22 244 10 262 4" fill="none" stroke="{fin}" stroke-width="7" stroke-linecap="round"/>',
            f'<circle cx="168" cy="6" r="7" fill="{belly}"/>',
            f'<circle cx="264" cy="4" r="7" fill="{belly}"/>',
        ]
    )


# name: (the drawing, the part of its space it takes up). tools/sample-figures.js
# gives each picture's width and height too; keep the two in step.
FIGURES = {
    "aurora": (aurora, (38, 32, 243, 468)),
    "vega": (vega, (44, 24, 192, 432)),
    "noir": (noir, (32, 36, 256, 592)),
    "chibi": (chibi, (53, 5, 195, 299)),
    "conductor": (conductor, (46, 18, 236, 458)),
    "whale": (whale, (30, -3, 462, 289)),
}


def main():
    OUT.mkdir(exist_ok=True)
    for name, (draw, box) in FIGURES.items():
        left, top, width, height = box
        text = (
            f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" '
            f'viewBox="{left} {top} {width} {height}">\n<g>{draw()}</g>\n</svg>\n'
        )
        (OUT / f"{name}.svg").write_text(text, encoding="utf-8")
        print(f"wrote samples/{name}.svg ({width} x {height})")


if __name__ == "__main__":
    main()
