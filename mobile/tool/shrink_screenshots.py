"""Copies the rendered screenshots (build/screenshots, from screenshots/screenshots_test.dart) to docs/screenshots as small JPEGs."""
import glob
import os
import sys

from PIL import Image

root = sys.argv[1] if len(sys.argv) > 1 else '.'
out = os.path.join(root, 'docs', 'screenshots')
os.makedirs(out, exist_ok=True)
for p in sorted(glob.glob(os.path.join(root, 'build', 'screenshots', '*.png'))):
    im = Image.open(p).convert('RGB')
    im = im.resize((540, round(im.height * 540 / im.width)), Image.LANCZOS)
    im.save(os.path.join(out, os.path.basename(p)[:-4] + '.jpg'), quality=84, optimize=True, progressive=True)
print('done')
