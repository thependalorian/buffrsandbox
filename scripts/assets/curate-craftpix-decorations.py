#!/usr/bin/env python3
"""Curates a hand-picked subset of the real craftpix.net asset packs under
apps/web/assets-source/venue/ into apps/web/public/hackathon-venue-sprites/ as
decoration sprites, prefixed deco-*. Additive only — does not touch the
existing procedurally-generated set from generate-hackathon-sprites-inhouse.py
(kiosk, stage, portal, etc. have no craftpix equivalents).

Curation choices (see docs/hackathon-service-design.md for the reasoning):
- Rocks: no_shadow variants (avoids a grass-tinted baked shadow clashing with
  the sand floor palette) — for Brandberg and Trans-Kalahari Corridor.
- Bushes/cactus: arid scrub varieties only, matching the real Namibian
  savanna/desert setting these zones are already named for — for Etosha Pan
  and Trans-Kalahari Corridor. Snow/autumn variants deliberately skipped.
- Road: one representative tile crop from the ground-variant sheet, for
  Independence Avenue's plaza.
- Trees pack and the Main Characters/Home pack's .tmx maps: not used (see
  docs/hackathon-service-design.md for why).

Usage: python3 scripts/assets/curate-craftpix-decorations.py
"""

from pathlib import Path
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[2]
SOURCE_DIR = REPO_ROOT / "apps/web/assets-source/venue"
OUT_DIR = REPO_ROOT / "apps/web/public/hackathon-venue-sprites"

ROCKS = SOURCE_DIR / "craftpix-net-974061-free-rocks-and-stones-top-down-pixel-art/PNG/Objects_separately"
BUSHES = SOURCE_DIR / "craftpix-net-141354-free-top-down-bushes-pixel-art/PNG/Assets"
ROAD = SOURCE_DIR / "craftpix-net-574220-free-path-and-road-top-down-pixel-tileset/PNG_Tiled"

TARGET = 64  # matches the in-house generator's output size, so decorations
             # sit consistently alongside the procedurally-generated sprites


def save_normalized(src: Path, out_name: str) -> None:
    img = Image.open(src).convert("RGBA")
    if img.size != (TARGET, TARGET):
        img = img.resize((TARGET, TARGET), Image.NEAREST)
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    img.save(OUT_DIR / out_name)
    print(f"{out_name} written ({img.width}x{img.height}) <- {src.relative_to(SOURCE_DIR)}")


def save_crop(src: Path, box: tuple[int, int, int, int], out_name: str) -> None:
    img = Image.open(src).convert("RGBA").crop(box)
    if img.size != (TARGET, TARGET):
        img = img.resize((TARGET, TARGET), Image.NEAREST)
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    img.save(OUT_DIR / out_name)
    print(f"{out_name} written ({img.width}x{img.height}) <- {src.relative_to(SOURCE_DIR)} crop {box}")


def main() -> None:
    # Rocks — three distinct types, no baked shadow
    save_normalized(ROCKS / "Rock2_1_no_shadow.png", "deco-rock-1.png")
    save_normalized(ROCKS / "Rock5_1_no_shadow.png", "deco-rock-2.png")
    save_normalized(ROCKS / "Rock8_1_no_shadow.png", "deco-rock-3.png")

    # Bushes / cactus — arid scrub only
    save_normalized(BUSHES / "Cactus1_1.png", "deco-cactus-1.png")
    save_normalized(BUSHES / "Cactus2_1.png", "deco-cactus-2.png")
    save_normalized(BUSHES / "Bush_simple1_1.png", "deco-bush-simple.png")

    # Road — one clean single-tile crop from the top-left of the ground-variant
    # sheet (a plain hexagon-textured paving tile, no junction/corner piece)
    save_crop(ROAD / "Road1_ground.png", (0, 0, 78, 78), "deco-road-tile.png")


if __name__ == "__main__":
    main()
