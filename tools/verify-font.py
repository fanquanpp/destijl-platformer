from pathlib import Path
import json
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parents[1] / 'assets' / 'fonts'
manifest = json.loads((root / 'glyph-coverage.json').read_text('utf8'))
with TTFont(root / 'NotoSansSC-Subset.woff2') as font:
    actual = set(font.getBestCmap())
if actual != set(map(ord, manifest['characters'])) or len(actual) != manifest['count']:
    raise SystemExit('Font cmap and glyph-coverage.json differ. Rebuild the subset.')
print(f'Font cmap matches all {len(actual)} manifest entries.')
