"""Sizes the rendered icon artwork (build/icons, from screenshots/icons_test.dart) for Android and iOS."""
import json
import os
import sys

from PIL import Image

root = sys.argv[1] if len(sys.argv) > 1 else '.'
src = os.path.join(root, 'build', 'icons')
square = Image.open(os.path.join(src, 'icon-square.png')).convert('RGB')  # iOS icons must not be transparent
rounded = Image.open(os.path.join(src, 'icon-round.png')).convert('RGBA')
fore = Image.open(os.path.join(src, 'icon-foreground.png')).convert('RGBA')

res = os.path.join(root, 'android', 'app', 'src', 'main', 'res')
for d, px in {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}.items():
    rounded.resize((px, px), Image.LANCZOS).save(os.path.join(res, f'mipmap-{d}', 'ic_launcher.png'))
    fg = os.path.join(res, f'drawable-{d}')
    os.makedirs(fg, exist_ok=True)
    fore.resize((px * 108 // 48,) * 2, Image.LANCZOS).save(os.path.join(fg, 'ic_launcher_foreground.png'))
os.makedirs(os.path.join(res, 'mipmap-anydpi-v26'), exist_ok=True)
with open(os.path.join(res, 'mipmap-anydpi-v26', 'ic_launcher.xml'), 'w') as f:
    f.write('<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
            '    <background android:drawable="@color/ic_launcher_background"/>\n'
            '    <foreground android:drawable="@drawable/ic_launcher_foreground"/>\n'
            '    <monochrome android:drawable="@drawable/ic_launcher_foreground"/>\n</adaptive-icon>\n')
with open(os.path.join(res, 'values', 'ic_launcher_background.xml'), 'w') as f:
    f.write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#A8124D</color>\n</resources>\n')

ios = os.path.join(root, 'ios', 'Runner', 'Assets.xcassets', 'AppIcon.appiconset')
for img in json.load(open(os.path.join(ios, 'Contents.json')))['images']:
    px = round(float(img['size'].split('x')[0]) * int(img['scale'][0]))
    square.resize((px, px), Image.LANCZOS).save(os.path.join(ios, img['filename']))
square.resize((512, 512), Image.LANCZOS).save(os.path.join(root, 'docs', 'icon-512.png'))
print('icons written')
