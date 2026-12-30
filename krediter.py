"""Skriver docs/om.html med källor och licenser. Kör: python3 krediter.py <mapp med Mutopia-källor>"""
import glob, html, os, re, sys
mid = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
MAESTRO = {'campanella', 'ungersk', 'humla', 'notknap', 'asturias', 'rach'}
rows = []
for l in open(here + '/bank/musik.txt', encoding='utf8'):
    if '|' not in l or l[0] == '#': continue
    k, comp, name = [x.strip() for x in l.split('|')[:3]]
    if not os.path.exists(f'{here}/docs/audio/{k}.mp3'): continue
    if k in MAESTRO:
        src = 'MAESTRO v3, CC BY-NC-SA 4.0'
    else:
        t = ''.join(open(f, encoding='utf8', errors='replace').read() for f in glob.glob(f'{mid}/{k}/**/*.*ly', recursive=True))
        g = lambda key: (re.search(r'^\s*' + key + r'\s*=\s*"([^"]+)"', t, re.M) or [None, None])[1]
        lic = g('license') or g('mutopiacopyright') or g('copyright')
        if not lic: print('licens saknas:', k)
        src = f"Mutopia, notsatt av {g('maintainer') or 'okänd'}, {lic or 'se mutopiaproject.org'}"
    rows.append(f'<li>{html.escape(comp)}: {html.escape(name)}. <span>{html.escape(src)}</span></li>')
page = open(here + '/om.mall.html', encoding='utf8').read().replace('<!--MUSIK-->', '\n'.join(rows))
import json
wt = json.load(open(here + '/tal/klipp.json', encoding='utf8'))['wikitongues']
wt = [f"<li>{html.escape(v['fil'][5:-5])}. <span>{html.escape(v['av'])}, {html.escape(v['licens'])}, utdrag</span></li>" for c, v in wt.items() if os.path.exists(f'{here}/docs/tal/{c}-1.mp3')]
page = page.replace('<!--WIKITONGUES-->', '<p>Övriga klipp är utdrag ur filmer från Wikitongues på Wikimedia Commons:</p><ul>' + '\n'.join(wt) + '</ul>' if wt else '')
open(here + '/docs/om.html', 'w', encoding='utf8').write(page)
print(len(rows), 'musikstycken')
