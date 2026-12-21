from pathlib import Path
from io import BytesIO
from PIL import Image, ImageDraw
import cairosvg

src = Path("public/assets/westview-logo.svg")
dest = Path("public/assets/westview-og.png")
dest.parent.mkdir(parents=True, exist_ok=True)
logo = Image.open(BytesIO(cairosvg.svg2png(url=str(src), output_width=1000))).convert("RGBA")
bbox = logo.getchannel("A").getbbox()
if not bbox:
    raise RuntimeError("Logo has no visible artwork")
logo=logo.crop(bbox)
logo.thumbnail((970, 420), Image.Resampling.LANCZOS)

image = Image.new("RGB", (1200, 630), "#F8FAFC")
draw=ImageDraw.Draw(image)
draw.rectangle((0,0,1200,12), fill="#06477f")
mask=logo.getchannel("A")
left=(1200-logo.width)//2
top=(630-logo.height)//2
image.paste(logo,(left,top),mask)
image.save(dest, format="PNG", optimize=True)
assert dest.stat().st_size > 3000
print("Westview OG image generated:", dest, dest.stat().st_size)
