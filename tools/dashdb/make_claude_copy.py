"""Make the Claude public-page copy of a dashboard from the GitHub Pages copy:
inline the background image, drop the robots meta tag, and leave out the
detailed safety cards (critical observations, NCR details, open work permits,
incident log), which stay in the original dashboard only.
usage: python3 make_claude_copy.py <repo>/<proj>/index.html <out.html>"""
import sys, os, re, base64
src, out = sys.argv[1], sys.argv[2]
h = open(src, encoding='utf-8').read()
img = open(os.path.join(os.path.dirname(src), 'bg.jpg'), 'rb').read()
h = h.replace('<meta name="robots" content="noindex,nofollow">', '', 1)
h = h.replace('url("bg.jpg")', 'url("data:image/jpeg;base64,' + base64.b64encode(img).decode() + '")')

def cut(h, start):
    """Remove the element that opens at index start, with everything inside it."""
    tag = re.match(r'<(\w+)', h[start:]).group(1)
    depth, k = 0, start
    for m in re.finditer(r'<(/?)%s\b[^>]*>' % tag, h[start:]):
        depth += -1 if m.group(1) else 1
        if depth == 0:
            e = start + m.end()
            while e < len(h) and h[e] in ' \n': e += 1
            return h[:start] + h[e:]
    raise ValueError('unbalanced ' + tag)

def drop_id(h, el_id):
    i = h.find('id="%s"' % el_id)
    if i < 0: return h
    return cut(h, h.rfind('<', 0, i))

# detailed safety cards: kept in the original dashboard only
for el_id in ['h-crit-card', 'h-ncr-card', 'h-open-card']:
    h = drop_id(h, el_id)
# open work permits and incident log share one two-column row
i = h.find('id="h-ptw-open-card"')
if i >= 0:
    row = h.rfind('<div class="p-two"', 0, i)
    h = cut(h, row)
open(out, 'w', encoding='utf-8').write(h)
print('wrote', out)
