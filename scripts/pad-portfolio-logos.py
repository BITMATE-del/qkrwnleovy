from pathlib import Path
from PIL import Image

src = Path("public/assets/portfolio-white")
dest = Path("public/assets/portfolio-safe")
dest.mkdir(parents=True, exist_ok=True)
names = ["kbank","green-optics","dabeeo","livsmed","makinarocks","brils","bigwave-robotics","rznomics","jntg"]
for name in names:
    im = Image.open(src / (name+".png")).convert("RGBA")
    bounds=im.getchannel("A").getbbox()
    if bounds is None: raise RuntimeError(name+" empty")
    im=im.crop(bounds)
    cw,ch=700,320
    inner_w, inner_h=int(cw*.78),int(ch*.58)
    im.thumbnail((inner_w,inner_h),Image.Resampling.LANCZOS)
    canvas=Image.new("RGBA",(cw,ch),(255,255,255,0))
    canvas.alpha_composite(im,((cw-im.width)//2,(ch-im.height)//2))
    out=dest/(name+".png")
    canvas.save(out,optimize=True)
    assert canvas.getchannel("A").getbbox() is not None
    print(name,im.size,"->",out)
