"""Builds the site's typefaces: src/fonts/*.woff2, src/styles/fonts.css and public/licenses/*.txt.

The fonts are served from the site itself. Each family is cut three ways so a visitor downloads
as little as possible and nothing is lost:

  core       ASCII and the punctuation the site uses. This is what almost every page view needs.
  latin      The rest of the Latin set (accented letters and so on). Fetched only if used.
  latin-ext  Extended Latin. Fetched only if used, for example in a name typed into a form.

Variable fonts keep every axis the site uses and drop the weight range it never asks for.
Nothing about how text looks changes: the weights and optical sizes available are the ones the
site was already using.

The output is committed, so a normal build needs none of this. To rebuild:

  npm ci
  python3 -m venv .fontenv && .fontenv/bin/pip install fonttools brotli
  .fontenv/bin/python tools/fonts.py
"""

import json
import os
import shutil

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "src", "fonts")
CSS = os.path.join(ROOT, "src", "styles", "fonts.css")
LIC = os.path.join(ROOT, "public", "licenses")

# ASCII, no-break space, and the typographic marks the pages and drawn screens use or may use.
CORE = sorted(
    set(range(0x20, 0x7F))
    | {0xA0, 0xA7, 0xA9, 0xAB, 0xAE, 0xB0, 0xB1, 0xB7, 0xBB, 0xD7}
    | {0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2026, 0x2032, 0x2033, 0x2122, 0x2212}
)

# family, package, source file stem, css style, css weight, axis limits (variable fonts only)
FACES = [
    ("Hanken Grotesk", "@fontsource-variable/hanken-grotesk", "hanken-grotesk-{s}-wght-normal", "normal", "300 600", {"wght": (300, 600)}),
    ("Newsreader", "@fontsource-variable/newsreader", "newsreader-{s}-opsz-normal", "normal", "300 400", {"wght": (300, 400)}),
    ("Newsreader", "@fontsource-variable/newsreader", "newsreader-{s}-opsz-italic", "italic", "300 400", {"wght": (300, 400)}),
    ("Geist Mono", "@fontsource-variable/geist-mono", "geist-mono-{s}-wght-normal", "normal", "400 500", {"wght": (400, 500)}),
    ("Barlow Condensed", "@fontsource/barlow-condensed", "barlow-condensed-{s}-900-italic", "italic", "900", None),
    ("Space Mono", "@fontsource/space-mono", "space-mono-{s}-400-normal", "normal", "400", None),
    ("Space Mono", "@fontsource/space-mono", "space-mono-{s}-700-normal", "normal", "700", None),
]


def ranges(codes):
    """A compact CSS unicode-range for a set of code points."""
    codes = sorted(codes)
    out, start, prev = [], None, None
    for c in codes:
        if start is None:
            start = prev = c
        elif c == prev + 1:
            prev = c
        else:
            out.append((start, prev))
            start = prev = c
    if start is not None:
        out.append((start, prev))
    return ", ".join(f"U+{a:04X}" if a == b else f"U+{a:04X}-{b:04X}" for a, b in out)


def parse_range(text):
    codes = set()
    for part in text.split(","):
        part = part.strip().upper().replace("U+", "")
        if not part:
            continue
        if "-" in part:
            a, b = part.split("-")
            codes.update(range(int(a, 16), int(b, 16) + 1))
        else:
            codes.add(int(part, 16))
    return codes


def cut(src, dst, limits, unicodes):
    font = TTFont(src)
    if limits:
        font = instancer.instantiateVariableFont(font, limits)
    have = set(font.getBestCmap().keys())
    if unicodes is None:
        # The whole file is wanted: only the axis limit applies.
        font.flavor = "woff2"
        font.save(dst)
        return have, os.path.getsize(dst)
    keep = sorted(have & set(unicodes))
    if "gvar" in font:
        # Some sources leave glyphs that never vary (the no-break space) out of the variation
        # table, which the subsetter does not expect. An empty entry means the same thing.
        variations = font["gvar"].variations
        for glyph in font.getGlyphOrder():
            if glyph not in variations:
                variations[glyph] = []
    options = subset.Options()
    options.layout_features = ["*"]
    options.flavor = "woff2"
    options.notdef_outline = True
    options.name_IDs = [1, 2, 3, 4, 6]
    sub = subset.Subsetter(options)
    sub.populate(unicodes=keep)
    sub.subset(font)
    font.flavor = "woff2"
    font.save(dst)
    return set(keep), os.path.getsize(dst)


def main():
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(LIC, exist_ok=True)
    css = [
        "/* Made by tools/fonts.py. Do not edit by hand.",
        "   Each family comes as core (what nearly every view needs), latin and latin-ext (fetched only if used). */",
    ]
    total = 0
    for family, package, stem, style, weight, limits in FACES:
        pkg = os.path.join(ROOT, "node_modules", package)
        files = os.path.join(pkg, "files")
        uni = json.load(open(os.path.join(pkg, "unicode.json")))
        latin_all = parse_range(uni["latin"])
        slug = stem.format(s="x").replace("-x-", "-").replace("-wght", "").replace("-opsz", "")
        variable = "variable" in package
        fmt = "woff2-variations" if variable else "woff2"

        def face(name, codes):
            css.append(
                f"@font-face {{ font-family: \"{family}\"; font-style: {style}; font-weight: {weight}; font-display: swap; "
                f"src: url(\"../fonts/{name}\") format(\"{fmt}\"); unicode-range: {ranges(codes)}; }}"
            )

        # latin-ext: only the axis limit is applied
        name = f"{slug}-latin-ext.woff2"
        kept, size = cut(os.path.join(files, stem.format(s="latin-ext") + ".woff2"), os.path.join(OUT, name), limits, None)
        face(name, parse_range(uni["latin-ext"]))
        print(f"{size / 1024:6.1f} KB  {name}")

        # latin without the core characters
        name = f"{slug}-latin.woff2"
        src = os.path.join(files, stem.format(s="latin") + ".woff2")
        # Control characters never reach a font, so they are left out of the range.
        rest = {c for c in latin_all - set(CORE) if c > 0x1F and not 0x7F <= c <= 0x9F}
        kept, size = cut(src, os.path.join(OUT, name), limits, rest)
        face(name, rest)
        print(f"{size / 1024:6.1f} KB  {name}")

        # core
        name = f"{slug}-core.woff2"
        kept, size = cut(src, os.path.join(OUT, name), limits, CORE)
        face(name, set(CORE))
        total += size
        print(f"{size / 1024:6.1f} KB  {name}  ({len(kept)} characters)")

        lic = os.path.join(pkg, "LICENSE")
        if os.path.exists(lic):
            shutil.copyfile(lic, os.path.join(LIC, family.lower().replace(" ", "-") + ".txt"))

    with open(CSS, "w") as f:
        f.write("\n".join(css) + "\n")
    print(f"core files together: {total / 1024:.1f} KB")


if __name__ == "__main__":
    main()
