#!/usr/bin/env python3
"""VOIDSLING XII — PHOENIX: render the four screenshots with Pillow.

The look is LAVA / MOLTEN: deep blacks, molten orange cracks, ember glow.
Every planet is a molten sphere — a radial heat gradient, basalt patches,
jagged glowing cracks, a thick ember rim, bloom — never a flat disc, never
a thin wireframe, never a pie-chart segment, never a minimalist grid. Bold
through glow, texture and saturation.

Deterministic by construction: one seed (58,140, the save-state score) drives
every random choice, and the same seed always writes the same bytes — render
the cover twice and the sha256 matches. Each shot is 1280x720 JPEG, <=256 KiB.
"""

import argparse
import hashlib
import math
import random
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 1280, 720
SEED = 58140

SERIF = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"
SANS = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
SANS_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

# The one save state, the same on all four shots.
SAVE = {
    "wave": 8, "waves": 12, "wave_name": "EMBERFALL", "score": "58,140",
    "best": "61,270", "runs": 67, "lives": 9, "shards": 83, "hull": 62,
    "phoenix": "PHOENIX SPENT \u2014 41/50", "multiplier": 17,
    "boss_hp": "4/5", "timer": "0:41",
}
LEDGER = [
    ("SLINGSHOT CHAIN", "15,200"),
    ("STAR SHARDS", "11,300"),
    ("PHOENIX SURGE", "8,400"),
    ("WAVE CLEARS", "6,200"),
    ("BOSS DAMAGE", "5,900"),
    ("FLARE DODGES", "3,900"),
    ("ORBIT HARVESTS", "7,240"),
]
PLANETS = [
    {"name": "VESPER", "x": 430, "y": 300, "r": 86, "ring": 132,
     "tint": (255, 42, 26), "core": (255, 140, 26)},
    {"name": "ORPHEUS", "x": 880, "y": 430, "r": 110, "ring": 168,
     "tint": (255, 106, 0), "core": (255, 179, 0)},
    {"name": "HALCYON", "x": 930, "y": 150, "r": 64, "ring": 102,
     "tint": (255, 201, 60), "core": (255, 226, 122)},
]

GOLD = (255, 179, 0)
FLAME = (255, 213, 74)
EMBER = (255, 106, 0)
TEXT = (255, 243, 224)
MUTED = (201, 143, 95)
DANGER = (255, 74, 26)
PANEL = (20, 10, 6, 225)


def font(path, size):
    return ImageFont.truetype(path, size)


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def field_base(rng):
    """Deep black ground, ember nebula clouds, starfield."""
    # Vertical gradient: ember-brown top cooling to black.
    grad = Image.new("RGB", (1, H))
    px = grad.load()
    for y in range(H):
        t = y / (H - 1)
        px[0, y] = lerp((22, 8, 3), (10, 5, 3), t)
    img = grad.resize((W, H))
    # Nebula: big soft ember clouds on their own layer, blurred hard.
    neb = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    nd = ImageDraw.Draw(neb)
    clouds = [
        (220, 150, 260, (255, 90, 0, 42)),
        (1050, 520, 300, (200, 30, 0, 38)),
        (640, 640, 240, (255, 179, 0, 34)),
        (1150, 120, 200, (58, 10, 46, 40)),
        (120, 560, 220, (255, 60, 0, 30)),
    ]
    for x, y, r, c in clouds:
        nd.ellipse([x - r, y - r * 0.7, x + r, y + r * 0.7], fill=c)
    neb = neb.filter(ImageFilter.GaussianBlur(80))
    img = Image.alpha_composite(img.convert("RGBA"), neb)
    d = ImageDraw.Draw(img)
    # Starfield: small hot points, some with a cross sparkle.
    for _ in range(240):
        x = rng.uniform(0, W)
        y = rng.uniform(0, H)
        s = rng.random()
        c = (255, 213, 74) if s > 0.9 else (255, 179, 0) if s > 0.7 else (255, 243, 224)
        r = 2 if s > 0.92 else 1
        d.ellipse([x - r, y - r, x + r, y + r], fill=c + (int(90 + rng.random() * 150),))
    return img


def jagged_crack(draw, rng, cx, cy, radius, angle, length, color, width):
    """One molten seam: a bright random walk across the planet face."""
    x, y = cx, cy
    a = angle
    left = length
    pts = [(x, y)]
    while left > 0:
        step = min(left, radius * 0.28)
        a += (rng.random() - 0.5) * 0.9
        x += math.cos(a) * step
        y += math.sin(a) * step
        pts.append((x, y))
        left -= step
    draw.line(pts, fill=color, width=width, joint="curve")


def draw_planet(img, rng, p):
    """A molten sphere: heat gradient, basalt patches, cracks, ember rim."""
    # Bloom behind the disc.
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([p["x"] - p["r"] - 16, p["y"] - p["r"] - 16,
                p["x"] + p["r"] + 16, p["y"] + p["r"] + 16],
               fill=p["tint"] + (70,))
    img.alpha_composite(glow.filter(ImageFilter.GaussianBlur(22)))
    d = ImageDraw.Draw(img)
    # Body: concentric circles, hot core cooling to a dark basalt edge.
    steps = 44
    for i in range(steps, 0, -1):
        t = i / steps
        r = p["r"] * t
        if t > 0.55:
            c = lerp(p["core"], p["tint"], (t - 0.55) / 0.45)
        else:
            c = lerp(p["tint"], (22, 11, 6), (0.55 - t) / 0.55)
        d.ellipse([p["x"] - r, p["y"] - r, p["x"] + r, p["y"] + r], fill=c)
    # Basalt patches: darker cooled skin over the heat.
    patch = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    pd = ImageDraw.Draw(patch)
    for _ in range(4):
        bx = p["x"] + (rng.random() - 0.5) * p["r"]
        by = p["y"] + (rng.random() - 0.5) * p["r"]
        pr = p["r"] * 0.42
        pd.ellipse([bx - pr, by - pr * 0.6, bx + pr, by + pr * 0.6],
                   fill=(22, 11, 6, 130))
    patch = patch.filter(ImageFilter.GaussianBlur(6))
    # Clip the patches to the disc: paste through a circular mask.
    mask = Image.new("L", (W, H), 0)
    md = ImageDraw.Draw(mask)
    md.ellipse([p["x"] - p["r"], p["y"] - p["r"], p["x"] + p["r"], p["y"] + p["r"]], fill=255)
    img.paste(Image.alpha_composite(img, patch), (0, 0), mask)
    # Cracks: bright molten seams, glowing.
    crack_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    cd = ImageDraw.Draw(crack_layer)
    for i in range(6):
        jagged_crack(
            cd, rng,
            p["x"] + (rng.random() - 0.5) * p["r"] * 0.5,
            p["y"] + (rng.random() - 0.5) * p["r"] * 0.5,
            p["r"], rng.random() * math.pi * 2, p["r"] * 0.9,
            (255, 213, 74) if i % 2 else (255, 106, 0), 3)
    img.alpha_composite(crack_layer.filter(ImageFilter.GaussianBlur(1)))
    d = ImageDraw.Draw(img)
    # Rim: a thick ember edge, the line the eye follows.
    rim = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rim)
    rd.ellipse([p["x"] - p["r"] + 2, p["y"] - p["r"] + 2,
                p["x"] + p["r"] - 2, p["y"] + p["r"] - 2],
               outline=p["core"] + (255,), width=6)
    img.alpha_composite(rim.filter(ImageFilter.GaussianBlur(2)))
    d = ImageDraw.Draw(img)
    d.ellipse([p["x"] - p["r"] + 2, p["y"] - p["r"] + 2,
               p["x"] + p["r"] - 2, p["y"] + p["r"] - 2],
              outline=p["core"], width=4)
    # Gravity ring: a dashed ember circle, the slingshot line.
    for a0 in range(0, 360, 28):
        d.arc([p["x"] - p["ring"], p["y"] - p["ring"],
               p["x"] + p["ring"], p["y"] + p["ring"]],
              start=a0, end=a0 + 16, fill=p["tint"], width=3)
    # The planet's name, set above its own ring.
    f = font(SANS_BOLD, 20)
    d.text((p["x"], p["y"] - p["ring"] - 12), p["name"], font=f,
           fill=TEXT, anchor="mb")


def draw_comet(img, x, y, vx, vy, multiplier):
    """A white-hot core with a flame trail; the multiplier rides its tail."""
    d = ImageDraw.Draw(img)
    speed = math.hypot(vx, vy) or 1.0
    tx, ty = -vx / speed, -vy / speed
    for i in range(18):
        t = i / 18
        px = x + tx * i * 9 + math.sin(i * 1.3) * 4
        py = y + ty * i * 9 + math.cos(i * 1.1) * 4
        r = 14 * (1 - t) + 2.5
        c = (255, 243, 214) if i < 4 else (255, 213, 74) if i < 10 else (255, 106, 0)
        d.ellipse([px - r, py - r, px + r, py + r], fill=c)
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([x - 30, y - 30, x + 30, y + 30], fill=(255, 179, 0, 120))
    img.alpha_composite(glow.filter(ImageFilter.GaussianBlur(12)))
    d = ImageDraw.Draw(img)
    d.ellipse([x - 14, y - 14, x + 14, y + 14], fill=(255, 248, 230))
    d.ellipse([x - 8, y - 8, x + 8, y + 8], fill=(255, 106, 0))
    f = font(SANS_BOLD, 26)
    d.text((x + 26, y + 34), f"\u00d7{multiplier}", font=f, fill=GOLD, anchor="la")


def draw_shard(d, x, y, size, angle):
    """A gold shard diamond, catching the light."""
    pts = []
    for dx, dy in [(0, -size), (size * 0.7, 0), (0, size), (-size * 0.7, 0)]:
        ca, sa = math.cos(angle), math.sin(angle)
        pts.append((x + dx * ca - dy * sa, y + dx * sa + dy * ca))
    d.polygon(pts, fill=(255, 201, 60), outline=(255, 243, 214))


def draw_rock(img, x, y, verts, rot, scale=1.0):
    """A dark rock, split by one ember crack."""
    d = ImageDraw.Draw(img)
    pts = []
    for a, r in verts:
        aa = a + rot
        pts.append((x + math.cos(aa) * r * scale, y + math.sin(aa) * r * scale))
    d.polygon(pts, fill=(42, 26, 18), outline=(74, 36, 21))
    d.line([(x - 12 * scale, y - 4 * scale), (x - 2 * scale, y + 2 * scale),
            (x + 8 * scale, y - 6 * scale)], fill=(255, 106, 0), width=2)


def draw_boss(img):
    """THE VOID KING: a black disc with a molten corona, the hole that eats light."""
    x, y, r = 640, 105, 50
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([x - r - 14, y - r - 14, x + r + 14, y + r + 14],
               outline=(255, 106, 0, 160), width=10)
    img.alpha_composite(glow.filter(ImageFilter.GaussianBlur(10)))
    d = ImageDraw.Draw(img)
    d.ellipse([x - r, y - r, x + r, y + r], fill=(0, 0, 0))
    d.ellipse([x - r - 5, y - r - 5, x + r + 5, y + r + 5],
              outline=(255, 106, 0), width=9)
    d.ellipse([x - r - 12, y - r - 12, x + r + 12, y + r + 12],
              outline=GOLD, width=3)
    f = font(SANS_BOLD, 17)
    d.text((x, y + r + 32), "HP 4/5", font=f, fill=TEXT, anchor="ma")


def draw_flare(img, x, y, angle, length):
    """A long fast flame tongue, never a dot."""
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    ca, sa = math.cos(angle), math.sin(angle)
    px, py = -sa, ca  # perpendicular
    tip = (x + ca * length, y + sa * length)
    pts = [(x + px * 24, y + py * 24), tip, (x - px * 24, y - py * 24)]
    d.polygon(pts, fill=(255, 61, 0, 220))
    mid = (x + ca * length * 0.55, y + sa * length * 0.55)
    pts2 = [(x + px * 13, y + py * 13), mid, (x - px * 13, y - py * 13)]
    d.polygon(pts2, fill=(255, 140, 26, 235))
    core = (x + ca * length * 0.3, y + sa * length * 0.3)
    pts3 = [(x + px * 6, y + py * 6), core, (x - px * 6, y - py * 6)]
    d.polygon(pts3, fill=(255, 243, 214, 240))
    img.alpha_composite(layer.filter(ImageFilter.GaussianBlur(2)))


def plaque(d, x, y, w, h):
    """A molten plaque: dark fill, gold edge — the HUD's one skin."""
    d.rounded_rectangle([x, y, x + w, y + h], radius=10, fill=PANEL,
                        outline=GOLD, width=3)


def text_glow(img, xy, s, fnt, fill, anchor="mm", blur=8):
    """Text with a soft ember glow behind it."""
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.text(xy, s, font=fnt, fill=fill + (255,), anchor=anchor)
    img.alpha_composite(layer.filter(ImageFilter.GaussianBlur(blur)))
    d = ImageDraw.Draw(img)
    # Dark outline so the letters hold over any background.
    ox, oy = xy
    for dx, dy in [(-2, 0), (2, 0), (0, -2), (0, 2), (-2, -2), (2, 2)]:
        d.text((ox + dx, oy + dy), s, font=fnt, fill=(10, 5, 3), anchor=anchor)
    d.text(xy, s, font=fnt, fill=fill, anchor=anchor)


def draw_hud(img):
    """The HUD in its own anatomy: score plaque top-left, the boss as a
    vertical strip top-right, wave bottom-left, resources bottom-right, and
    the headline event big across the bottom-centre."""
    d = ImageDraw.Draw(img)
    # Score plaque, top-left: label, big number, best/runs — no overlaps.
    plaque(d, 24, 20, 300, 132)
    d.text((44, 34), "SCORE", font=font(SANS_BOLD, 17), fill=MUTED, anchor="la")
    d.text((44, 56), SAVE["score"], font=font(SERIF, 44), fill=GOLD, anchor="la")
    d.text((44, 110), f"BEST {SAVE['best']} \u00b7 RUNS {SAVE['runs']}",
           font=font(SANS_BOLD, 16), fill=TEXT, anchor="la")
    # Boss strip, top-right and vertical: title, pips, next, HP, controls.
    plaque(d, 1010, 20, 246, 176)
    d.text((1133, 52), "THE VOID KING", font=font(SANS_BOLD, 18), fill=TEXT, anchor="ma")
    for i in range(5):
        cx = 1062 + i * 30
        fill = EMBER if i < 4 else (58, 28, 16)
        d.ellipse([cx - 9, 73, cx + 9, 91], fill=fill, outline=GOLD, width=2)
    d.text((1133, 116), "NEXT: PULL", font=font(SANS_BOLD, 17), fill=FLAME, anchor="ma")
    d.text((1133, 146), "HP 4/5", font=font(SANS_BOLD, 16), fill=TEXT, anchor="ma")
    d.text((1133, 170), "[B] BURST 10 \u00b7 [O] LOCK 5",
           font=font(SANS_BOLD, 15), fill=MUTED, anchor="ma")
    # Wave plaque, bottom-left: wave, timer, flare warning — no overlaps.
    plaque(d, 24, 596, 330, 104)
    d.text((44, 620), f"WAVE {SAVE['wave']} OF {SAVE['waves']} \u00b7 {SAVE['wave_name']}",
           font=font(SANS_BOLD, 18), fill=TEXT, anchor="la")
    d.text((44, 646), "0:41 \u2014 WAVE ENDS", font=font(SANS_BOLD, 27), fill=FLAME, anchor="la")
    d.text((44, 680), "FLARES \u00b7 2 INCOMING \u00b7 8s",
           font=font(SANS_BOLD, 15), fill=DANGER, anchor="la")
    # Resource cluster, bottom-right: hull label, then the bar, then lives,
    # then the feather — each on its own row.
    plaque(d, 920, 576, 336, 124)
    d.text((940, 598), f"HULL {SAVE['hull']}%", font=font(SANS_BOLD, 18), fill=TEXT, anchor="la")
    d.rectangle([940, 620, 1090, 634], fill=(58, 28, 16))
    grad = Image.new("RGB", (1, 14))
    gp = grad.load()
    for yy in range(14):
        gp[0, yy] = lerp((255, 106, 0), (255, 213, 74), yy / 13)
    grad = grad.resize((93, 14))
    img.paste(grad, (940, 620))
    d = ImageDraw.Draw(img)
    d.text((1110, 628), f"SHARDS {SAVE['shards']}", font=font(SANS_BOLD, 18),
           fill=(255, 201, 60), anchor="la")
    d.text((940, 654), f"LIVES \u00d7{SAVE['lives']}", font=font(SANS_BOLD, 18),
           fill=TEXT, anchor="la")
    d.text((940, 680), SAVE["phoenix"], font=font(SANS_BOLD, 16), fill=MUTED, anchor="la")
    # The headline event, big across the bottom-centre: the game's voice.
    text_glow(img, (640, 668), f"SLINGSHOT! \u00d7{SAVE['multiplier']}",
              font(SERIF, 54), GOLD, anchor="mm", blur=10)
    d = ImageDraw.Draw(img)
    d.text((640, 694), "[B] BURST 10 \u00b7 [O] ORBIT LOCK 5 \u00b7 [R] RESTART",
           font=font(SANS, 16), fill=MUTED, anchor="ma")


def scatter(rng):
    """The cover's shards and rocks, dealt from the seed."""
    shards = []
    for _ in range(22):
        shards.append((rng.uniform(60, W - 60), rng.uniform(90, H - 90),
                       rng.uniform(7, 11), rng.uniform(0, math.pi * 2)))
    rocks = []
    for _ in range(9):
        sides = rng.randint(5, 7)
        verts = [(i / sides * math.pi * 2, rng.uniform(16, 26)) for i in range(sides)]
        rocks.append((rng.uniform(80, W - 80), rng.uniform(130, H - 80),
                      verts, rng.uniform(0, math.pi * 2)))
    return shards, rocks


def cover(rng):
    img = field_base(rng)
    for p in PLANETS:
        draw_planet(img, rng, p)
    draw_boss(img)
    shards, rocks = scatter(rng)
    d = ImageDraw.Draw(img)
    for x, y, size, angle in shards:
        draw_shard(d, x, y, size, angle)
    for x, y, verts, rot in rocks:
        draw_rock(img, x, y, verts, rot)
    draw_flare(img, -40, 250, 0.12, 260)
    draw_flare(img, -40, 540, -0.08, 220)
    draw_comet(img, 560, 208, 260, 190, SAVE["multiplier"])
    d = ImageDraw.Draw(img)
    f = font(SANS_BOLD, 22)
    d.text((470, 400), "+24 SHARDS", font=f, fill=GOLD, anchor="mm")
    draw_hud(img)
    return img


def fit_font(path, size, text, max_width):
    """The largest size at or under `size` whose text fits `max_width`."""
    s = size
    while s > 10 and font(path, s).getlength(text) > max_width:
        s -= 1
    return font(path, s)


def pick(rng):
    img = cover(rng)
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, W, H], fill=(5, 2, 1, 160))
    text_glow(img, (640, 120), "WAVE 8 CLEARED \u2014 PICK 1 OF 3",
              font(SERIF, 52), GOLD, anchor="mm", blur=10)
    cards = [
        ("WIDER SLINGSHOT", "+25% ring radius \u00b7 slingshot +4",
         "SET BONUS: CHAIN \u00d72"),
        ("+1 PHOENIX FEATHER", "carry a second life into the dark",
         "SET BONUS: REBIRTH +100 HULL"),
        ("MOLTEN HULL", "+25 max hull \u00b7 repair 30 now",
         "SET BONUS: GRAZE-FREE"),
    ]
    for i, (name, effect, bonus) in enumerate(cards):
        x = 190 + i * 310
        plaque(d, x, 190, 270, 240)
        d.rectangle([x, 190, x + 270, 198], fill=EMBER)
        d.text((x + 135, 250), name, font=fit_font(SANS_BOLD, 22, name, 240),
               fill=TEXT, anchor="ma")
        # Wrap the effect over two lines at most.
        words = effect.split(" ")
        lines, line = [], ""
        for w in words:
            test = f"{line} {w}".strip()
            if font(SANS, 17).getlength(test) > 230 and line:
                lines.append(line)
                line = w
            else:
                line = test
        lines.append(line)
        for j, ln in enumerate(lines):
            d.text((x + 135, 300 + j * 24), ln, font=font(SANS, 17),
                   fill=MUTED, anchor="ma")
        d.text((x + 135, 392), bonus, font=fit_font(SANS_BOLD, 15, bonus, 240),
               fill=FLAME, anchor="ma")
    d = ImageDraw.Draw(img)
    d.text((640, 510), "TAKE IT", font=font(SERIF, 30), fill=GOLD, anchor="mm")
    d.text((640, 580),
           f"WAVE 8 \u00b7 SCORE 58,140 \u00b7 BEST 61,270 \u00b7 SHARDS 83 \u00b7 HULL 62%",
           font=font(SANS_BOLD, 18), fill=TEXT, anchor="mm")
    return img


def gameover(rng):
    img = cover(rng)
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, W, H], fill=(5, 2, 1, 200))
    text_glow(img, (640, 130), "GAME OVER", font(SERIF, 72), DANGER,
              anchor="mm", blur=12)
    d = ImageDraw.Draw(img)
    d.text((640, 172), "\u2014 PLANET HIT \u2014", font=font(SANS_BOLD, 24),
           fill=TEXT, anchor="mm")
    d.text((640, 226), "FINAL SCORE", font=font(SANS_BOLD, 20), fill=MUTED, anchor="mm")
    d.text((640, 300), "58,140", font=font(SERIF, 84), fill=GOLD, anchor="mm")
    for i, (label, points) in enumerate(LEDGER):
        y = 366 + i * 30
        d.text((400, y), label, font=font(SANS_BOLD, 19), fill=TEXT, anchor="lm")
        d.text((880, y), points, font=font(SANS_BOLD, 19), fill=GOLD, anchor="rm")
    d.text((640, 596), "REBORN ONCE (WAVE 5) \u00b7 SCORE HALVED ON REBIRTH",
           font=font(SANS_BOLD, 18), fill=FLAME, anchor="mm")
    d.text((640, 626), "BOSS ALIVE: THE VOID KING \u00b7 HP 4/5 \u00b7 MAX CHAIN \u00d717",
           font=font(SANS_BOLD, 18), fill=TEXT, anchor="mm")
    d.text((640, 668), "PRESS R \u2014 INSTANT RESTART", font=font(SANS_BOLD, 20),
           fill=GOLD, anchor="mm")
    return img


def phoenix(rng):
    img = field_base(rng)
    for p in PLANETS:
        draw_planet(img, rng, p)
    draw_boss(img)
    cx, cy = 640, 360
    # The fireball: white core, gold middle, red edge, blooming over the field.
    ball = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    bd = ImageDraw.Draw(ball)
    for r in range(210, 0, -2):
        t = 1 - r / 210
        if t < 0.25:
            c = lerp((255, 248, 230), (255, 213, 74), t / 0.25)
            a = 255
        elif t < 0.55:
            c = lerp((255, 213, 74), (255, 106, 0), (t - 0.25) / 0.3)
            a = 255
        else:
            c = lerp((255, 106, 0), (212, 42, 0), (t - 0.55) / 0.45)
            a = int(255 * (1 - (t - 0.55) / 0.45) * 0.9)
        bd.ellipse([cx - r, cy - r, cx + r, cy + r], fill=c + (a,))
    img.alpha_composite(ball.filter(ImageFilter.GaussianBlur(4)))
    # Shattered rocks flying out of the surge, embers still on them.
    for i in range(8):
        a = i / 8 * math.pi * 2 + 0.3
        dist = 225 + (i % 3) * 30
        verts = [(0, 18), (1.2, 22), (2.4, 17), (3.6, 21), (4.8, 18)]
        draw_rock(img, cx + math.cos(a) * dist, cy + math.sin(a) * dist,
                  verts, a)
    draw_comet(img, cx, cy, 0, -120, 1)
    text_glow(img, (640, 110), "PHOENIX REBORN!", font(SERIF, 68), GOLD,
              anchor="mm", blur=12)
    d = ImageDraw.Draw(img)
    d.text((640, 580), "SCORE HALVED \u2014 HULL RESTORED",
           font=font(SANS_BOLD, 24), fill=TEXT, anchor="mm")
    d.text((640, 616), "SURGE +8,400 \u00b7 6 ROCKS CLEARED",
           font=font(SANS_BOLD, 22), fill=FLAME, anchor="mm")
    d.text((640, 652), "PHOENIX 0/1 \u00b7 NEXT FEATHER 41/50",
           font=font(SANS_BOLD, 20), fill=MUTED, anchor="mm")
    d.text((640, 688),
           "DIE ONCE \u00b7 SCORE HALVED \u2014 THAT WAS THE PRICE, AND IT WAS WORTH IT",
           font=font(SANS, 17), fill=TEXT, anchor="mm")
    return img


SHOTS = [
    ("01-cover.jpg", cover),
    ("02-pick.jpg", pick),
    ("03-gameover.jpg", gameover),
    ("04-phoenix.jpg", phoenix),
]


def render_all(out_dir, quality=85):
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    results = []
    for name, fn in SHOTS:
        rng = random.Random(SEED)
        img = fn(rng).convert("RGB")
        path = out / name
        img.save(path, "JPEG", quality=quality, optimize=True)
        data = path.read_bytes()
        results.append((name, len(data), hashlib.sha256(data).hexdigest()))
    return results


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="screenshots")
    ap.add_argument("--quality", type=int, default=85)
    ap.add_argument("--twice", action="store_true",
                    help="render the cover twice and compare bytes")
    args = ap.parse_args()
    results = render_all(args.out, args.quality)
    for name, size, sha in results:
        print(f"{name}: {size} bytes, sha256 {sha}")
        if size > 262144:
            print(f"OVER 256 KiB: {name}", file=sys.stderr)
            sys.exit(1)
    if args.twice:
        again = render_all("/tmp/v12-cover-twice", args.quality)
        first = results[0][2]
        second = again[0][2]
        print(f"cover determinism: {'IDENTICAL' if first == second else 'DIFFERS'}")
        if first != second:
            sys.exit(1)


if __name__ == "__main__":
    main()
