"""Compose the OG share card + fallback still from clean WebGL renders."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "deliverables" / "share-raw"
PUBLIC = ROOT / "site" / "public" / "assets" / "img"
PUBLIC.mkdir(parents=True, exist_ok=True)

SERIF = r"C:\Windows\Fonts\NotoSerifSC-VF.ttf"
SANS = r"C:\Windows\Fonts\NotoSansSC-VF.ttf"
MONO = r"C:\Windows\Fonts\consola.ttf"

PAPER = (241, 231, 213)
AMBER = (242, 177, 95)
ORANGE = (216, 97, 42)
DIM = (200, 184, 160)


def font(path: str, size: int, weight: str | None = None) -> ImageFont.FreeTypeFont:
    f = ImageFont.truetype(path, size)
    if weight:
        try:
            f.set_variation_by_name(weight)
        except Exception:
            pass
    return f


# 1) Fallback still (used when WebGL is unavailable)
fallback = Image.open(RAW / "fallback-raw.png").convert("RGB")
fallback.save(PUBLIC / "fallback-room.jpg", quality=84, optimize=True, progressive=True)

# 2) OG cover: 1200 x 630, live-hero composition (left typography, right diorama)
base = Image.open(RAW / "og-raw.png").convert("RGB")
assert base.size == (1200, 630), base.size
img = base.copy()

# darken the left side + bottom corners for legibility (like the live scrim)
scrim = Image.new("RGBA", img.size, (0, 0, 0, 0))
sd = ImageDraw.Draw(scrim)
for x in range(0, 760):
    t = x / 760
    a = int(230 * (1 - t) ** 1.7)
    sd.line([(x, 0), (x, 630)], fill=(11, 9, 8, a))
# bottom vignette
for y in range(430, 630):
    t = (y - 430) / 200
    a = int(150 * t * t)
    sd.line([(0, y), (1200, y)], fill=(11, 9, 8, a))
img = Image.alpha_composite(img.convert("RGBA"), scrim).convert("RGB")
d = ImageDraw.Draw(img)

# official workshop logo (still in use across every platform) in a cream ring
sx, sy, ss = 50, 40, 72
logo = Image.open(ROOT / "site" / "public" / "assets" / "img" / "logo.webp").convert("RGBA").resize((ss, ss), Image.LANCZOS)
mask = Image.new("L", (ss, ss), 0)
ImageDraw.Draw(mask).ellipse((0, 0, ss - 1, ss - 1), fill=255)
img.paste(logo, (sx, sy), mask)

d.text((140, 48), "DIY机器人工房", font=font(SERIF, 32, "Bold"), fill=PAPER)
d.text((142, 89), "ROBOT WORKSHOP  ·  EST. DIY", font=font(MONO, 12), fill=DIM)

# kicker
d.line([(58, 300), (100, 300)], fill=AMBER, width=2)
d.text((112, 291), "ROBOTICS  ·  MAKER  ·  WORKSHOP", font=font(MONO, 12), fill=AMBER)
d.text((112, 310), "工房 001 / 灯还亮着", font=font(SANS, 12), fill=DIM)

# title
d.text((54, 344), "把想法，", font=font(SERIF, 58, "Bold"), fill=PAPER)
d.text((54, 416), "做成", font=font(SERIF, 58, "Bold"), fill=PAPER)
d.text((54 + 122, 416), "会动的机器。", font=font(SERIF, 58, "Bold"), fill=AMBER)
# hand underline under the highlighted part
d.line([(180, 494), (438, 488)], fill=ORANGE, width=4)
d.line([(196, 502), (446, 497)], fill=ORANGE, width=2)

d.text((58, 540), "一间做机器人、焊电路、写代码的小工房。", font=font(SANS, 17), fill=DIM)
d.text((58, 570), "点一下灯下的东西，走进去看看。", font=font(SANS, 17), fill=DIM)

# soft paper grain
import random

rnd = random.Random(7)
px = img.load()
for _ in range(16000):
    x = rnd.randrange(1200)
    y = rnd.randrange(630)
    r, g, b = px[x, y]
    n = rnd.randint(-9, 9)
    px[x, y] = (max(0, min(255, r + n)), max(0, min(255, g + n)), max(0, min(255, b + n)))

img.save(PUBLIC / "og-cover.jpg", quality=90, optimize=True, progressive=True)
print("wrote", PUBLIC / "fallback-room.jpg", (PUBLIC / "fallback-room.jpg").stat().st_size)
print("wrote", PUBLIC / "og-cover.jpg", (PUBLIC / "og-cover.jpg").stat().st_size)
