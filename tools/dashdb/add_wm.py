"""Add the monthly works chart cards to a GitHub page (master). usage: add_wm.py <proj> <page.html>"""
import sys, os, re
d = os.path.dirname(os.path.abspath(__file__))
proj, p = sys.argv[1], sys.argv[2]
h = open(p, encoding='utf-8').read()
js = open(os.path.join(d, 'works_monthly.js'), encoding='utf-8').read(); css = open(os.path.join(d, 'works_monthly.css'), encoding='utf-8').read()
ITEMS = {'2094': ('tb_jack:الدفع النفقي (Jacking)|tb_carrier:أنبوب الدكتايل داخل النفق|tb_thrust_pit:غرف الدفع والاستقبال',
                  'exc:الحفر|pipe:تركيب الأنابيب|bedding:الفرشة|backfill:الردم|asphalt:الأسفلت|chambers:غرف المحابس', 'الحفر المكشوف والغرف'),
         '2242': ('tb_jack:الدفع النفقي وتركيب الأنابيب|tb_thrust_pit:غرف الدفع والاستقبال',
                  'exc:الحفر|pipe:تركيب الأنابيب|bedding:الفرشة|backfill:الردم|asphalt:الأسفلت|chambers:غرف التفتيش (المناهل)', 'الحفر المكشوف وغرف التفتيش')}
tb, oc, octitle = ITEMS[proj]
QTR = ('      <h3 class="p-h3">كل ربع سنة حتى نهاية المشروع (المخطط)</h3>\n'
       '      <div class="p-legend p-pc-lg"><span><i data-wm-ci="1" class="p-sq"></i>المخطط خلال الربع</span><span><i data-wm-ci="1"></i>المخطط التراكمي</span></div>\n'
       '      <div class="p-chart p-pchart" data-draw="wmq_{g}" data-source="daily_plan weekly"></div>\n'
       '      <button type="button" class="p-btn p-wm-tog" aria-expanded="false">عرض الجدول ▼</button>\n'
       '      <div class="p-tw" hidden><table class="p-table p-daily2"><thead><tr><th>الفترة</th><th>المخطط خلال الربع</th><th>المخطط التراكمي</th></tr></thead><tbody data-draw="wmqt_{g}" data-source="daily_plan weekly"></tbody></table></div>\n')
def card(g, title, its, dflt):
    return (f'<div class="p-card p-wm-card" id="wm-{g}-card" data-group="{g}" data-items="{its}" data-default="{dflt}">\n'
            f'      <h2 class="p-h">{title}: المخطط الشهري مقابل الفعلي الشهري</h2>\n'
            '      <div class="p-wm-chips" role="group" aria-label="البند"></div>\n'
            '      <div class="p-legend p-pc-lg"><span><i data-wm-ci="1" class="p-sq"></i>المخطط الشهري</span><span><i data-wm-ci="2" class="p-sq"></i>الفعلي الشهري</span><span><i data-wm-ci="1"></i>المخطط التراكمي</span><span><i data-wm-ci="2"></i>الفعلي التراكمي</span></div>\n'
            f'      <div class="p-chart p-pchart" data-draw="wm_{g}" data-source="daily_plan daily_actual weekly"></div>\n'
            '      <button type="button" class="p-btn p-wm-tog" aria-expanded="false">عرض الجدول ▼</button>\n'
            '      <div class="p-tw" hidden><table class="p-table p-daily2"><thead><tr><th>الشهر</th><th>المخطط الشهري</th><th>المخطط التراكمي</th><th>الفعلي الشهري</th><th>الفعلي التراكمي</th><th>الفرق التراكمي</th></tr></thead>'
            f'<tbody data-draw="wmt_{g}" data-source="daily_plan daily_actual weekly"></tbody></table></div>\n'
            + QTR.format(g=g) +
            '      <p class="p-note">الشهري من بداية المشروع حتى 6 أشهر بعد تاريخ البيانات (الفعلي حتى تاريخ البيانات)، والربع سنوي بعد ذلك حتى نهاية البرنامج المعدل. المخطط من البرنامج المعدل R1، والفعلي اليومي موزع من التقارير. الخطان تراكميان (المحور الأيمن).</p>\n'
            '    </div>\n    ')
NEW = card('tb', 'الدفع النفقي', tb, 'tb_jack') + card('oc', octitle, oc, 'pipe')
# remove a previous run
h = re.sub(r'<div class="p-card p-wm-card".*?\n    </div>\n    ', '', h, flags=re.S)
h = re.sub(r'<style id="wm-css">.*?</style>', '', h, flags=re.S); h = re.sub(r'<script id="wm-js">.*?</script>', '', h, flags=re.S)
h = h.replace('<div class="p-card" id="daily-tb-card" hidden>', '<div class="p-card" id="daily-tb-card">').replace('<div class="p-card" id="daily-oc-card" hidden>', '<div class="p-card" id="daily-oc-card">')
a = '<div class="p-card" id="daily-tb-card">'; assert h.count(a) == 1
h = h.replace(a, NEW + '<div class="p-card" id="daily-tb-card" hidden>')
b = '<div class="p-card" id="daily-oc-card">'; assert h.count(b) == 1
h = h.replace(b, '<div class="p-card" id="daily-oc-card" hidden>')
# script after the progress chart cards script
k = h.find('// ---------- progress page: chart cards'); assert k > 0
e = h.find('</script>', k) + len('</script>')
h = h[:e] + '<script id="wm-js">' + js.replace('</script', '<\\/script') + '</script>' + h[e:]
h = h.replace('<style id="light-css">', '<style id="wm-css">' + css + '</style><style id="light-css">', 1)
# English labels
DIC = {f'الدفع النفقي: المخطط الشهري مقابل الفعلي الشهري': 'Tunnelling: monthly planned vs actual',
       f'{octitle}: المخطط الشهري مقابل الفعلي الشهري': ('Open-cut works and chambers' if proj == '2094' else 'Open-cut works and manholes') + ': monthly planned vs actual',
       'المخطط الشهري': 'Monthly planned', 'الفعلي الشهري': 'Monthly actual', 'المخطط التراكمي': 'Cumulative planned', 'الفرق التراكمي': 'Cumulative difference',
       'عرض الجدول ▼': 'Show table ▼', 'إخفاء الجدول ▲': 'Hide table ▲', 'أنبوب الدكتايل داخل النفق': 'Ductile pipe inside the tunnel', 'غرف الدفع والاستقبال': 'Thrust and receiving pits',
       'غرف المحابس': 'Valve chambers', 'غرف التفتيش (المناهل)': 'Manholes', 'الدفع النفقي وتركيب الأنابيب': 'Tunnelling and pipe installation', 'الدفع النفقي (Jacking)': 'Pipe jacking',
       'لا توجد كميات مخططة أو منفذة لهذا البند': 'No planned or executed quantities for this item',
       'كل ربع سنة حتى نهاية المشروع (المخطط)': 'Each quarter to the end of the project (planned)', 'المخطط خلال الربع': 'Planned in the quarter', 'الفترة': 'Period'}
DIC = {a: b for a, b in DIC.items() if '"' + a + '"' not in h[h.find('const DICT = {'):h.find('const DICT = {') + 200000]}
import json
k = h.find('const DICT = {')
if k > 0:
    ins = ''.join(json.dumps(a, ensure_ascii=False) + ': ' + json.dumps(b, ensure_ascii=False) + ', ' for a, b in DIC.items())
    h = h[:k + len('const DICT = {')] + ins + h[k + len('const DICT = {'):]
open(p, 'w', encoding='utf-8').write(h)
print('ok', proj)
