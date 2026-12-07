"""Insert (or replace) the light theme stylesheet at the end of a dashboard page.
usage: python3 add_light.py <page.html> [light.css]"""
import sys, os, re
p = sys.argv[1]; css = open(sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), 'light.css'), encoding='utf-8').read()
h = open(p, encoding='utf-8').read()
h = re.sub(r'<style id="light-css">.*?</style>', '', h, flags=re.S)
tag = '<style id="light-css">' + css + '</style>'
i = h.rfind('</body>')
h = h[:i] + tag + h[i:] if i >= 0 else h + tag
open(p, 'w', encoding='utf-8').write(h)
print('ok', p)
