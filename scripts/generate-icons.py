"""Generate VOKLI extension icons (16, 32, 48, 128 px) from one vector-like definition.

Run: python3 scripts/generate-icons.py
Icons are original artwork: a rounded blue square with a white geometric "V".
"""

from pathlib import Path

from PIL import Image, ImageDraw

OUT_DIR = Path(__file__).resolve().parent.parent / "public" / "icons"
SUPERSAMPLE = 8
BASE = 128
BACKGROUND = (37, 99, 235, 255)  # #2563EB
FOREGROUND = (255, 255, 255, 255)
V_POLYGON = [(30, 34), (50, 34), (64, 78), (78, 34), (98, 34), (72, 96), (56, 96)]


def render(size: int) -> Image.Image:
    canvas_size = size * SUPERSAMPLE
    scale = canvas_size / BASE
    image = Image.new("RGBA", (canvas_size, canvas_size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    radius = round(28 * scale)
    draw.rounded_rectangle((0, 0, canvas_size - 1, canvas_size - 1), radius=radius, fill=BACKGROUND)
    draw.polygon([(x * scale, y * scale) for x, y in V_POLYGON], fill=FOREGROUND)
    return image.resize((size, size), Image.Resampling.LANCZOS)


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for size in (16, 32, 48, 128):
        path = OUT_DIR / f"icon{size}.png"
        render(size).save(path, optimize=True)
        print(f"wrote {path.relative_to(OUT_DIR.parent.parent)}")


if __name__ == "__main__":
    main()
