from pathlib import Path

from PIL import Image, ImageDraw, ImageOps


ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "assets" / "special-categories"
OUTPUT.mkdir(parents=True, exist_ok=True)

SOURCES = {
    "personal": Path("/home/metin/Downloads/WhatsApp Image 2026-12-02 at 16.40.40.jpeg"),
    "brands": Path("/home/metin/Downloads/WhatsApp Image 2026-12-02 at 16.40.41 (2).jpeg"),
    "flash": Path("/home/metin/Downloads/WhatsApp Image 2026-12-02 at 16.40.40 (1).jpeg"),
    "discount": Path("/home/metin/Downloads/WhatsApp Image 2026-12-02 at 16.40.40 (2).jpeg"),
    "popular": Path("/home/metin/Downloads/WhatsApp Image 2026-12-02 at 16.40.40 (3).jpeg"),
    "coupon": Path("/home/metin/Downloads/WhatsApp Image 2026-12-02 at 16.40.41.jpeg"),
    "shipping": Path("/home/metin/Downloads/WhatsApp Image 2026-12-02 at 16.40.41 (1).jpeg"),
    "drops": Path("/home/metin/Downloads/WhatsApp Image 2026-12-02 at 16.40.41 (2).jpeg"),
}

COLUMNS = [239, 408, 577]
ROWS = [280, 501, 739, 978]
CELL_WIDTH = 130
CELL_HEIGHT = 150

for name, source_path in SOURCES.items():
    source = Image.open(source_path).convert("RGB")
    sprite = Image.new("RGB", (CELL_WIDTH * 3, CELL_HEIGHT * 4), "white")
    for index in range(12):
        column = index % 3
        row = index // 3
        crop = source.crop((COLUMNS[column] + 11, ROWS[row] + 10, COLUMNS[column] + 119, ROWS[row] + 137))
        product = ImageOps.contain(crop, (118, 140), method=Image.Resampling.LANCZOS)
        tile = Image.new("RGB", (CELL_WIDTH, CELL_HEIGHT), "white")
        tile.paste(product, ((CELL_WIDTH - product.width) // 2, (CELL_HEIGHT - product.height) // 2))
        sprite.paste(tile, (column * CELL_WIDTH, row * CELL_HEIGHT))
    sprite.save(OUTPUT / f"{name}.jpeg", quality=95, optimize=True)
