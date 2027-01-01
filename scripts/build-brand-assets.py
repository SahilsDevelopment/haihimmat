#!/usr/bin/env python3
"""Outline Inter into HaiHimmat wordmarks, monogram icons, and the OG image."""

from __future__ import annotations

from pathlib import Path

from fontTools.misc.transform import Transform
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
FONT = "/usr/share/fonts/truetype/macos/Inter-Bold.ttf"


def glyph_paths(text: str, size: float, tracking: float = 0) -> tuple[str, float, float]:
    font = TTFont(FONT)
    glyph_set = font.getGlyphSet()
    cmap = font.getBestCmap()
    units = font["head"].unitsPerEm
    scale = size / units
    ascent = font["hhea"].ascent * scale
    descent = abs(font["hhea"].descent * scale)
    x = 0.0
    parts: list[str] = []
    for char in text:
        glyph_name = cmap[ord(char)]
        pen = SVGPathPen(glyph_set)
        transform = Transform(scale, 0, 0, -scale, x, ascent)
        glyph_set[glyph_name].draw(TransformPen(pen, transform))
        commands = pen.getCommands()
        if commands:
            parts.append(commands)
        x += glyph_set[glyph_name].width * scale + tracking
    width = max(x - tracking, 0)
    return " ".join(parts), width, ascent + descent


def wordmark_svg(fill_start: str, fill_end: str, glow: str) -> str:
    path, width, height = glyph_paths("HaiHimmat", 72, tracking=-1.2)
    pad_x, pad_y = 18, 16
    view_w = width + pad_x * 2
    view_h = height + pad_y * 2
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {view_w:.2f} {view_h:.2f}" role="img" aria-label="HaiHimmat">
  <defs>
    <linearGradient id="ink" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="{fill_start}"/>
      <stop offset="1" stop-color="{fill_end}"/>
    </linearGradient>
    <filter id="glow" x="-20%" y="-40%" width="140%" height="180%">
      <feGaussianBlur stdDeviation="2.4" result="blur"/>
      <feMerge>
        <feMergeNode in="blur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
  </defs>
  <g transform="translate({pad_x:.2f} {pad_y:.2f})" filter="url(#glow)">
    <path d="{path}" fill="url(#ink)"/>
  </g>
  <path d="{path}" transform="translate({pad_x:.2f} {pad_y:.2f})" fill="{glow}" opacity="0.18"/>
</svg>
"""


def monogram_svg() -> str:
    path, width, height = glyph_paths("H", 42, tracking=0)
    x = (64 - width) / 2
    y = (64 - height) / 2 + 1
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="HaiHimmat">
  <defs>
    <linearGradient id="tile" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#4d63d8"/>
      <stop offset="1" stop-color="#1c276e"/>
    </linearGradient>
    <filter id="glow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="1.6" result="blur"/>
      <feMerge>
        <feMergeNode in="blur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
  </defs>
  <rect width="64" height="64" rx="18" fill="url(#tile)"/>
  <g transform="translate({x:.2f} {y:.2f})" filter="url(#glow)">
    <path d="{path}" fill="#f5f7ff"/>
  </g>
</svg>
"""


def monogram_png(size: int, path: Path) -> None:
    image = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    radius = max(4, round(size * 0.28))
    draw.rounded_rectangle((0, 0, size - 1, size - 1), radius=radius, fill=(36, 53, 127, 255))
    overlay = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    overlay_draw = ImageDraw.Draw(overlay)
    overlay_draw.rounded_rectangle((0, 0, size - 1, size // 2), radius=radius, fill=(77, 99, 216, 90))
    image = Image.alpha_composite(image, overlay)
    font = ImageFont.truetype(FONT, size=round(size * 0.58))
    text = "H"
    bbox = font.getbbox(text)
    text_w = bbox[2] - bbox[0]
    text_h = bbox[3] - bbox[1]
    x = (size - text_w) / 2 - bbox[0]
    y = (size - text_h) / 2 - bbox[1] - size * 0.02
    glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    glow_draw = ImageDraw.Draw(glow)
    glow_draw.text((x, y), text, font=font, fill=(245, 247, 255, 180))
    glow = glow.filter(ImageFilter.GaussianBlur(radius=max(1, size * 0.03)))
    image = Image.alpha_composite(image, glow)
    ImageDraw.Draw(image).text((x, y), text, font=font, fill=(245, 247, 255, 255))
    image.save(path)


def og_image(path: Path) -> None:
    width, height = 1200, 630
    image = Image.new("RGB", (width, height), (9, 13, 28))
    glow = Image.new("RGB", (width, height), (9, 13, 28))
    glow_draw = ImageDraw.Draw(glow)
    glow_draw.ellipse((260, -180, 940, 420), fill=(77, 99, 216))
    glow = glow.filter(ImageFilter.GaussianBlur(radius=70))
    image = Image.blend(image, glow, 0.55)
    draw = ImageDraw.Draw(image)
    title = ImageFont.truetype(FONT, 92)
    tag = ImageFont.truetype("/usr/share/fonts/truetype/macos/Inter-Medium.ttf", 36)
    sub = ImageFont.truetype("/usr/share/fonts/truetype/macos/Inter-Regular.ttf", 28)
    draw.text((80, 230), "HaiHimmat", font=title, fill=(243, 245, 255))
    draw.text((80, 350), "Hai himmat?", font=tag, fill=(208, 215, 255))
    draw.text((80, 410), "Public listing board. Rank follows the listing total.", font=sub, fill=(201, 208, 238))
    image.save(path, quality=95)


def main() -> None:
    PUBLIC.mkdir(exist_ok=True)
    (PUBLIC / "logo-wordmark-light.svg").write_text(wordmark_svg("#1c276e", "#3d52d4", "#4d63d8"), encoding="utf-8")
    (PUBLIC / "logo-wordmark-dark.svg").write_text(wordmark_svg("#f5f7ff", "#9aabff", "#7d90ff"), encoding="utf-8")
    (PUBLIC / "favicon.svg").write_text(monogram_svg(), encoding="utf-8")
    monogram_png(32, PUBLIC / "favicon-32.png")
    monogram_png(180, PUBLIC / "apple-touch-icon.png")
    monogram_png(192, PUBLIC / "icon-192.png")
    monogram_png(512, PUBLIC / "icon-512.png")
    og_image(PUBLIC / "og-image.png")
    print("brand assets written")


if __name__ == "__main__":
    main()
