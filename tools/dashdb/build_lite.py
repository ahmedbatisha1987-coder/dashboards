"""Build the reduced public copy of a dashboard: only the listed tabs, and the data used only by the removed tabs emptied."""
import re,sys,json
sys.path.insert(0,'/home/claude/dashdb'); from common import load_D
KEEP=['info','overview','works','workmap','finance','supply']
DROP_DATA=['team','issue_log','hse_monthly','plans','reg_doc','reg_wir','reg_mar','reg_shd','reg_sub','reg_sor_hse','reg_sor_q','reg_ncr','reg_incident','reg_ptw','permits','permit_paths','white_helmet','sor_critical','sor_themes','critical_path','wbs']
src,dst=sys.argv[1],sys.argv[2]
h,i,j,D=load_D(src)
# English text of the issue log lives in the language dictionary: drop those entries too
NUM=re.compile(r'[-+]?\d[\d,.:/%]*')
il=set()
for r in (D.get('issue_log') or {}).get('data') or []:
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
open(dst,'w').write(h)
print(dst,len(h),'name hits:',len(re.findall(r'(?i)batisha|بطيشة',h)))
