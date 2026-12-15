"""Build the reduced public copy of a dashboard: only the listed tabs, and the data used only by the removed tabs emptied.
The safety tab keeps its summary (tiles and charts) and leaves out the detailed cards:
critical observations, NCR details, open work permits and the incident log."""
import re,sys,json
sys.path.insert(0,'/home/claude/dashboards/tools/dashdb'); from common import load_D
KEEP=['info','overview','works','workmap','finance','supply','hse']
DROP_DATA=['team','issue_log','action_items','meeting_agenda','plans','reg_doc','reg_wir','reg_mar','reg_shd','reg_sub','reg_sor_q','permits','permit_paths','white_helmet','sor_critical','sor_themes','critical_path','wbs']
src,dst=sys.argv[1],sys.argv[2]
h,i,j,D=load_D(src)
# English text of the issue log lives in the language dictionary: drop those entries too
NUM=re.compile(r'[-+]?\d[\d,.:/%]*')
il=set()
for r in ((D.get('issue_log') or {}).get('data') or [])+((D.get('action_items') or {}).get('data') or [])+((D.get('meeting_agenda') or {}).get('data') or []):
    for v in r.values():
        if isinstance(v,str) and re.search('[\u0600-\u06FF]',v): il.add(NUM.sub('#',v.strip()))
for k in DROP_DATA:
    if k in D and isinstance(D[k],dict) and 'data' in D[k]: D[k]['data']=[]
h=h[:i]+json.dumps(D,ensure_ascii=False).replace('</script','<\\/script')+h[j:]
# tab buttons
h=re.sub(r'<button[^>]*data-tab="(\w+)"[^>]*>.*?</button>\s*',lambda m: m.group(0) if m.group(1) in KEEP else '',h,flags=re.S)
# tab panels
for m in list(re.finditer(r'<section class="p-sec[^"]*" id="(\w+)" data-tabpanel="(\w+)"',h))[::-1]:
    if m.group(2) in KEEP: continue
    s=m.start(); e=h.find('</section>',s)+len('</section>')
    assert h.find('<section',s+10)==-1 or h.find('<section',s+10)>e, m.group(2)
    h=h[:s]+h[e:]
a=h.find('<script id="i18n">'); k=h.find('const DICT = ',a)+len('const DICT = ') if a>=0 else -1
if k>0 and il:
    e=h.find('};',k)+1; DICT=json.loads(h[k:e]); n=len(DICT)
    for key in il: DICT.pop(key,None)
    h=h[:k]+json.dumps(DICT,ensure_ascii=False)+h[e:]; print('dict',n,'->',len(DICT))
# action items page: full dashboard only
a=h.find('<style id="actions-css">')
if a>=0: h=h[:a]+h[h.find('</script>',a)+len('</script>'):]
a=h.find('<style id="agenda-css">')
if a>=0: h=h[:a]+h[h.find('</script>',a)+len('</script>'):]
# safety tab: summary only
def cut(h, start):
    """Remove the element that opens at index start, with everything inside it."""
    tag = re.match(r'<(\w+)', h[start:]).group(1)
    depth = 0
    for m in re.finditer(r'<(/?)%s\b[^>]*>' % tag, h[start:]):
        depth += -1 if m.group(1) else 1
        if depth == 0:
            e = start + m.end()
            while e < len(h) and h[e] in ' \n': e += 1
            return h[:start] + h[e:]
    raise ValueError('unbalanced ' + tag)
def drop_id(h, el_id):
    i = h.find('id="%s"' % el_id)
    return h if i < 0 else cut(h, h.rfind('<', 0, i))
for el_id in ['h-crit-card', 'h-ncr-card', 'h-open-card', 'sorh-log']:
    h = drop_id(h, el_id)
i = h.find('id="h-ptw-open-card"')
if i >= 0: h = cut(h, h.rfind('<div class="p-two"', 0, i))
# high-risk observations tile: leave out the overdue count
h, n = re.subn(r'متأخرة <span data-draw="hm_overdue_m"[^>]*>[^<]*</span> · ', '', h)
assert n <= 1
open(dst,'w').write(h)
print(dst,len(h),'name hits:',len(re.findall(r'(?i)batisha|بطيشة',h)))
