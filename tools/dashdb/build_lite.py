"""Build the reduced public copy of a dashboard: only the listed tabs, and the data used only by the removed tabs emptied."""
import re,sys,json
sys.path.insert(0,'/home/claude/dashdb'); from common import load_D
KEEP=['info','overview','works','workmap','finance','supply']
DROP_DATA=['team','plans','reg_doc','reg_wir','reg_mar','reg_shd','reg_sub','reg_sor_hse','reg_sor_q','reg_ncr','reg_incident','reg_ptw','permits','permit_paths','white_helmet','sor_critical','sor_themes','critical_path','wbs']
src,dst=sys.argv[1],sys.argv[2]
h,i,j,D=load_D(src)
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
open(dst,'w').write(h)
print(dst,len(h),'name hits:',len(re.findall(r'(?i)batisha|بطيشة',h)))
