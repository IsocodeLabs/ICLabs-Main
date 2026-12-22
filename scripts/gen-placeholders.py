#!/usr/bin/env python3
"""
PLACEHOLDER OG image: a typographic card, not the final art.
The quiz photos are listed in scripts/quiz-photos/.
"""
from PIL import Image, ImageChops, ImageDraw, ImageFilter

PAPER = (244, 239, 230)
MIDNIGHT = (18, 22, 28)
COPPER_LIT = (206, 148, 99)


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def _screen(a, b):
    return ImageChops.screen(a, b)


# ---- OG image (1200×630) — placeholder ----
og = Image.new('RGB', (1200, 630))
d = ImageDraw.Draw(og)
for y in range(630):
    d.line([(0, y), (1200, y)], fill=lerp(MIDNIGHT, (24, 29, 37), y / 630))
og = _screen(og, _og_glow := Image.new('RGB', (1200, 630), (0, 0, 0)))
gl = Image.new('RGB', (1200, 630), (0, 0, 0))
dg = ImageDraw.Draw(gl)
dg.ellipse([760, 60, 1240, 540], fill=(88, 53, 30))
gl = gl.filter(ImageFilter.GaussianBlur(150))
og = _screen(og, gl)
from PIL import ImageFont
try:
    font_big = ImageFont.truetype('/System/Library/Fonts/Supplemental/Georgia.ttf', 72)
    font_small = ImageFont.truetype('/System/Library/Fonts/Supplemental/Georgia.ttf', 30)
except OSError:
    font_big = font_small = None
d = ImageDraw.Draw(og)
d.text((90, 240), 'ISOCODELABS', fill=PAPER, font=font_big)
d.text((92, 340), 'Software, crafted with perfection.', fill=COPPER_LIT, font=font_small)
og.save('public/og.png')
print('og.png')
