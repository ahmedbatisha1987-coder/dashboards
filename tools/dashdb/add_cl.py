"""Replace the components card grid with the ranked list. usage: add_cl.py <page.html>"""
import sys, os, re
d = os.path.dirname(os.path.abspath(__file__)); p = sys.argv[1]
h = open(p, encoding='utf-8').read()
js = open(os.path.join(d, 'components_list.js'), encoding='utf-8').read(); css = open(os.path.join(d, 'components_list.css'), encoding='utf-8').read()
h = re.sub(r'<style id="cl-css">.*?</style>', '', h, flags=re.S); h = re.sub(r'<script id="cl-js">.*?</script>', '', h, flags=re.S)
old = '<div class="p-comps" data-draw="componentsGrid" data-source="components" id="components-grid">'
new = '<div class="p-clist" role="list" data-draw="componentsList" data-source="components" id="components-grid">'
if old in h: h = h.replace(old, new)
assert new in h
k = h.find('<script id="wm-js">'); assert k > 0
h = h[:k] + '<script id="cl-js">' + js.replace('</script', '<\\/script') + '</script>' + h[k:]
h = h.replace('<style id="light-css">', '<style id="cl-css">' + css + '</style><style id="light-css">', 1)
k = h.find('const DICT = {')
if k > 0 and '"إجمالي المكونات"' not in h[k:k + 300000]:
    h = h[:k + 14] + '"إجمالي المكونات": "Total of components", ' + h[k + 14:]
open(p, 'w', encoding='utf-8').write(h); print('ok', p)
