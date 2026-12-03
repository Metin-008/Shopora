from pathlib import Path
from collections import deque

from PIL import Image, ImageOps


ROOT = Path(__file__).resolve().parents[1]
SOURCE_DIR = ROOT / "assets" / "category-sources"
OUTPUT_DIR = ROOT / "assets" / "category-clean"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

COLUMNS = [239, 408, 577]
ROWS = [282, 503, 721, 941, 1160]
INNER_X = 12
INNER_Y = 14
INNER_WIDTH = 106
# Keep only the visual area of each source card. The remaining lower strip in
# the screenshots contains the category title and divider, never the product.
INNER_HEIGHT = 96
TILE_WIDTH = 130
TILE_HEIGHT = 150


def remove_text_and_lines(tile: Image.Image) -> Image.Image:
    pixels = tile.load()
    visited = set()
    for start_y in range(TILE_HEIGHT):
        for start_x in range(TILE_WIDTH):
            if (start_x, start_y) in visited:
                continue
            red, green, blue = pixels[start_x, start_y]
            if min(red, green, blue) > 238:
                continue
            queue = deque([(start_x, start_y)])
            visited.add((start_x, start_y))
            component = []
            while queue:
                pixel_x, pixel_y = queue.popleft()
                component.append((pixel_x, pixel_y))
                for next_x in range(max(0, pixel_x - 1), min(TILE_WIDTH, pixel_x + 2)):
                    for next_y in range(max(0, pixel_y - 1), min(TILE_HEIGHT, pixel_y + 2)):
                        if (next_x, next_y) in visited:
                            continue
                        next_red, next_green, next_blue = pixels[next_x, next_y]
                        if min(next_red, next_green, next_blue) <= 238:
                            visited.add((next_x, next_y))
                            queue.append((next_x, next_y))
            xs = [point[0] for point in component]
            ys = [point[1] for point in component]
            component_width = max(xs) - min(xs) + 1
            component_height = max(ys) - min(ys) + 1
            looks_like_text = (
                len(component) < 120
                or (component_height <= 10 and component_width >= 22)
                or (component_height <= 26 and component_width <= 105 and len(component) < 1200)
            )
            looks_like_border = component_width >= 75 and component_height <= 14
            # Product titles sit below the photographed object in the source
            # cards. JPEG compression can join individual letters into larger
            # blobs, so clean those shallow lower-edge components separately.
            lower_caption_fragment = min(ys) >= 92 and component_height <= 24 and len(component) < 760
            edge_caption_fragment = max(ys) >= 132 and component_height <= 30 and len(component) < 1100
            if looks_like_text or looks_like_border or lower_caption_fragment or edge_caption_fragment:
                for pixel_x, pixel_y in component:
                    pixels[pixel_x, pixel_y] = (255, 255, 255)
    return tile


for source_path in sorted(SOURCE_DIR.glob("reference-*.jpeg")):
    source = Image.open(source_path).convert("RGB")
    sprite = Image.new("RGB", (TILE_WIDTH * 3, TILE_HEIGHT * 5), "white")
    for index in range(15):
        column = index % 3
        row = index // 3
        left = COLUMNS[column] + INNER_X
        top = ROWS[row] + INNER_Y
        crop = source.crop((left, top, left + INNER_WIDTH, top + INNER_HEIGHT))
        clean = ImageOps.contain(crop, (120, 140), method=Image.Resampling.LANCZOS)
        tile = Image.new("RGB", (TILE_WIDTH, TILE_HEIGHT), "white")
        tile.paste(clean, ((TILE_WIDTH - clean.width) // 2, (TILE_HEIGHT - clean.height) // 2))
        pixels = tile.load()
        for pixel_y in range(TILE_HEIGHT):
            for pixel_x in range(TILE_WIDTH):
                red, green, blue = pixels[pixel_x, pixel_y]
                if max(red, green, blue) - min(red, green, blue) < 7 and 220 < (red + green + blue) / 3 < 253:
                    pixels[pixel_x, pixel_y] = (255, 255, 255)
                elif (pixel_y < 18 or pixel_y >= TILE_HEIGHT - 18) and max(red, green, blue) - min(red, green, blue) < 12 and (red + green + blue) / 3 > 165:
                    pixels[pixel_x, pixel_y] = (255, 255, 255)
        tile = remove_text_and_lines(tile)
        sprite.paste(tile, (column * TILE_WIDTH, row * TILE_HEIGHT))
    sprite.save(OUTPUT_DIR / source_path.name, quality=94, optimize=True)
