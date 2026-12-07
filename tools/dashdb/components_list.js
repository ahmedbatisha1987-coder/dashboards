// ---------- project information: components as a ranked list with share-of-contract bars (07/12/2026) ----------
// One row per component, highest value first: icon, name, quantity, a bar scaled to the largest component, and the share of the contract and the value.
// The description and BOQ item show on hover. Shares are rounded to 2 decimals by largest remainder so the rows add up to exactly 100.00%.
(function(){
  const ICONS = {
    tunnel: ['M2 20h20', 'M3 20a9 9 0 0 1 18 0', 'M7 20a5 5 0 0 1 10 0'],
    pipe: ['M2 9h14v6H2', 'M16 7h3v10h-3z', 'M19 12h3'],
    branch: ['M2 16h20', 'M12 16V6', 'M9 6h6', 'M5 13v6', 'M19 13v6'],
    valve: ['M2 12h4', 'M18 12h4', 'M6 7l12 10V7L6 17z', 'M12 12V4', 'M9 4h6'],
    chamber: ['M4 8h16v12H4z', 'M4 12h16', 'M9 4h6v4H9z'],
    air: ['M12 21v-5', 'M8 16h8l-1-5H9z', 'M10 7a2 2 0 0 1 4 0', 'M7.5 4.5a6 6 0 0 1 9 0'],
    drop: ['M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z', 'M9.5 15a2.5 2.5 0 0 0 2.5 2.5'],
    link: ['M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1', 'M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1'],
    panel: ['M5 3h14v18H5z', 'M8 7h8', 'M8 11h3', 'M14 11h2', 'M8 15h8', 'M8 18h2'],
    swap: ['M7 4L3 8l4 4', 'M3 8h14', 'M17 12l4 4-4 4', 'M21 16H7'],
    road: ['M8 3L4 21', 'M16 3l4 18', 'M12 4v3', 'M12 10v4', 'M12 17v3']
  };
  const NS = 'http://www.w3.org/2000/svg';
  const icon = name => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
    (ICONS[name] || ICONS.pipe).forEach(d => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); s.appendChild(p); }); return s; };
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const money = v => v >= 1e6 ? (v / 1e6).toLocaleString('en-US', {maximumFractionDigits: 2}) + ' مليون ريال' : Math.round(v).toLocaleString('en-US') + ' ريال';
  const mark = (e, field, id) => { e.setAttribute('data-source', 'components'); e.setAttribute('data-field', field); e.setAttribute('data-where', 'id=' + id); return e; };
  dash.draw('componentsList', box => {
    box.replaceChildren();
    const d = dash.data('components'); if (d.status !== 'ok' || !Array.isArray(d.data)) { box.textContent = '—'; return; }
    const rows = d.data.map(r => Object.assign({}, r, {v: +r.value || 0}));
    const sum = rows.reduce((a, r) => a + r.v, 0), raw = rows.map(r => sum ? r.v / sum * 10000 : 0), shown = raw.map(Math.floor);
    let left = (sum ? 10000 : 0) - shown.reduce((a, b) => a + b, 0);
    raw.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { shown[i]++; left--; } });
    rows.forEach((r, i) => { r.share = shown[i] / 100; });
    const order = rows.slice().sort((a, b) => b.v - a.v), top = order.length ? order[0].v || 1 : 1;
    order.forEach((r, k) => {
      const row = el('div', 'p-cl-row p-cl-c' + (k % 4)); row.setAttribute('role', 'listitem');
      row.title = [r.component, r.detail, r.boq_ref ? 'رقم البند: ' + r.boq_ref : ''].filter(Boolean).join('\n');
      const ic = el('span', 'p-cl-ic'); ic.appendChild(icon(r.icon));
      const nm = el('span', 'p-cl-name', r.component);
      const q = el('span', 'p-cl-q'); const qn = +r.qty;
      if (r.qty !== '' && r.qty != null && !isNaN(qn)) { q.appendChild(mark(el('b', null, qn.toLocaleString('en-US')), 'qty', r.id)); q.appendChild(document.createTextNode(' ' + (r.unit || ''))); } else q.textContent = '—';
      const tr = el('span', 'p-cl-track'); const fill = el('i'); fill.style.width = Math.max(1.2, r.v / top * 100) + '%'; tr.appendChild(fill);
      const v = el('span', 'p-cl-v'); v.appendChild(mark(el('b', null, r.share.toFixed(2) + '%'), 'pct', r.id)); v.appendChild(el('span', 'p-cl-sep', ' · ')); v.appendChild(mark(el('span', null, money(r.v)), 'value', r.id));
      [ic, nm, q, tr, v].forEach(x => row.appendChild(x)); box.appendChild(row);
    });
    if (sum) { const t = el('div', 'p-cl-row p-cl-total'); t.appendChild(el('span')); t.appendChild(el('span', 'p-cl-name', 'إجمالي المكونات')); t.appendChild(el('span')); t.appendChild(el('span'));
      const v = el('span', 'p-cl-v'); v.appendChild(el('b', null, (shown.reduce((a, b) => a + b, 0) / 100).toFixed(2) + '%')); v.appendChild(el('span', 'p-cl-sep', ' · ')); v.appendChild(el('span', null, Math.round(sum).toLocaleString('en-US') + ' ريال')); t.appendChild(v); box.appendChild(t); }
  });
})();
