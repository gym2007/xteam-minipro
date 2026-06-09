#!/usr/bin/env python3
import re
from pathlib import Path

pages = Path(__file__).parent.parent / 'src' / 'pages'
for vue in pages.rglob('*.vue'):
    text = vue.read_text()
    if 'page-wrap' in text or '<page-background />' not in text:
        continue
    text = re.sub(
        r'(<template>\s*\n)\s*<page-background />\s*\n\s*<view class="([^"]+)">',
        r'\1  <view class="page-wrap">\n    <page-background />\n    <view class="\2">',
        text,
        count=1,
    )
    text = re.sub(r'\n(</template>)', r'\n  </view>\1', text, count=1)
    vue.write_text(text)
    print('wrapped', vue)
