from pathlib import Path
from PIL import Image

SOURCE = Path("public/assets/portfolio")
OUTPUT = Path("public/assets/portfolio-white")
OUTPUT.mkdir(parents=True, exist_ok=True)

names = [
    "kbank", "green-optics", "dabeeo", "livsmed",
    "makinarocks", "brils", "bigwave-robotics", "rznomics", "jntg"
]
for name in names:
    file = SOURCE / f"{name}.webp"
    image = Image.open(file).convert("RGB")
    width, height = image.size
    pixels = image.load()
    corners = [
        pixels[0, 0], pixels[width - 1, 0],
        pixels[0, height - 1], pixels[width - 1, height - 1],
    ]
    background_brightness = sum(sum(rgb) / 3 for rgb in corners) / len(corners)
    rgba = Image.new("RGBA", image.size)
    target = rgba.load()
    for y in range(height):
        for x in range(width):
            red, green, blue = pixels[x, y]
            luminosity = 0.2126 * red + 0.7152 * green + 0.0722 * blue
            saturation = max(red, green, blue) - min(red, green, blue)
            ink = max(background_brightness - luminosity, saturation * 0.7)
            alpha = round(max(0, min(255, (ink - 9) * 255 / 65)))
            target[x, y] = (255, 255, 255, alpha)
    bbox = rgba.getchannel("A").getbbox()
    if not bbox:
        raise RuntimeError(f"No logo detected in {file}")
    result = rgba.crop(bbox)
    alpha = result.getchannel("A")
    if alpha.getextrema()[0] == 255:
        raise RuntimeError(f"Background not removed for {file}")
    result.save(OUTPUT / f"{name}.png", optimize=True)
    print(f"{name}: {width}x{height} -> {result.width}x{result.height} transparent PNG")

assert len(list(OUTPUT.glob("*.png"))) == 9
