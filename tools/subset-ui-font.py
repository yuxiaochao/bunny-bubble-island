"""Generate the game's self-hosted WOFF2 fonts from 975 Yuan SC 400W/700W.
Upstream: https://github.com/lxgw/975Yuan/tree/37b753f408b25d3ab3d25cbddb5dd9dacca0289a
Usage: python tools/subset-ui-font.py /path/to/source-directory
Source directory contains 400.ttf, 700.ttf and OFL.txt.
Requires fonttools[woff] (FontTools and Brotli).
"""
import pathlib, shutil, sys
from fontTools import subset
from fontTools.ttLib import TTFont
root = pathlib.Path(__file__).resolve().parent.parent
source = pathlib.Path(sys.argv[1])
out = root / "web/fonts"
out.mkdir(exist_ok=True)
chars = set("".join(p.read_text(encoding="utf-8") for p in sorted((root / "web").glob("*")) if p.suffix in (".mjs", ".html", ".css")))
chars.update(chr(i) for i in range(32,127))
chars.update("小超，。！？；：、（）【】《》…—·−＋×÷％")
for weight, style in [(400,"Regular"),(700,"Bold")]:
    f = TTFont(source / f"{weight}.ttf")
    opts = subset.Options()
    opts.name_IDs = ['*']
    opts.name_languages = ['*']
    opts.name_legacy = True
    sub = subset.Subsetter(options=opts)
    sub.populate(unicodes={ord(c) for c in chars})
    sub.subset(f)
    family = "Bubble Island Rounded"
    rename = {1:family,2:style,3:f"{family};{style};2026",4:f"{family} {style}",6:f"BubbleIslandRounded-{style}",16:family,17:style,18:f"{family} {style}",20:f"BubbleIslandRounded-{style}",21:family,22:style,25:"BubbleIslandRounded"}
    for name in f["name"].names:
        if name.nameID in rename:
            name.string = rename[name.nameID].encode(name.getEncoding(), errors="replace")
    f.flavor="woff2"
    target=out / f"bubble-rounded-{style.lower()}.woff2"
    f.save(target)
    cmap=f.getBestCmap()
    missing=sorted(c for c in chars if '\u4e00'<=c<='\u9fff' and ord(c) not in cmap)
    if missing:
        print(f"{style}: system fallback characters {''.join(missing)}")
    print(f"{target.name}: {target.stat().st_size:,} bytes, {len(cmap)} glyph mappings")
shutil.copyfile(source / "OFL.txt", out / "OFL-975Yuan.txt")
