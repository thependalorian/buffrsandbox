#!/usr/bin/env python3
"""Generates the real sprite assets under apps/web/public/hackathon-venue-sprites/
procedurally, in-house, with no external API dependency (supersedes
generate-hackathon-sprites.mjs's SpriteCook API calls, which cost real credits per
image and depend on a third-party service). Every asset here is drawn from
primitive shapes at a small base resolution then upscaled with nearest-neighbor
resampling for a genuine blocky pixel-art look — original artwork, not traced or
copied from any reference image.

Palette matches the real design tokens already in apps/web/app/globals.css
(--hq-void/--hq-void-raised/--hq-border/--hq-ink/--hq-ink-muted/--hq-amber/
--hq-amber-dim/--hq-ember/--hq-signal-green) plus the Namibia sand/rock pair used
for the floor/wall tiles, so venue art and UI chrome read as one system instead of
two unrelated palettes (the earlier SpriteCook prompts used a "blue energy swirl"
portal and "dark modern office" floor/wall with no relation to either).

Usage: python3 scripts/assets/generate-hackathon-sprites-inhouse.py [asset-name...]
  No args regenerates every asset below.
"""

import os
import random
from pathlib import Path
from PIL import Image, ImageDraw

REPO_ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = REPO_ROOT / "apps/web/public/hackathon-venue-sprites"
BASE = 16  # draw at 16x16, upscale for a real pixel-art block size
SCALE = 4  # -> 64x64 output, matching the sprite dimensions the app already expects

# --- palette (kept in sync by hand with apps/web/app/globals.css :root) ---
# Softened 2026-09-01 — the original pure-black + vivid amber/red/emerald read as
# too dark/harsh; these match the corrected, desaturated token values.
VOID = (18, 17, 16)
VOID_RAISED = (28, 26, 23)
BORDER = (255, 255, 255, 26)  # --hq-border at ~0.10 alpha
INK = (232, 228, 218)
INK_MUTED = (146, 137, 125)
AMBER = (201, 154, 82)
AMBER_DIM = (201, 154, 82, 38)
EMBER = (192, 86, 79)
SIGNAL_GREEN = (90, 156, 124)
SAND = (217, 196, 156)
SAND_DARK = (205, 185, 142)
ROCK = (61, 51, 42)
ROCK_LIGHT = (92, 77, 61)


def canvas(transparent=True):
    mode = "RGBA"
    fill = (0, 0, 0, 0) if transparent else (*ROCK, 255)
    return Image.new(mode, (BASE, BASE), fill)


def save(img, name):
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    big = img.resize((BASE * SCALE, BASE * SCALE), Image.NEAREST)
    big.save(OUT_DIR / f"{name}.png")
    print(f"{name}.png written ({big.width}x{big.height})")


def rect(d, x0, y0, x1, y1, color):
    d.rectangle([x0, y0, x1, y1], fill=color)


def gen_avatar():
    img = canvas()
    d = ImageDraw.Draw(img)
    # simple front-facing overworld-style character: head, body, feet
    rect(d, 5, 2, 10, 6, (224, 172, 128, 255))  # head (skin tone)
    d.point([(6, 3), (9, 3)], fill=(30, 30, 30, 255))  # eyes
    rect(d, 4, 7, 11, 12, (30, 111, 255, 255))  # body — sandbox blue, ties to brand
    rect(d, 4, 13, 6, 15, (40, 40, 40, 255))  # left foot
    rect(d, 9, 13, 11, 15, (40, 40, 40, 255))  # right foot
    save(img, "avatar")


# --- Avatar Customizer variants (2026-09-01) -------------------------------
# Real scope check: AvatarCustomizer.tsx was previously built label-only
# because only the one flat-shaded avatar.png above existed — no variant to
# actually pick between. These are ORIGINAL recolors of that same silhouette
# (never traced or derived from any reference image, per pixel-art skill
# guidance), each tinted to one of this app's own --hq-* accent tokens so a
# participant's chosen look ties back to the same palette as the rest of the
# product instead of an arbitrary color wheel. Two real techniques from the
# pixel-art skill applied here that the flat gen_avatar() above skips:
# selective outlining (lit edges get a lighter outline, shadowed edges a
# darker one, light source top-left) instead of a uniform "pillow-shaded"
# outline, and a 2-step hue-shifted ramp per region instead of one flat fill.
SKIN_TONES = [
    (224, 172, 128),  # default (matches gen_avatar above)
    (156, 110, 74),
]
SHIRT_VARIANTS = [
    ("amber", (201, 154, 82)),
    ("violet", (111, 82, 201)),
    ("green", (90, 156, 124)),
    ("ember", (192, 86, 79)),
]


def _shade(color, delta):
    """Lighten (positive delta) or darken (negative) an RGB tuple, hue-shift-
    aware only in the loose sense of clamping per-channel rather than a true
    HSL rotation — enough range at 16x16 for the ramp to read as directional
    light rather than a flat multiply."""
    return tuple(max(0, min(255, c + delta)) for c in color)


def gen_avatar_variant(shirt_color, skin_color, suffix):
    img = canvas()
    d = ImageDraw.Draw(img)

    skin_light = _shade(skin_color, 24)
    skin_dark = _shade(skin_color, -28)
    shirt_light = _shade(shirt_color, 30)
    shirt_dark = _shade(shirt_color, -35)
    outline_lit = (232, 228, 218, 200)  # --hq-ink, softened — lit-edge outline
    outline_shadow = (18, 17, 16, 255)  # --hq-void — shadow-edge outline

    # Head: base fill, then a highlight wedge (upper-left, toward the light)
    # and a shadow wedge (lower-right) — a real 2-step ramp, not one flat tone.
    rect(d, 5, 2, 10, 6, skin_color + (255,))
    rect(d, 5, 2, 7, 4, skin_light + (255,))
    rect(d, 8, 5, 10, 6, skin_dark + (255,))
    d.point([(6, 3), (9, 3)], fill=(30, 30, 30, 255))  # eyes

    # Body: same highlight/shadow ramp on the shirt.
    rect(d, 4, 7, 11, 12, shirt_color + (255,))
    rect(d, 4, 7, 7, 9, shirt_light + (255,))
    rect(d, 8, 10, 11, 12, shirt_dark + (255,))

    rect(d, 4, 13, 6, 15, (40, 40, 40, 255))  # left foot
    rect(d, 9, 13, 11, 15, (40, 40, 40, 255))  # right foot

    # Selective outline: trace the silhouette, lit side (top+left) lighter,
    # shadow side (bottom+right) darker — replaces a uniform black cage.
    d.line([(4, 6), (5, 6), (5, 2)], fill=outline_lit, width=1)  # head top-left
    d.line([(10, 2), (10, 6), (11, 7)], fill=outline_shadow, width=1)  # head/body right
    d.line([(4, 7), (4, 12)], fill=outline_lit, width=1)  # body left
    d.line([(11, 7), (11, 12), (9, 13)], fill=outline_shadow, width=1)  # body right/foot

    save(img, f"avatar-{suffix}")


def gen_avatar_variants():
    # 4 shirt colors x 2 skin tones = 8 real, distinct, pickable avatars —
    # matches AvatarCustomizer.tsx's real picker (see that file).
    for shirt_name, shirt_color in SHIRT_VARIANTS:
        for skin_idx, skin_color in enumerate(SKIN_TONES):
            suffix = f"{shirt_name}-{skin_idx + 1}"
            gen_avatar_variant(shirt_color, skin_color, suffix)


def gen_floor_tile():
    img = Image.new("RGBA", (BASE, BASE), (*SAND, 255))
    d = ImageDraw.Draw(img)
    random.seed(7)
    for _ in range(14):
        x, y = random.randint(0, BASE - 1), random.randint(0, BASE - 1)
        d.point([(x, y)], fill=(*SAND_DARK, 255))
    save(img, "floor-tile")


def gen_wall():
    img = Image.new("RGBA", (BASE, BASE), (*ROCK, 255))
    d = ImageDraw.Draw(img)
    for y in (0, 5, 10, 15):
        d.line([(0, y), (BASE, y)], fill=(*ROCK_LIGHT, 255))
    for x in (0, 4, 8, 12, 16):
        d.line([(x, 0), (x, BASE)], fill=(*ROCK_LIGHT, 120))
    save(img, "wall")


def gen_kiosk():
    img = canvas()
    d = ImageDraw.Draw(img)
    rect(d, 3, 6, 12, 14, (92, 61, 33, 255))  # wooden post/board
    rect(d, 2, 3, 13, 7, (255, 255, 255, 255))  # bulletin board
    for i, x in enumerate((4, 7, 10)):
        d.rectangle([x, 4, x + 2, 6], fill=[AMBER, SIGNAL_GREEN, EMBER][i] + (255,))
    save(img, "kiosk")


def gen_stage():
    img = canvas()
    d = ImageDraw.Draw(img)
    rect(d, 1, 10, 14, 14, (92, 61, 33, 255))  # platform
    d.polygon([(6, 3), (9, 3), (11, 9), (4, 9)], fill=(*AMBER_DIM[:3], 90))  # spotlight cone
    rect(d, 6, 8, 9, 10, VOID_RAISED + (255,))  # podium
    d.ellipse([6, 2, 9, 5], fill=(*AMBER, 255))  # spotlight source
    save(img, "stage")


def gen_whiteboard():
    img = canvas()
    d = ImageDraw.Draw(img)
    rect(d, 2, 2, 13, 11, (250, 250, 250, 255))
    rect(d, 2, 2, 13, 11, None)
    d.rectangle([2, 2, 13, 11], outline=(*INK_MUTED, 255))
    d.line([(4, 5), (8, 4), (11, 7)], fill=(*AMBER, 255), width=1)
    for x, c in ((4, EMBER), (7, SIGNAL_GREEN), (10, AMBER)):
        d.rectangle([x, 8, x + 1, 9], fill=c + (255,))
    rect(d, 5, 12, 10, 14, (60, 60, 60, 255))  # wheeled stand
    save(img, "whiteboard")


def gen_gallery_wall():
    img = canvas()
    d = ImageDraw.Draw(img)
    for x, c in ((2, EMBER), (7, SIGNAL_GREEN)):
        d.rectangle([x, 2, x + 4, 6], outline=(*INK, 255))
        d.rectangle([x + 1, 3, x + 3, 5], fill=c + (255,))
    # trophy
    d.rectangle([11, 3, 14, 6], fill=(*AMBER, 255))
    d.rectangle([12, 7, 13, 9], fill=(*AMBER, 255))
    d.rectangle([11, 9, 14, 10], fill=(*AMBER, 255))
    save(img, "gallery-wall")


def gen_mentor_desk():
    img = canvas()
    d = ImageDraw.Draw(img)
    rect(d, 2, 8, 13, 13, (92, 61, 33, 255))  # desk
    rect(d, 4, 9, 9, 11, VOID_RAISED + (255,))  # laptop
    d.ellipse([10, 3, 13, 6], fill=(*AMBER, 255))  # bell
    save(img, "mentor-desk")


def gen_sponsor_booth():
    img = canvas()
    d = ImageDraw.Draw(img)
    rect(d, 2, 8, 13, 13, (92, 61, 33, 255))  # table
    d.polygon([(1, 3), (14, 3), (12, 8), (3, 8)], fill=VOID_RAISED + (255,))  # banner
    d.rectangle([1, 3, 14, 5], fill=(*AMBER, 255))  # banner stripe
    save(img, "sponsor-booth")


def gen_leaderboard():
    img = canvas()
    d = ImageDraw.Draw(img)
    rect(d, 2, 2, 13, 11, VOID_RAISED + (255,))
    d.rectangle([2, 2, 13, 11], outline=(*INK, 255))
    for i, (x, h, c) in enumerate(((4, 5, SIGNAL_GREEN), (7, 7, AMBER), (10, 3, INK_MUTED))):
        d.rectangle([x, 9 - h, x + 2, 9], fill=c + (255,))
    rect(d, 5, 12, 10, 14, (60, 60, 60, 255))
    save(img, "leaderboard")


def gen_portal():
    img = canvas()
    d = ImageDraw.Draw(img)
    # amber concentric rings — matches the venue's real accent color instead of
    # an unrelated blue (the earlier SpriteCook prompt asked for "blue energy
    # swirl," disconnected from the rest of the void/amber palette).
    d.ellipse([1, 1, 14, 14], outline=(*AMBER, 255), width=1)
    d.ellipse([3, 3, 12, 12], outline=(*AMBER, 200))
    d.ellipse([5, 5, 10, 10], fill=(*AMBER_DIM[:3], 160))
    d.ellipse([6, 6, 9, 9], fill=(*INK, 255))
    save(img, "portal")


def gen_reglens_booth():
    img = canvas()
    d = ImageDraw.Draw(img)
    rect(d, 2, 8, 13, 13, (92, 61, 33, 255))
    # shield — compliance/restricted, ember-toned to match the "restricted
    # surface" semantic already established for judging/venue-portal denials.
    d.polygon([(8, 2), (12, 4), (11, 8), (8, 10), (5, 8), (4, 4)], fill=(*EMBER, 255))
    d.line([(6, 6), (7.5, 7.5), (10, 5)], fill=(*INK, 255), width=1)
    save(img, "reglens-booth")


ASSETS = {
    "avatar": gen_avatar,
    "avatar-variants": gen_avatar_variants,
    "floor-tile": gen_floor_tile,
    "wall": gen_wall,
    "kiosk": gen_kiosk,
    "stage": gen_stage,
    "whiteboard": gen_whiteboard,
    "gallery-wall": gen_gallery_wall,
    "mentor-desk": gen_mentor_desk,
    "sponsor-booth": gen_sponsor_booth,
    "leaderboard": gen_leaderboard,
    "portal": gen_portal,
    "reglens-booth": gen_reglens_booth,
}


def main():
    import sys

    requested = sys.argv[1:]
    names = requested if requested else list(ASSETS.keys())
    for name in names:
        fn = ASSETS.get(name)
        if not fn:
            print(f"unknown asset: {name} (known: {', '.join(ASSETS)})")
            continue
        fn()


if __name__ == "__main__":
    main()
