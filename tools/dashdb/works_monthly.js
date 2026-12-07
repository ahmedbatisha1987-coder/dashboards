// ---------- quantities page: monthly planned (revised schedule R1) vs actual per work item, as chart cards with an item picker (07/12/2026) ----------
// One card for tunnelling and one for open-cut works and chambers. Bars = the month's quantity, lines = cumulative.
// Months run from the start of the project to 6 months after the data date (actual up to the data date); a second chart gives the plan per quarter from there to the end of the revised schedule.
(function(P){
  const n = P.n;
  const data = id => { const d = dash.data(id); return d.status === 'ok' && Array.isArray(d.data) ? d.data : null; };
  const cutoff = () => { const wk = P.weekly(); const c = wk && P.selWeek(wk); return c ? c.week_end : null; };
  const root = document.querySelector('.p-root') || document;
  const AHEAD = 6;
  const cumAt = (rows, field, date) => { let v = null; for (const r of rows) { if (r.date > date) break; const x = n(r[field]); if (x != null) v = x; } return v; };
  const lastDay = m => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).toISOString().slice(0, 10);
  const addMonths = (m, k) => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 1 + k, 1)).toISOString().slice(0, 7);
  const sl = m => m.slice(5) + '/' + m.slice(2, 4), ml = m => m.slice(5) + '/' + m.slice(0, 4);
  const COUNT = ['chambers', 'tb_thrust_pit', 'tb_recv_pit'];
  // the item lists come from the cards (data-items="key:label|key:label")
  const cards = [...root.querySelectorAll('.p-wm-card')];
  const items = card => (card.getAttribute('data-items') || '').split('|').filter(Boolean).map(s => { const i = s.indexOf(':'); return [s.slice(0, i), s.slice(i + 1)]; });
  window.__wm = window.__wm || {};
  const sel = card => { const g = card.getAttribute('data-group'), its = items(card); const v = window.__wm[g]; return its.some(([k]) => k === v) ? v : (card.getAttribute('data-default') || its[0][0]); };

  // monthly rows for one item
  const rowsFor = item => {
    const plan = data('daily_plan'), act = data('daily_actual'), end = cutoff(); if (!plan || !plan.length || !act || !end) return null;
    const pf = `r1_${item}_cum`, af = `act_${item}_cum`, cm = end.slice(0, 7), last = plan[plan.length - 1].date.slice(0, 7);
    let first = plan[0].date.slice(0, 7);
    if (first > cm) first = cm;
    const out = []; let pp = 0, pa = 0;
    for (let m = first; m <= cm; m = addMonths(m, 1)) {
      const d = m === cm ? end : lastDay(m), p = cumAt(plan, pf, d) || 0, a = cumAt(act, af, d) || 0;
      out.push({lab: sl(m), tip: m === cm && d !== lastDay(m) ? ml(m) + ' (حتى ' + P.utc(P.date(d)) + ')' : ml(m), p: p - pp, pc: p, a: a - pa, ac: a}); pp = p; pa = a;
    }
    const stop = addMonths(cm, AHEAD);
    for (let k = 0; ; k++) {
      const m = addMonths(cm, k); if (m > stop || m > last) break; const d = lastDay(m); if (k === 0 && d === end) continue;
      const p = cumAt(plan, pf, d) || 0;
      out.push({lab: k === 0 ? 'باقي ' + sl(m) : sl(m), tip: k === 0 ? 'باقي ' + ml(m) : ml(m), p: p - pp, pc: p, a: null, ac: null}); pp = p;
    }
    return out;
  };
  // planned quantity per quarter after the monthly window, to the end of the revised schedule (a part-quarter first if the window ends mid-quarter)
  const quartersFor = item => {
    const plan = data('daily_plan'), end = cutoff(); if (!plan || !plan.length || !end) return null;
    const pf = `r1_${item}_cum`, last = plan[plan.length - 1].date.slice(0, 7); let s = addMonths(end.slice(0, 7), AHEAD + 1);
    const out = []; if (s > last) return out; let pp = cumAt(plan, pf, lastDay(addMonths(s, -1))) || 0;
    while (s <= last) {
      const q = Math.floor((+s.slice(5) - 1) / 3), qe = s.slice(0, 4) + '-' + String(q * 3 + 3).padStart(2, '0'), e = qe > last ? last : qe, p = cumAt(plan, pf, lastDay(e)) || 0;
      out.push({lab: 'Q' + (q + 1) + ' ' + s.slice(2, 4), tip: s === e ? ml(s) : ml(s) + ' إلى ' + ml(e), p: p - pp, pc: p, a: null, ac: null}); pp = p; s = addMonths(e, 1);
    }
    return out;
  };

  const draw = (el, rows, item, label, per) => { per = per || 'الشهري';
    el.replaceChildren(); if (!rows) { el.textContent = '—'; return; } if (!rows.length) { el.textContent = per === 'الشهري' ? 'لا توجد كميات مخططة أو منفذة لهذا البند' : 'لا توجد فترة متبقية بعد الأشهر الستة القادمة'; return; }
    const cnt = COUNT.includes(item), u = cnt ? ' غرفة' : ' م', fv = v => v == null ? '—' : d3.format(cnt ? ',.2f' : ',.1f')(v) + u;
    const W = Math.max(300, el.clientWidth || 600), H = 250, m = {t: 14, r: 56, b: 30, l: 56};
    const col = i => dash.colors[i % dash.colors.length], CP = col(1), CA = col(2);
    const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('width', '100%').attr('height', H).attr('role', 'img')
      .attr('aria-label', label + ' ' + per + ': ' + rows.map(r => r.tip + ' مخطط ' + fv(r.p) + (r.a != null ? ' فعلي ' + fv(r.a) : '')).join('، ')).style('direction', 'ltr');
    const x = d3.scaleBand().domain(rows.map((r, i) => i)).range([W - m.r, m.l]).paddingInner(0.28).paddingOuter(0.12);
    const sub = d3.scaleBand().domain(['p', 'a']).range([0, x.bandwidth()]).padding(0.1);
    const yL = d3.scaleLinear().domain([0, (d3.max(rows, r => Math.max(r.p, r.a || 0)) || 1) * 1.12]).nice().range([H - m.b, m.t]);
    const yR = d3.scaleLinear().domain([0, d3.max(rows, r => Math.max(r.pc, r.ac || 0)) || 1]).nice().range([H - m.b, m.t]);
    const tf = v => cnt ? d3.format(',~f')(v) : d3.format('.3~s')(v);
    svg.append('g').attr('class', 'p-grid').selectAll('line').data(yR.ticks(5)).join('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', d => yR(d)).attr('y2', d => yR(d));
    svg.append('g').attr('class', 'p-axis').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(yL).ticks(5).tickFormat(tf).tickSize(0).tickPadding(6)).call(g => g.select('.domain').remove());
    svg.append('g').attr('class', 'p-axis').attr('transform', `translate(${W - m.r},0)`).call(d3.axisRight(yR).ticks(5).tickFormat(tf).tickSize(0).tickPadding(6)).call(g => g.select('.domain').remove());
    const step = Math.max(1, Math.ceil(rows.length / Math.max(2, Math.floor((W - m.l - m.r) / 52))));
    svg.append('g').attr('class', 'p-axis').attr('transform', `translate(0,${H - m.b + 16})`).selectAll('text').data(rows.map((r, i) => [r, i]).filter(([, i]) => i % step === 0)).join('text')
      .attr('x', ([, i]) => x(i) + x.bandwidth() / 2).attr('text-anchor', 'middle').text(([r]) => r.lab);
    // the data date: a dashed line after the last month with an actual
    const li = rows.reduce((k, r, i) => r.a != null ? i : k, -1);
    if (li >= 0 && li < rows.length - 1) { const xd = x(li) - x.step() * x.paddingInner() / 2; svg.append('line').attr('x1', xd).attr('x2', xd).attr('y1', m.t).attr('y2', H - m.b).style('stroke', 'var(--cds-chart-axis)').style('stroke-dasharray', '3 3'); }
    const bars = svg.append('g');
    ['p', 'a'].forEach(k => bars.selectAll(null).data(rows.map((r, i) => [r, i]).filter(([r]) => r[k] != null)).join('rect').attr('x', ([, i]) => x(i) + sub(k)).attr('width', sub.bandwidth())
      .attr('y', ([r]) => yL(Math.max(0, r[k]))).attr('height', ([r]) => Math.max(0, yL(0) - yL(Math.max(0, r[k])))).attr('rx', 2).style('fill', k === 'p' ? CP : CA).style('opacity', ([r]) => k === 'p' && r.a == null ? 0.5 : 0.85));
    const cx = i => x(i) + x.bandwidth() / 2;
    const line = (f, c, rs) => { const pts = rows.map((r, i) => [r, i]).filter(([r]) => r[f] != null);
      svg.append('path').datum(pts).attr('d', d3.line().x(([, i]) => cx(i)).y(([r]) => yR(r[f]))).style('fill', 'none').style('stroke', c).style('stroke-width', 2.5).style('stroke-linejoin', 'round');
      svg.append('g').selectAll('circle').data(pts).join('circle').attr('cx', ([, i]) => cx(i)).attr('cy', ([r]) => yR(r[f])).attr('r', 3).style('fill', c).style('stroke', 'var(--color-panel)').style('stroke-width', 1.5); };
    line('pc', CP); line('ac', CA);
    const tip = P.tip(el), hl = svg.append('rect').attr('y', m.t).attr('height', H - m.t - m.b).style('fill', 'rgba(160,190,230,.10)').style('display', 'none');
    svg.append('g').selectAll('rect').data(rows.map((r, i) => [r, i])).join('rect').attr('x', ([, i]) => x(i) - x.step() * x.paddingInner() / 2).attr('width', x.step()).attr('y', m.t).attr('height', H - m.t - m.b).style('fill', 'transparent')
      .on('pointerenter pointermove', (ev, [r, i]) => { hl.attr('x', x(i) - 2).attr('width', x.bandwidth() + 4).style('display', null); const [px, py] = d3.pointer(ev, el);
        const it = [{label: 'المخطط ' + per, color: CP, value: fv(r.p)}];
        if (r.a != null) it.push({label: 'الفعلي ' + per, color: CA, value: fv(r.a)});
        it.push({label: 'المخطط التراكمي', color: CP, value: fv(r.pc)});
        if (r.ac != null) it.push({label: 'الفعلي التراكمي', color: CA, value: fv(r.ac)}, {label: 'الفرق التراكمي', color: 'transparent', value: (r.ac - r.pc > 0 ? '+' : '') + fv(r.ac - r.pc)});
        tip.show(px, py, r.tip, it); })
      .on('pointerleave', () => { tip.hide(); hl.style('display', 'none'); });
  };

  const table = (tb, rows, item, planOnly) => {
    tb.replaceChildren(); if (!rows) return;
    const f = d3.format(COUNT.includes(item) ? ',.2f' : ',.1f');
    rows.forEach(r => { const tr = document.createElement('tr'); if (r.a == null && !planOnly) tr.className = 'p-flat';
      const td = (v, c) => { const e = document.createElement('td'); if (c) e.className = c; e.textContent = v; tr.appendChild(e); };
      td(r.tip); td(f(r.p), 'p-n p-gs'); td(f(r.pc), 'p-n'); if (planOnly) { tb.appendChild(tr); return; } td(r.a == null ? '—' : f(r.a), 'p-n p-act p-gs'); td(r.ac == null ? '—' : f(r.ac), 'p-n p-act');
      const dv = r.ac == null ? null : r.ac - r.pc; td(dv == null ? '—' : (dv > 0 ? '+' : '') + f(dv), 'p-n p-gs' + (dv == null ? '' : dv >= 0 ? ' p-good' : ' p-bad'));
      tb.appendChild(tr); });
  };

  cards.forEach(card => {
    const g = card.getAttribute('data-group'), chips = card.querySelector('.p-wm-chips');
    // item buttons
    chips.replaceChildren(...items(card).map(([k, lab]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'p-wm-chip'; b.textContent = lab; b.setAttribute('data-item', k);
      b.addEventListener('click', () => { window.__wm[g] = k; ['wm_', 'wmt_', 'wmq_', 'wmqt_'].forEach(x => dash.draw(x + g)); }); return b; }));
    P.reg('wm_' + g, el => { const it = sel(card); chips.querySelectorAll('.p-wm-chip').forEach(b => { const on = b.getAttribute('data-item') === it; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      const lab = (items(card).find(([k]) => k === it) || [, ''])[1]; card.querySelectorAll('.p-wm-item').forEach(s => { s.textContent = lab; });
      draw(el, rowsFor(it), it, lab); });
    P.reg('wmt_' + g, tb => table(tb, rowsFor(sel(card)), sel(card)));
    P.reg('wmq_' + g, el => { const it = sel(card), lab = (items(card).find(([k]) => k === it) || [, ''])[1]; draw(el, quartersFor(it), it, lab, 'خلال الربع'); });
    P.reg('wmqt_' + g, tb => table(tb, quartersFor(sel(card)), sel(card), true));
    // legend colours, as on the progress charts
    card.querySelectorAll('[data-wm-ci]').forEach(i => { i.style.background = dash.colors[(+i.getAttribute('data-wm-ci')) % dash.colors.length]; });
    card.querySelectorAll('.p-wm-tog').forEach(tog => { const tw = tog.nextElementSibling;
    if (tw) tog.addEventListener('click', () => { const open = tw.hidden; tw.hidden = !open; tog.textContent = open ? 'إخفاء الجدول ▲' : 'عرض الجدول ▼'; tog.setAttribute('aria-expanded', open ? 'true' : 'false'); }); });
  });
})(window.P);
