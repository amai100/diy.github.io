"""Compose the three launch-mode flight frames into one comparison sheet."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "deliverables" / "final"
FONT_CN = r"C:\Windows\Fonts\msyhbd.ttc"
FONT_EN = r"C:\Windows\Fonts\consola.ttf"


def font(path, size):
    try:
        return ImageFont.truetype(path, size)
    except Exception:
        return ImageFont.load_default()


modes = [
    ("topspin", "上旋", "TOPSPIN · LEVEL, THEN UP", "先直飞约 0.18s，再逐渐上弯；与下旋对称"),
    ("flat", "直球", "FLAT · LEVEL FLIGHT", "保持水平飞出前缘；不压不飘"),
    ("backspin", "下旋", "BACKSPIN · LEVEL, THEN DOWN", "先直飞约 0.18s，再逐渐下弯；与上旋对称"),
]
crops = []
for key, zh, en, note in modes:
    im = Image.open(OUT / f"mode-{key}.png").convert("RGB")
    # clean launcher view (no drawer): crop around the launcher + flight path
    crop = im.crop((170, 110, 1270, 830))
    crops.append(crop)

cw, ch = crops[0].size
pad, top, header, footer = 22, 112, 98, 118
W = pad + len(crops) * cw + (len(crops) - 1) * pad + pad
H = top + ch + footer
sheet = Image.new("RGB", (W, H), (18, 15, 12))
d = ImageDraw.Draw(sheet)
d.text((pad + 6, 24), "同一台发球机 · 三种球路", font=font(FONT_CN, 38), fill=(246, 236, 219))
d.text((pad + 8, 76), "从同一个圆形炮口水平出发 · 先直飞约 0.18s，再按自旋对称上弯 / 下弯", font=font(FONT_CN, 20), fill=(196, 174, 142))
for i, ((key, zh, en, note), crop) in enumerate(zip(modes, crops)):
    x = pad + i * (cw + pad)
    sheet.paste(crop, (x, top))
    d.rectangle([x, top, x + cw - 1, top + ch - 1], outline=(86, 66, 44), width=2)
    # label strip under the image
    d.text((x + 8, top + ch + 16), zh, font=font(FONT_CN, 34), fill=(242, 177, 95))
    d.text((x + 100, top + ch + 24), en, font=font(FONT_EN, 20), fill=(246, 236, 219))
    d.text((x + 100, top + ch + 54), note, font=font(FONT_CN, 18), fill=(184, 166, 140))

sheet.save(OUT / "21-modes-compare.jpg", quality=92)
print("wrote", OUT / "21-modes-compare.jpg", sheet.size)
