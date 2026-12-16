/* State Education Profiles: strategist dashboard (draft).
 * Plain JS, no build step. Data comes from data/site_data.js (window.SITE_DATA),
 * produced by build/build_site_data_v1.py. Comparison sets and named groups go
 * through window.Store (assets/storage.js) so the storage can move to accounts later.
 */
(function () {
  'use strict';
  const D = window.SITE_DATA;
  const app = document.getElementById('app');
  const tip = document.getElementById('tooltip');

  // ------------------------------------------------------------ indexes
  const PROFILED = Object.keys(D.states).sort((a, b) => D.states[a].name.localeCompare(D.states[b].name));
  const ALL = Object.keys(D.all_states).filter(s => s !== 'US').sort((a, b) => D.all_states[a].localeCompare(D.all_states[b]));
  const NAME = id => (D.all_states[id] || (D.states[id] || {}).name || id);
  const FOUND_GROUPS = Object.keys(D.groups).filter(g => g[0] === 'F');
  const TOPIC_GROUPS = Object.keys(D.groups).filter(g => g[0] === 'T');
  const QIDX = Object.fromEntries(D.questions.map((q, i) => [q.id, i]));
  const QBY = Object.fromEntries(D.questions.map(q => [q.id, q]));
  const byState = (arr) => arr.reduce((m, r) => ((m[r.s] = m[r.s] || []).push(r), m), {});
  const TOPICS_BY_STATE = byState(D.topics);
  const STATS_BY_STATE = byState(D.stats);
  const ORGS_BY_STATE = byState(D.orgs);
  const FIND_BY_STATE = byState(D.findings);
  const TOPIC_BY_ID = Object.fromEntries(D.topics.map(t => [t.id, t]));
  const PRESETS = [
    { name: 'All profiled states', states: PROFILED },
    { name: 'Tier 1 states', states: ['FL', 'GA', 'PA', 'TX', 'IL', 'NC', 'VA', 'NY', 'MD', 'CA', 'WA'] },
    { name: 'Tier 2 states (done)', states: ['AL', 'IN', 'OH', 'MA', 'CT', 'MI', 'WI', 'NE', 'IA', 'OK'] },
    { name: 'Tier 2 states (upcoming)', states: ['SC', 'KY', 'CO', 'AZ', 'UT', 'ID'] },
  ];
  const KEY_METRICS = ['public_school_membership', 'current_expenditure_per_pupil', 'state_revenue_share',
    'naep_reading_grade4_at_or_above_proficient', 'naep_math_grade8_at_or_above_proficient', 'acgr_4year',
    'school_age_poverty_rate', 'students_per_school_counselor'];
  const CARD_METRICS = ['public_school_membership', 'current_expenditure_per_pupil', 'naep_reading_grade4_at_or_above_proficient', 'acgr_4year', 'school_age_poverty_rate'];
  // Words people type, mapped to the project's curated policy areas
  const CATEGORY_HINTS = {
    'ai': ['T06'], 'artificial intelligence': ['T06'], 'chatgpt': ['T06'], 'voucher': ['T10'], 'esa': ['T10'], 'choice': ['T10'],
    'charter': ['T10'], 'homeschool': ['T10'], 'tax credit': ['T10', 'T11'], 'literacy': ['T02', 'T01'], 'reading': ['T02', 'F05'],
    'science of reading': ['T02'], 'math': ['T02', 'F05'], 'standards': ['T02'], 'curriculum': ['T02'], 'funding': ['F03', 'T11'],
    'budget': ['F03', 'T11'], 'formula': ['F03', 'T11'], 'procurement': ['T11'], 'teacher': ['F06', 'T08'], 'shortage': ['F06', 'T08'],
    'salary': ['F06', 'T08'], 'pay': ['F06', 'T08'], 'broadband': ['F04', 'T07'], 'device': ['F04', 'T07'], 'edtech': ['T07'],
    'pre-k': ['T04'], 'prek': ['T04'], 'preschool': ['T04'], 'early': ['T04'], 'cte': ['T05'], 'career': ['T05'], 'workforce': ['T05', 'F06'],
    'phone': ['T14', 'T12'], 'cellphone': ['T14', 'T12'], 'safety': ['T14'], 'mental health': ['T14'], 'discipline': ['T14'],
    'special education': ['T13'], 'disability': ['T13'], 'english learner': ['T13', 'F02'], 'equity': ['T13'],
    'governor': ['F01', 'T09'], 'board': ['F01', 'T09'], 'superintendent': ['F01', 'T09'], 'commissioner': ['F01', 'T09'], 'election': ['F01', 'T09'],
    'accountability': ['T03'], 'test': ['T03'], 'assessment': ['T03'], 'report card': ['T03'], 'graduation': ['F05', 'T05'],
    'absentee': ['F05', 'T14'], 'attendance': ['F05', 'T14'], 'enrollment': ['F02'], 'regional': ['F07'], 'boces': ['F07'],
    'parent': ['T15'], 'family': ['T15'], 'priorities': ['F08'], 'strategic plan': ['F08'], 'four-day': ['T12'], 'calendar': ['T12'],
  };

  let SEL = [];          // current comparison set
  let GROUPS = [];       // saved named groups

  // ------------------------------------------------------------ helpers
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nf = (v, d = 0) => Number(v).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: 0 });
  const ord = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');

  function fmt(v, unit) {
    if (v == null || v === '') return '—';
    if (typeof v !== 'number') return esc(v);
    const u = (unit || '').toLowerCase();
    if (u === 'thousand usd') { const x = v * 1000; return x >= 1e9 ? '$' + nf(x / 1e9, 1) + 'B' : '$' + nf(x / 1e6, 1) + 'M'; }
    if (u.startsWith('usd')) return '$' + nf(v);
    if (u.startsWith('percent')) return nf(v, 1) + '%';
    if (u === 'rank') return ord(v);
    if (u === 'scale points') return nf(v);
    if (Math.abs(v) < 100 && v % 1) return nf(v, 1);
    return nf(v);
  }

  function metricVal(m, st, period) {
    const M = D.national[m]; if (!M) return null;
    const periods = period ? [period] : M.order.slice().reverse();
    for (const p of periods) { const v = (M.periods[p] || {})[st]; if (v != null) return { v, p }; }
    return null;
  }
  function metricRank(m, st, period) {
    const M = D.national[m]; const vals = M.periods[period] || {};
    const list = Object.entries(vals).filter(([s]) => s !== 'US' && s !== 'DC' && typeof vals[s] === 'number');
    list.sort((a, b) => M.lower_better ? a[1] - b[1] : b[1] - a[1]);
    const i = list.findIndex(([s]) => s === st);
    return i < 0 ? null : { r: i + 1, of: list.length };
  }

  function srcHtml(refs, max = 3) {
    if (!refs || !refs.length) return '<span class="tiny">No source attached</span>';
    return refs.slice(0, max).map(([i, loc]) => {
      const s = D.sources[i] || {};
      const t = esc((s.pub ? s.pub + ': ' : '') + (s.t || 'Source'));
      return (s.u ? `<a href="${esc(s.u)}" target="_blank" rel="noopener noreferrer">${t}</a>` : t) +
        (loc ? ` <span class="tiny">(${esc(loc)})</span>` : '') + (s.d ? ` <span class="tiny">checked ${esc(s.d)}</span>` : '');
    }).join('; ') + (refs.length > max ? ` <span class="tiny">+${refs.length - max} more</span>` : '');
  }
  // ⓘ button: carries its sources so the drawer (and "Sources in this view") can list them
  function infoBtn(refs, label) {
    if (!refs || !refs.length) return '';
    return `<button class="info" type="button" data-refs="${esc(JSON.stringify(refs))}" data-label="${esc(label || '')}" title="Where this came from" aria-label="Sources for ${esc(label || 'this item')}">i</button>`;
  }
  function refsOfRecords(ids) {
    const out = []; (ids || []).forEach(id => { const t = TOPIC_BY_ID[id]; if (t) out.push(...t.src); }); return out;
  }
  const recIdsIn = text => [...new Set((String(text || '').match(/\b[A-Z]{2}-T\d{3}\b/g) || []))].filter(id => TOPIC_BY_ID[id]);
  const natRefs = M => M.src.map(([i]) => [i, '']);
  // national backbone sources named in a profile's "At a glance" row
  const BACKBONE_HINTS = [[/F-33/, 'current_expenditure_per_pupil'], [/SAIPE/, 'school_age_poverty_rate'], [/ACS/, 'household_broadband_subscription'],
    [/NAEP/, 'naep_reading_grade4'], [/Projections/, 'public_enrollment_projected'], [/IDEA|ED \(backbone/, 'idea_partb_served_3_21'],
    [/Digest|ACGR/, 'acgr_4year'], [/CCD/, 'public_school_membership']];
  function backboneRefs(text) {
    if (!/backbone|NCES|Census|NAEP/.test(text)) return [];
    const out = []; BACKBONE_HINTS.forEach(([re, m]) => { if (re.test(text) && D.national[m]) out.push(...natRefs(D.national[m])); });
    return out;
  }
  function srcShort(refs) {
    if (!refs || !refs.length) return '<span class="tiny">No source attached</span>';
    const s = D.sources[refs[0][0]] || {};
    const t = esc(s.pub || s.t || 'Source');
    return (s.u ? `<a href="${esc(s.u)}" target="_blank" rel="noopener noreferrer">${t}</a>` : t) + (refs.length > 1 ? ` <span class="tiny">+${refs.length - 1} more</span>` : '');
  }
  function flagHtml(f, withReason = true) {
    if (!f) return '';
    const ood = f.k === 'Out of date';
    return `<span class="flag ${ood ? 'ood' : ''}" title="${esc(f.r)}">⚑ ${esc(f.k)}</span>` +
      (withReason ? `<div class="flagnote">${esc(f.r)}</div>` : '');
  }
  function termsOf(q) {
    return (q || '').toLowerCase().split(/[,;]+|\s+(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(t => t.replace(/"/g, '').trim()).filter(Boolean);
  }
  function termRe(t) {
    const e = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(t.length <= 3 ? `\\b${e}\\b` : e, 'i');
  }
  const matchAll = (text, terms) => terms.every(t => termRe(t).test(text));
  function hl(text, terms) {
    let s = esc(text);
    for (const t of terms) {
      const e = esc(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      s = s.replace(new RegExp(t.length <= 3 ? `\\b(${e})\\b` : `(${e})`, 'gi'), '<mark>$1</mark>');
    }
    return s;
  }
  function mdInline(s) {   // links and record refs inside the profile's "At a glance" table
    let h = esc(s);
    h = h.replace(/\[([^\]]+?)\]\((https?:[^)\s]+)\)/g, (m, t, u) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>`);
    h = h.replace(/\b([A-Z]{2}-T\d{3})( ⚑)?/g, (m, id, f) => TOPIC_BY_ID[id] ? `<a href="#/state/${id.slice(0, 2)}?rec=${id}">${id}</a>${f ? ' <span title="flagged">⚑</span>' : ''}` : m);
    h = h.replace(/⚑ (Out of date|Potential inaccuracy):?/g, (m, k) => `<span class="flag ${k === 'Out of date' ? 'ood' : ''}">⚑ ${k}</span>`);
    return h;
  }
  function download(name, rows) {
    const csv = rows.map(r => r.map(c => { const s = c == null ? '' : String(c); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
  }
  function coverage(st, filter) {
    const c = D.coverage[st]; const out = { F: 0, P: 0, N: 0, other: 0, total: 0 };
    if (!c) return out;
    D.questions.forEach((q, i) => {
      if (filter && !filter(q)) return;
      const k = c.codes[i]; out.total++;
      if (k === 'F' || k === 'A') out.F++; else if (k === 'P') out.P++; else if (k === 'N') out.N++; else out.other++;
    });
    return out;
  }
  function covBar(c, label) {
    if (!c.total) return '<span class="tiny">No research tracker</span>';
    const w = x => (100 * x / c.total).toFixed(1) + '%';
    return `<div class="cov" role="img" aria-label="${esc(label || '')}: ${c.F} found, ${c.P} partial, ${c.N} not found of ${c.total}">` +
      `<span class="f" style="width:${w(c.F)}"></span><span class="p" style="width:${w(c.P)}"></span><span class="n" style="width:${w(c.N)}"></span></div>`;
  }
  const covLegend = '<div class="legend"><span><i style="background:var(--found)"></i>Found</span><span><i style="background:var(--partial)"></i>Partial</span><span><i style="background:var(--missing)"></i>Not found</span><span><i style="background:var(--notres);border:1px solid var(--line)"></i>Not researched (Tier 3)</span></div>';
  const statusPill = st => {
    const s = D.states[st];
    if (!s) return '<span class="pill">Backbone only</span>';
    const a = s.approval && s.approval.approved;
    if (!a) return '<span class="pill">Draft</span>';
    return `<span class="pill ok ${/pilot/.test(a) ? 'pilot' : ''}" title="Approved at the Tier 1 and Tier 2 review standard; publication approval pending">Approved ${esc(a.replace(/\s*\(.*\)/, ''))}${st === 'DC' ? ' (companion)' : ''}</span>`;
  };
  const flagsFor = st => D.flags.filter(f => f.s === st || (st === 'DC' && f.id && f.id.startsWith('DC-')));
  const stateFlags = st => D.flags.filter(f => (f.id ? f.id.slice(0, 2) === st : f.s === st));
  function params() { const q = location.hash.split('?')[1] || ''; return Object.fromEntries(new URLSearchParams(q)); }
  function setParams(p, path) {
    const base = path || location.hash.split('?')[0] || '#/';
    const qs = new URLSearchParams(Object.entries(p).filter(([, v]) => v != null && v !== '')).toString();
    history.replaceState(null, '', base + (qs ? '?' + qs : ''));
  }
  function showTip(e, html) {
    tip.innerHTML = html; tip.hidden = false;
    const x = Math.min(e.clientX + 14, window.innerWidth - 330), y = e.clientY + 14;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  }
  const hideTip = () => { tip.hidden = true; };

  // ------------------------------------------------------------ comparison set bar
  async function setSel(ids) { SEL = [...new Set(ids)]; await Store.setSelection(SEL); renderSetbar(); }
  async function toggleSel(id) { await setSel(SEL.includes(id) ? SEL.filter(s => s !== id) : [...SEL, id]); }
  function renderSetbar() {
    const bar = document.getElementById('setbar');
    if (!SEL.length) { bar.innerHTML = ''; return; }
    bar.innerHTML = `<b>Comparison set</b> ` + SEL.map(s => `<span class="chip on">${esc(s)} <button data-unsel="${s}" aria-label="Remove ${esc(NAME(s))}">×</button></span>`).join(' ') +
      ` <a href="#/compare">Compare ${SEL.length} →</a> <button class="link" data-clear>Clear</button> <span class="tiny">Saved in ${esc(Store.adapter.name.toLowerCase())}</span>`;
  }
  document.addEventListener('click', async (e) => {
    const t = e.target.closest('[data-unsel],[data-clear],[data-toggle-sel]');
    if (!t) return;
    if (t.dataset.unsel) await toggleSel(t.dataset.unsel);
    else if (t.hasAttribute('data-clear')) await setSel([]);
    else if (t.dataset.toggleSel) { await toggleSel(t.dataset.toggleSel); }
    route(true);
  });

  // ------------------------------------------------------------ views
  function viewStates() {
    const p = params();
    const show = p.show || 'profiled';
    const nFlags = D.flags.filter(f => f.id).length;
    const nOOD = D.flags.filter(f => f.id && f.k === 'Out of date').length;
    const approved = PROFILED.filter(s => D.states[s].approval).length;
    const ids = show === 'all' ? [...PROFILED, ...ALL.filter(s => !D.states[s])] : PROFILED;
    let html = `<h1>States</h1>
      <p class="lede">Draft dashboard over the project's state profiles and the 50-state national backbone. Every number links to its source, and facts the team marked out of date or possibly inaccurate carry a ⚑ flag instead of being hidden. Built ${esc(D.meta.built)}.</p>
      <div class="kpis">
        <div class="kpi"><div class="v">${PROFILED.length}</div><div class="l">Profiles (${PROFILED.length - 1} states + DC companion)</div></div>
        <div class="kpi"><div class="v">${approved}</div><div class="l">Approved at the Tier 1–2 review standard</div></div>
        <div class="kpi"><div class="v">0</div><div class="l">Approved for publication</div></div>
        <div class="kpi"><div class="v">${nf(D.topics.length)}</div><div class="l">Sourced policy facts</div></div>
        <div class="kpi"><div class="v">${nf(nFlags)}</div><div class="l">⚑ Flagged facts (${nOOD} out of date)</div></div>
        <div class="kpi"><div class="v">${D.watch.length}</div><div class="l">Dated watch items</div></div>
      </div>
      <div class="row"><label>Show <select id="show"><option value="profiled">Profiled states</option><option value="all">All 50 states + DC</option></select></label>
      <span class="spacer"></span>${covLegend}<span class="tiny">Bar = Tier 1 question coverage</span></div>
      <div class="grid cards" style="margin-top:.8rem">`;
    for (const st of ids) {
      const prof = !!D.states[st];
      const t1 = coverage(st, q => q.tier === 1);
      const fl = stateFlags(st);
      html += `<div class="card ${prof ? '' : 'backbone'}">
        <div class="row"><h3><a href="#/state/${st}">${esc(NAME(st))}</a></h3><span class="spacer"></span>
        <label class="tiny"><input type="checkbox" data-toggle-sel="${st}" ${SEL.includes(st) ? 'checked' : ''}> Compare</label></div>
        <div>${statusPill(st)}</div>
        <div class="stats">${CARD_METRICS.map(m => { const x = metricVal(m, st); const M = D.national[m];
          return `<span class="k">${esc(M.label)}</span><span class="v">${x ? fmt(x.v, M.unit) : '—'}</span>`; }).join('')}</div>
        ${prof ? covBar(t1, 'Tier 1 coverage') : '<span class="tiny">National measures only; no state profile yet</span>'}
        <div class="foot-row">${prof ? `<span class="flagcount">⚑ <b>${fl.filter(f => f.id).length}</b> flagged facts</span><span class="spacer"></span><span class="tiny">checked ${esc(D.states[st].last_checked || '')}</span>` : ''}</div>
      </div>`;
    }
    html += '</div>';
    app.innerHTML = html;
    const sel = document.getElementById('show'); sel.value = show;
    sel.onchange = () => { setParams({ show: sel.value }, '#/states'); route(); };
  }


  // ---- Home: the opening view
  function viewHome() {
    const nFlags = D.flags.filter(f => f.id).length;
    const usedSources = new Set(); D.topics.forEach(t => t.src.forEach(([i]) => usedSources.add(i)));
    const topicTiles = TOPIC_GROUPS.map(g => {
      const n = D.topics.filter(t => t.c.includes(g)).length;
      return `<a class="tile ${g === 'T06' ? 'feature' : ''}" href="#/explore?cat=${g}"><b>${esc(D.groups[g])}</b><span>${n} facts · ${D.questions.filter(q => q.g === g && q.tier && q.tier <= 2).length} Tier 1–2 questions</span></a>`;
    }).join('');
    const foundTiles = FOUND_GROUPS.map(g => `<a class="tile" href="#/explore?cat=${g}"><b>${esc(D.groups[g])}</b><span>${D.topics.filter(t => t.c.includes(g)).length} facts</span></a>`).join('');
    const soon = D.watch.slice(0, 6);
    const recent = PROFILED.slice().sort((a, b) => (D.states[b].last_checked || '').localeCompare(D.states[a].last_checked || '')).slice(0, 6);
    app.innerHTML = `<section class="hero">
        <img class="mark" src="assets/ie-mark.png" alt="">
        <div><h1>Know the state before you walk in the room.</h1>
          <p>Sourced K–12 profiles for ${PROFILED.length - 1} states and DC, with national measures for all 50. Every fact shows where it came from, and anything out of date or uncertain carries a ⚑ flag.</p>
          <div class="start"><select id="home-state" aria-label="Open a state"><option value="">Open a state…</option>
            <optgroup label="Profiled">${PROFILED.map(s => `<option value="${s}">${esc(NAME(s))}</option>`).join('')}</optgroup>
            <optgroup label="National measures only">${ALL.filter(s => !D.states[s]).map(s => `<option value="${s}">${esc(NAME(s))}</option>`).join('')}</optgroup></select>
            <button class="cta" id="home-ai">Explore AI policy →</button></div></div>
        <div class="figs">
          <div class="fig"><b>${PROFILED.filter(s => D.states[s].approval).length} of ${PROFILED.length}</b><span>profiles approved at the Tier 1–2 standard</span></div>
          <div class="fig"><b>${nf(D.topics.length)}</b><span>sourced policy facts</span></div>
          <div class="fig"><b>${nf(usedSources.size)}</b><span>sources linked to the original page</span></div>
          <div class="fig"><b>${nf(nFlags)}</b><span>⚑ facts flagged for recheck</span></div>
        </div></section>
      <h2>Start with a policy area</h2>
      <p class="tiny">These are the project's curated categories. Each one opens its research questions, so you search with the same terms the researchers used.</p>
      <div class="tiles">${topicTiles}</div>
      <details style="margin-top:.7rem"><summary class="tiny">Foundations (${FOUND_GROUPS.length} areas: governance, students, funding, outcomes, workforce …)</summary><div class="tiles" style="margin-top:.6rem">${foundTiles}</div></details>
      <div class="homecols" style="margin-top:1.4rem">
        <div><h2>Coming up</h2><ul class="list-plain">${soon.map(w => `<li><b>${esc(w.when)} · ${esc(w.s)}</b> ${mdInline(w.what)}</li>`).join('')}</ul><p><a href="#/watch">Full watch list and flags →</a></p></div>
        <div><h2>Compare a group</h2><div class="tiles" style="grid-template-columns:1fr 1fr">${[...PRESETS, ...GROUPS].slice(0, 6).map(g => `<a class="tile" href="#/compare" data-load-home="${esc(g.name)}"><b>${esc(g.name)}</b><span>${g.states.length} states</span></a>`).join('')}</div>
          <h2>Most recently checked</h2><ul class="list-plain">${recent.map(s => `<li><a href="#/state/${s}"><b>${esc(NAME(s))}</b></a> <span class="tiny">checked ${esc(D.states[s].last_checked || '')} · ⚑ ${stateFlags(s).filter(f => f.id).length}</span></li>`).join('')}</ul></div>
      </div>
      <h2>Other ways in</h2><div class="tiles">
        <a class="tile" href="#/states"><b>State cards</b><span>Key numbers and coverage for every profile</span></a>
        <a class="tile" href="#/national"><b>National view</b><span>Rank all states on one measure</span></a>
        <a class="tile" href="#/status"><b>Coverage and status</b><span>What is approved, found and still missing</span></a>
        <a class="tile" href="#/compare"><b>Compare</b><span>Your own set and saved groups</span></a></div>`;
    document.getElementById('home-state').onchange = e => { if (e.target.value) location.hash = '#/state/' + e.target.value; };
    document.getElementById('home-ai').onclick = () => { location.hash = '#/explore?cat=T06'; };
    app.querySelectorAll('[data-load-home]').forEach(a => a.onclick = async ev => { ev.preventDefault(); const g = [...PRESETS, ...GROUPS].find(x => x.name === a.dataset.loadHome); if (g) await setSel(g.states); location.hash = '#/compare'; });
  }

  function recordHtml(t, terms = [], opts = {}) {
    const f = t.f;
    const cats = t.c.filter(c => D.groups[c]).map(c => `<a href="#/explore?cat=${c}">${esc(D.groups[c])}</a>`).join(' · ');
    return `<div class="rec ${f ? 'flagged' : ''} ${f && f.k === 'Out of date' ? 'ood' : ''}" id="rec-${esc(t.id)}">
      <h4>${opts.state ? `<a href="#/state/${t.s}?rec=${t.id}">${esc(t.s)}</a> · ` : ''}${hl(t.t, terms)}</h4>
      <div class="meta"><span>${esc(t.id)}</span><span>${esc(t.rt || '')}</span><span>Period: ${esc(t.p || 'n/a')}</span>
      <span>${esc((t.v || '').replace(/_/g, ' '))}</span><span>Checked ${esc(t.d || '')}</span>
      ${t.legal ? `<span>Law: ${esc(t.legal.identifier || '')}${t.legal.status ? ' (' + esc(t.legal.status.replace(/_/g, ' ')) + ')' : ''}</span>` : ''}</div>
      ${f ? flagHtml(f) : ''}
      <p>${hl(t.x, terms)}</p>
      <div class="srcs"><b>Source:</b> ${srcShort(t.src)} ${infoBtn(t.src, t.s + ' · ' + t.t)}<button class="flagit" type="button" data-rec="${esc(t.id)}" title="Flag an issue with this fact">⚐ Flag</button></div>
      ${opts.cats ? `<div class="tiny" style="margin-top:.3rem">Policy areas: ${cats}</div>` : ''}
    </div>`;
  }

  function nationalRows(st, metrics) {
    return metrics.map(m => {
      const M = D.national[m]; const x = metricVal(m, st); if (!M) return '';
      const us = x ? (M.periods[x.p] || {}).US : null; const r = x ? metricRank(m, st, x.p) : null;
      return `<tr><td><a href="#/national?m=${m}&hl=${st}">${esc(M.label)}</a></td><td class="num">${x ? fmt(x.v, M.unit) : '—'}</td>
        <td class="num">${us != null ? fmt(us, M.unit) : '—'}</td><td class="num">${r && m !== 'current_spending_per_pupil_rank' ? `${ord(r.r)} of ${r.of}` : ''}</td>
        <td>${esc(x ? x.p : '')}</td><td class="tiny">${srcShort(natRefs(M))} ${infoBtn(natRefs(M), st + ' · ' + M.label)}</td></tr>`;
    }).join('');
  }

  function viewState(st) {
    const S = D.states[st]; const p = params();
    if (!D.all_states[st] && !S) { app.innerHTML = '<p>Unknown state.</p>'; return; }
    const topics = TOPICS_BY_STATE[st] || [];
    const fl = stateFlags(st);
    const watch = D.watch.filter(w => w.s.split(/[\s,/]+/).includes(st));
    let html = `<div class="state-head"><div><h1>${esc(NAME(st))}</h1><div class="row">${statusPill(st)}
      ${S ? `<span class="tiny">Data: ${esc(S.file)} · Narrative: ${esc(S.md || '')} · Last checked ${esc(S.last_checked || '')}</span>` : ''}</div></div>
      <div class="row"><button data-toggle-sel="${st}">${SEL.includes(st) ? '✓ In comparison set' : '+ Add to comparison set'}</button>
      ${S ? '<button id="csv-state">Export CSV</button>' : ''}</div></div>`;
    if (!S) {
      html += `<div class="notice">No state profile yet. National backbone measures are shown below.</div>
        <h2>National measures</h2><div class="tablewrap"><table><thead><tr><th>Measure</th><th class="num">${esc(st)}</th><th class="num">U.S.</th><th class="num">Rank</th><th>Period</th><th>Source</th></tr></thead>
        <tbody>${nationalRows(st, Object.keys(D.national))}</tbody></table></div>`;
      app.innerHTML = html; return;
    }
    const counts = {}; topics.forEach(t => t.c.forEach(c => counts[c] = (counts[c] || 0) + 1));
    html += `<div class="toc"><a href="#sec-glance">At a glance</a><a href="#sec-national">National measures</a><a href="#sec-findings">Strategic findings</a>
      <a href="#sec-watch">Watch items (${watch.length})</a><a href="#sec-areas">Policy areas</a><a href="#sec-stats">State statistics</a>
      <a href="#sec-cov">Coverage and gaps</a><a href="#sec-orgs">Regional and support organizations</a></div>`;
    if (S.approval) html += `<div class="notice">⚑ <b>${fl.filter(f => f.id).length}</b> facts flagged for recheck before publication. Regional directory check: ${esc(S.approval.regional_check)}. Tier 1 gaps: ${esc(S.approval.tier1_gaps)}.</div>`;
    const g = D.glance[st];
    if (g) html += `<h2 id="sec-glance">At a glance <span class="tiny">from ${esc(g.file)}</span></h2><div class="tablewrap"><table><thead><tr>${g.h.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>
      <tbody>${g.rows.map(r => `<tr>${r.map((c, j) => `<td>${mdInline(c)}${j === 0 ? infoBtn([...refsOfRecords(recIdsIn(r.join(' '))), ...backboneRefs(r.join(' '))], st + ' · ' + r[0]) : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    html += `<h2 id="sec-national">National measures (comparable across states)</h2>
      <p class="tiny">Rank among 50 states (DC excluded); 1 = highest, except where lower is better (ratios, poverty, no-internet). Source: national backbone ${esc(D.meta.backbone_version)}.</p>
      <div class="tablewrap"><table><thead><tr><th>Measure</th><th class="num">${esc(st)}</th><th class="num">U.S.</th><th class="num">Rank</th><th>Period</th><th>Source</th></tr></thead>
      <tbody>${nationalRows(st, KEY_METRICS)}</tbody></table></div>
      <details><summary class="tiny">All ${Object.keys(D.national).length} national measures</summary><div class="tablewrap"><table><tbody>${nationalRows(st, Object.keys(D.national))}</tbody></table></div></details>`;
    const fnd = FIND_BY_STATE[st] || [];
    html += `<h2 id="sec-findings">Strategic findings</h2>` + (fnd.length ? fnd.map(f => `<div class="rec"><h4>${esc(f.t)}</h4><p>${esc(f.obs)}</p>
      <p><b>Implication:</b> ${esc(f.imp)}</p>${f.lim ? `<p class="tiny"><b>Limitation:</b> ${esc(f.lim)}</p>` : ''}
      <div class="tiny">${infoBtn(refsOfRecords(f.facts), st + ' · ' + f.t)} Based on ${f.facts.map(id => `<a href="#/state/${st}?rec=${id}">${id}</a>${TOPIC_BY_ID[id] && TOPIC_BY_ID[id].f ? ' ⚑' : ''}`).join(', ')}</div></div>`).join('') : '<p class="empty">None recorded.</p>');
    html += `<h2 id="sec-watch">Watch items</h2>` + (watch.length ? `<div class="tablewrap"><table><thead><tr><th>When</th><th>What to check</th><th>Recorded in</th></tr></thead><tbody>
      ${watch.map(w => `<tr><td style="white-space:nowrap">${esc(w.when)}</td><td>${mdInline(w.what)}</td><td class="tiny">${mdInline(w.where)} ${infoBtn(refsOfRecords(recIdsIn(w.where + ' ' + w.what)), w.s + ' · ' + w.when)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">No dated check-ups.</p>');
    const leg = D.legislation.filter(b => b.s === st);
    if (leg.length) html += `<h3>Pending legislation snapshot</h3><div class="tablewrap"><table><thead><tr><th>Bill</th><th>Status</th><th>Summary</th><th>Source</th></tr></thead><tbody>
      ${leg.map(b => `<tr><td>${esc(b.bill)} <span class="tiny">${esc(b.session || '')}</span></td><td>${esc((b.status || '').replace(/_/g, ' '))}</td><td>${esc(b.x)}</td><td class="tiny">${srcShort(b.src)} ${infoBtn(b.src, b.bill)}</td></tr>`).join('')}</tbody></table></div>`;
    html += `<h2 id="sec-areas">By policy area</h2><div class="row"><input type="search" id="st-q" placeholder="Filter this state's facts…" value="${esc(p.q || '')}">
      <label class="tiny"><input type="checkbox" id="st-fl" ${p.flagged ? 'checked' : ''}> Only flagged</label></div><div id="st-areas"></div>`;
    html += `<h2 id="sec-stats">State-reported statistics</h2><p class="tiny">From state sources; check the definition before comparing with other states. National comparisons use the measures above.</p><div id="st-stats"></div>`;
    html += `<h2 id="sec-cov">Coverage and open questions</h2>${covLegend}<div id="st-cov"></div>`;
    const orgs = ORGS_BY_STATE[st] || [];
    html += `<details class="secondary" id="sec-orgs"><summary>Regional and support organizations (${orgs.length}) — secondary detail; their role varies a lot by state</summary>
      <div class="tablewrap" style="margin-top:.6rem"><table><thead><tr><th>Organization</th><th>Type</th><th>Territory / governance</th><th class="num">Districts linked</th></tr></thead><tbody>
      ${orgs.map(o => `<tr><td>${o.u ? `<a href="${esc(o.u)}" target="_blank" rel="noopener noreferrer">${esc(o.n)}</a>` : esc(o.n)}</td><td>${esc(o.type || '')}</td>
        <td class="tiny">${esc(o.terr || '')}${o.gov ? '<br>' + esc(o.gov) : ''}</td>
        <td class="num">${o.members.length ? `<details><summary>${o.members.length}</summary><div class="tiny" style="text-align:left;max-width:22rem">${o.members.map(esc).join(', ')}</div></details>` : ''}</td></tr>`).join('')}
      </tbody></table></div></details>`;
    app.innerHTML = html;

    const drawAreas = () => {
      const q = document.getElementById('st-q').value; const only = document.getElementById('st-fl').checked;
      const terms = termsOf(q);
      const list = topics.filter(t => (!only || t.f) && (!terms.length || matchAll(t.t + ' ' + t.x, terms)));
      let h = '';
      for (const gid of [...FOUND_GROUPS, ...TOPIC_GROUPS]) {
        const recs = list.filter(t => t.pc === gid || (!D.groups[t.pc] && t.c[0] === gid));
        if (!recs.length) continue;
        const sec = list.filter(t => t.pc !== gid && t.c.includes(gid)).length;
        h += `<details ${terms.length || only || p.rec ? 'open' : ''}><summary><b>${esc(D.groups[gid])}</b> <span class="tiny">${recs.length} facts${sec ? `, ${sec} more touch this area` : ''}${recs.some(r => r.f) ? ` · ⚑ ${recs.filter(r => r.f).length}` : ''}</span></summary>
          <div style="margin:.5rem 0 .8rem">${recs.map(t => recordHtml(t, terms, { cats: true })).join('')}</div></details>`;
      }
      document.getElementById('st-areas').innerHTML = h || '<p class="empty">No facts match.</p>';
      setParams({ q, flagged: only ? 1 : '' });
    };
    document.getElementById('st-q').oninput = drawAreas; document.getElementById('st-fl').onchange = drawAreas;
    drawAreas();

    const stats = (STATS_BY_STATE[st] || []);
    const main = stats.filter(x => !/:/.test(x.pop) && x.pop.toLowerCase().includes('statewide') || st === 'NY' && !/[A-Z]{4,}/.test(x.pop));
    const rows = (main.length ? main : stats).slice(0, 400);
    document.getElementById('st-stats').innerHTML = `<div class="tablewrap" style="max-height:420px"><table><thead><tr><th>Measure</th><th class="num">Value</th><th>Period</th><th>Population</th><th>Source</th></tr></thead><tbody>
      ${rows.map(x => `<tr><td>${esc(x.def || x.m)}</td><td class="num">${fmt(x.v, x.u)}<span class="rank">${esc(x.u)}</span></td><td>${esc(x.p)}</td><td class="tiny">${esc(x.pop)}</td><td class="tiny">${srcShort(x.src)} ${infoBtn(x.src, st + ' · ' + (x.def || x.m))}</td></tr>`).join('')}
      </tbody></table></div>${stats.length > rows.length ? `<p class="tiny">Showing ${rows.length} statewide rows of ${stats.length}; subgroup rows are in ${esc(S.file)}.</p>` : ''}`;

    const cov = D.coverage[st];
    let ch = `<div class="tablewrap"><table><thead><tr><th>Policy area</th><th>Tier 1</th><th>Tier 2</th><th>Still missing (Tier 1 and 2)</th></tr></thead><tbody>`;
    for (const gid of [...FOUND_GROUPS, ...TOPIC_GROUPS]) {
      const c1 = coverage(st, q => q.g === gid && q.tier === 1), c2 = coverage(st, q => q.g === gid && q.tier === 2);
      const miss = D.questions.filter(q => q.g === gid && (q.tier === 1 || q.tier === 2) && cov && ['N', 'P'].includes(cov.codes[QIDX[q.id]]));
      ch += `<tr><td><a href="#/explore?cat=${gid}&scope=${st}">${esc(D.groups[gid])}</a></td><td style="min-width:110px">${c1.total ? covBar(c1, 'Tier 1') + `<span class="tiny">${c1.F}/${c1.total} found, ${c1.P} partial</span>` : '<span class="tiny">none in tier</span>'}</td>
        <td style="min-width:110px">${c2.total ? covBar(c2, 'Tier 2') + `<span class="tiny">${c2.F}/${c2.total} found, ${c2.P} partial</span>` : '<span class="tiny">none in tier</span>'}</td>
        <td class="tiny">${miss.filter(q => cov.codes[QIDX[q.id]] === 'N').map(q => `<b>${esc(q.subj)}</b> (T${q.tier}, not found)${cov.rem[q.id] ? ': ' + esc(cov.rem[q.id]) : ''}`).join('<br>')}
        ${miss.some(q => cov.codes[QIDX[q.id]] === 'P') ? `<details><summary>${miss.filter(q => cov.codes[QIDX[q.id]] === 'P').length} partial</summary>${miss.filter(q => cov.codes[QIDX[q.id]] === 'P').map(q => `<b>${esc(q.subj)}</b> (T${q.tier})${cov.rem[q.id] ? ': ' + esc(cov.rem[q.id]) : ''}`).join('<br>')}</details>` : ''}</td></tr>`;
    }
    document.getElementById('st-cov').innerHTML = ch + '</tbody></table></div>';

    document.getElementById('csv-state').onclick = () => {
      const rows = [['state', 'record_id', 'policy_area', 'title', 'summary', 'period', 'verification', 'flag', 'flag_reason', 'date_checked', 'source_title', 'source_url']];
      for (const t of topics) { const s = t.src[0] ? D.sources[t.src[0][0]] : {}; rows.push([st, t.id, D.groups[t.pc] || '', t.t, t.x, t.p, t.v, t.f ? t.f.k : '', t.f ? t.f.r : '', t.d, s.t, s.u]); }
      download(`${st}_facts_${D.meta.built.slice(0, 10)}.csv`, rows);
    };
    if (p.rec) setTimeout(() => { const el = document.getElementById('rec-' + p.rec); if (el) { el.scrollIntoView({ block: 'center' }); el.style.outline = '2px solid var(--accent)'; } }, 30);
  }

  // ---- Explore by policy area (curated categories first)
  function scopeStates(scope) {
    if (!scope || scope === 'all') return PROFILED;
    if (scope === 'set') return SEL.filter(s => D.states[s]);
    if (scope.startsWith('group:')) { const g = [...PRESETS, ...GROUPS].find(g => g.name === scope.slice(6)); return g ? g.states.filter(s => D.states[s]) : PROFILED; }
    return D.states[scope] ? [scope] : PROFILED;
  }
  function scopeSelect(id, val) {
    return `<select id="${id}"><option value="all">All profiled states</option><option value="set">Comparison set (${SEL.length})</option>
      <optgroup label="Groups">${[...PRESETS, ...GROUPS].map(g => `<option value="group:${esc(g.name)}">${esc(g.name)}</option>`).join('')}</optgroup>
      <optgroup label="One state">${PROFILED.map(s => `<option value="${s}">${esc(NAME(s))}</option>`).join('')}</optgroup></select>`.replace(`value="${esc(val)}"`, `value="${esc(val)}" selected`);
  }
  function viewExplore() {
    const p = params();
    const cat = p.cat || 'T06';
    const qsel = p.qid || '';
    const scope = p.scope || 'all';
    const states = scopeStates(scope);
    const terms = termsOf(p.q);
    const inScope = D.topics.filter(t => states.includes(t.s));
    const countCat = g => inScope.filter(t => t.c.includes(g)).length;
    const catBtn = g => `<button class="${g === cat ? 'on' : ''}" data-cat="${g}"><span>${esc(D.groups[g])}</span><span class="n">${countCat(g)}</span></button>`;
    const qs = D.questions.filter(q => q.g === cat && q.tier && q.tier <= 3);
    const qCount = id => inScope.filter(t => t.q.includes(id)).length;
    let html = `<h1>Explore by policy area</h1>
      <p class="lede">Start from the project's curated policy areas and research questions, then narrow with keywords. Questions map straight to the records researchers tagged, so results are cleaner than open text search.</p>
      <div class="grid two"><div class="panel"><div class="row"><label class="tiny">States ${scopeSelect('ex-scope', scope)}</label></div>
      <div class="catlist"><div class="hdr">Topics</div>${TOPIC_GROUPS.map(catBtn).join('')}<div class="hdr">Foundations</div>${FOUND_GROUPS.map(catBtn).join('')}</div></div>
      <div><h2 style="margin-top:0">${esc(D.groups[cat])} <span class="tiny">${countCat(cat)} facts across ${states.length} states</span></h2>
      <div class="tiny">Research questions in this area (tier shown; number = facts tagged):</div>
      <div class="kwchips">${qs.map(q => `<button class="${q.id === qsel ? 'on' : ''}" data-qid="${q.id}" title="${esc(q.id)}">${esc(q.subj)} <span class="tiny">T${q.tier} · ${qCount(q.id)}</span></button>`).join('')}</div>
      <div class="row"><input type="search" id="ex-q" placeholder="Keyword within ${esc(D.groups[cat])} (e.g. guidance, literacy)" value="${esc(p.q || '')}" style="min-width:22rem">
      <label class="tiny"><input type="checkbox" id="ex-fl" ${p.flagged ? 'checked' : ''}> Only flagged</label>
      <label class="tiny"><input type="checkbox" id="ex-cols" ${p.cols ? 'checked' : ''}> Side by side</label>
      <span class="spacer"></span><button id="ex-csv">Export CSV</button></div>
      <div id="ex-res" style="margin-top:.8rem"></div></div></div>`;
    app.innerHTML = html;
    const res = document.getElementById('ex-res');
    const recs = inScope.filter(t => t.c.includes(cat) && (!qsel || t.q.includes(qsel)) && (!p.flagged || t.f) && (!terms.length || matchAll(t.t + ' ' + t.x, terms)));
    const stats = D.stats.filter(x => states.includes(x.s) && x.c.includes(cat) && (!qsel || false) && terms.length && matchAll((x.def || '') + ' ' + x.m, terms));
    const by = byState(recs);
    let h = '';
    if (qsel) {
      const q = QBY[qsel];
      h += `<div class="panel" style="margin-bottom:.8rem"><b>${esc(q.subj)}</b> <span class="tiny">${esc(q.id)} · Tier ${q.tier}</span>
        <div class="tablewrap" style="margin-top:.5rem"><table><thead><tr><th>State</th><th>Status</th><th>Still missing</th></tr></thead><tbody>
        ${states.map(s => { const c = D.coverage[s]; const k = c ? c.codes[QIDX[qsel]] : '?'; const lab = { F: 'Found', P: 'Partial', N: 'Not found', '-': 'Not researched', A: 'Confirmed absent', X: 'Not applicable' }[k] || '—';
          return `<tr><td>${esc(NAME(s))}</td><td>${lab}</td><td class="tiny">${esc(c && c.rem[qsel] || '')}</td></tr>`; }).join('')}</tbody></table></div></div>`;
    }
    if (p.cols) {
      h += `<div class="columns">${states.map(s => `<div><h3><a href="#/state/${s}">${esc(NAME(s))}</a> <span class="tiny">${(by[s] || []).length}</span></h3>${(by[s] || []).map(t => recordHtml(t, terms)).join('') || '<p class="empty">Nothing recorded.</p>'}</div>`).join('')}</div>`;
    } else {
      h += states.filter(s => by[s]).map(s => `<h3><a href="#/state/${s}">${esc(NAME(s))}</a> <span class="tiny">${by[s].length} facts</span></h3>${by[s].map(t => recordHtml(t, terms)).join('')}`).join('');
      const none = states.filter(s => !by[s]);
      if (none.length) h += `<p class="tiny">Nothing recorded in this area for: ${none.map(NAME).join(', ')}.</p>`;
    }
    if (stats.length) h += `<h3>Matching state statistics</h3><div class="tablewrap"><table><tbody>${stats.slice(0, 60).map(x => `<tr><td>${esc(x.s)}</td><td>${hl(x.def || x.m, terms)}</td><td class="num">${fmt(x.v, x.u)}</td><td>${esc(x.p)}</td><td class="tiny">${srcShort(x.src)} ${infoBtn(x.src, x.s + ' · ' + (x.def || x.m))}</td></tr>`).join('')}</tbody></table></div>`;
    res.innerHTML = h || '<p class="empty">No facts match. Try clearing the keyword or choosing another question.</p>';

    const go = (patch) => { setParams({ ...p, ...patch }, '#/explore'); route(); };
    app.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => go({ cat: b.dataset.cat, qid: '' }));
    app.querySelectorAll('[data-qid]').forEach(b => b.onclick = () => go({ qid: b.dataset.qid === qsel ? '' : b.dataset.qid }));
    document.getElementById('ex-scope').onchange = e => go({ scope: e.target.value });
    let timer; document.getElementById('ex-q').oninput = e => { clearTimeout(timer); timer = setTimeout(() => { go({ q: e.target.value }); const i = document.getElementById('ex-q'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 300); };
    document.getElementById('ex-fl').onchange = e => go({ flagged: e.target.checked ? 1 : '' });
    document.getElementById('ex-cols').onchange = e => go({ cols: e.target.checked ? 1 : '' });
    document.getElementById('ex-csv').onclick = () => {
      const rows = [['state', 'record_id', 'policy_area', 'question', 'title', 'summary', 'period', 'verification', 'flag', 'flag_reason', 'date_checked', 'source_title', 'source_url']];
      recs.forEach(t => { const s = t.src[0] ? D.sources[t.src[0][0]] : {}; rows.push([t.s, t.id, D.groups[cat], qsel ? QBY[qsel].subj : '', t.t, t.x, t.p, t.v, t.f ? t.f.k : '', t.f ? t.f.r : '', t.d, s.t, s.u]); });
      download(`${cat}_${(D.groups[cat] || '').replace(/\W+/g, '_')}.csv`, rows);
    };
  }

  // ---- Compare
  function viewCompare() {
    const p = params();
    const area = p.area || 'key';
    const ids = SEL.length ? SEL : [];
    const metrics = area === 'key' ? KEY_METRICS.concat(['pupil_teacher_ratio', 'english_learner_share', 'frl_eligible_share', 'household_broadband_subscription', 'public_enrollment_projected_change'])
      : area === 'all' ? Object.keys(D.national) : Object.keys(D.national).filter(m => D.national[m].area === area);
    let html = `<h1>Compare states</h1>
      <p class="lede">Pick states for the comparison set (they stay in this browser), or load a group. Save any set as a named group. Groups live in this browser only for now; they can move to account sign-in later.</p>
      <div class="panel"><div class="row"><select id="cmp-add"><option value="">+ Add a state…</option>
        <optgroup label="Profiled">${PROFILED.filter(s => !ids.includes(s)).map(s => `<option value="${s}">${esc(NAME(s))}</option>`).join('')}</optgroup>
        <optgroup label="National measures only">${ALL.filter(s => !D.states[s] && !ids.includes(s)).map(s => `<option value="${s}">${esc(NAME(s))}</option>`).join('')}</optgroup></select>
        <span class="spacer"></span>
        <input type="text" id="grp-name" placeholder="Group name"><button id="grp-save" ${ids.length ? '' : 'disabled'}>Save as group</button></div>
        <div class="row" style="margin-top:.6rem"><span class="tiny">Groups:</span>
        ${PRESETS.map(g => `<button class="chip" data-load="${esc(g.name)}">${esc(g.name)} <span class="tiny">${g.states.length}</span></button>`).join('')}
        ${GROUPS.map(g => `<span class="chip"><button class="link" data-load="${esc(g.name)}">${esc(g.name)}</button> <span class="tiny">${g.states.length}</span><button data-del="${esc(g.name)}" aria-label="Delete group ${esc(g.name)}">×</button></span>`).join('')}
        ${GROUPS.length ? '' : '<span class="tiny">No saved groups yet.</span>'}</div></div>`;
    if (!ids.length) { app.innerHTML = html + '<p class="empty">Add states or load a group to start comparing.</p>'; wireCompare(p); return; }
    const areaOpts = [['key', 'Key measures'], ['F02', D.groups.F02], ['F03', D.groups.F03], ['F04', D.groups.F04], ['F05', D.groups.F05], ['F06', D.groups.F06], ['all', 'All national measures']];
    html += `<h2>National measures</h2><div class="row"><select id="cmp-area">${areaOpts.map(([v, l]) => `<option value="${v}" ${v === area ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>
      <span class="tiny">Latest period per measure. Small text = national rank of 50. Left bar marks the highest (blue) and lowest (gray) in this set.</span><span class="spacer"></span><button id="cmp-csv">Export CSV</button></div>
      <div class="tablewrap" style="margin-top:.5rem"><table><thead><tr><th>Measure</th><th>Period</th>${ids.map(s => `<th class="num"><a href="#/state/${s}">${esc(s)}</a></th>`).join('')}<th class="num">U.S.</th></tr></thead><tbody>`;
    const csv = [['measure', 'unit', 'period', ...ids, 'US', 'source']];
    for (const m of metrics) {
      const M = D.national[m]; if (!M) continue;
      const period = M.order.slice().reverse().find(pp => ids.some(s => (M.periods[pp] || {})[s] != null)) || M.order[M.order.length - 1];
      const vals = ids.map(s => (M.periods[period] || {})[s]);
      const nums = vals.filter(v => typeof v === 'number');
      const hi = M.lower_better ? Math.min(...nums) : Math.max(...nums), lo = M.lower_better ? Math.max(...nums) : Math.min(...nums);
      html += `<tr><td><a href="#/national?m=${m}">${esc(M.label)}</a>${infoBtn(natRefs(M), M.label)}</td><td class="tiny">${esc(period)}</td>${ids.map((s, i) => { const v = vals[i]; const r = v != null && m !== 'current_spending_per_pupil_rank' ? metricRank(m, s, period) : null;
        return `<td class="num ${nums.length > 1 && v === hi ? 'hi' : ''} ${nums.length > 1 && v === lo ? 'lo' : ''}">${fmt(v, M.unit)}${r ? `<span class="rank">${ord(r.r)}</span>` : ''}</td>`; }).join('')}
        <td class="num">${fmt((M.periods[period] || {}).US, M.unit)}</td></tr>`;
      const s0 = M.src[0] ? D.sources[M.src[0][0]] : {};
      csv.push([M.label, M.unit, period, ...vals, (M.periods[period] || {}).US, s0.u || '']);
    }
    html += '</tbody></table></div>';
    // policy area side by side
    const cat = p.cat || 'T06';
    html += `<h2>Policy area side by side</h2><div class="row"><select id="cmp-cat">${[...TOPIC_GROUPS, ...FOUND_GROUPS].map(g => `<option value="${g}" ${g === cat ? 'selected' : ''}>${esc(D.groups[g])}</option>`).join('')}</select>
      <a href="#/explore?cat=${cat}&scope=set&cols=1">Open in Explore with keywords →</a></div>
      <div class="columns" style="margin-top:.6rem">${ids.map(s => { const recs = (TOPICS_BY_STATE[s] || []).filter(t => t.c.includes(cat));
        return `<div><h3><a href="#/state/${s}">${esc(NAME(s))}</a> <span class="tiny">${D.states[s] ? recs.length + ' facts' : 'no profile'}</span></h3>${recs.map(t => `<div class="rec ${t.f ? 'flagged' : ''} ${t.f && t.f.k === 'Out of date' ? 'ood' : ''}"><h4><a href="#/state/${s}?rec=${t.id}">${esc(t.t)}</a>${infoBtn(t.src, s + ' · ' + t.t)}<button class="flagit" type="button" data-rec="${esc(t.id)}" title="Flag an issue with this fact">⚐</button></h4>${t.f ? flagHtml(t.f, false) : ''}<p class="tiny">${esc(t.x.length > 320 ? t.x.slice(0, 320) + '…' : t.x)}</p></div>`).join('') || '<p class="empty">Nothing recorded.</p>'}</div>`; }).join('')}</div>`;
    // coverage
    html += `<h2>Research coverage (Tiers 1 and 2)</h2>${covLegend}<div class="tablewrap" style="margin-top:.4rem"><table><thead><tr><th>Policy area</th>${ids.map(s => `<th>${esc(s)}</th>`).join('')}</tr></thead><tbody>
      ${[...FOUND_GROUPS, ...TOPIC_GROUPS].map(g => `<tr><td>${esc(D.groups[g])}</td>${ids.map(s => { const c = coverage(s, q => q.g === g && (q.tier === 1 || q.tier === 2)); return `<td style="min-width:80px">${D.states[s] ? covBar(c, D.groups[g]) + `<span class="tiny">${c.F}/${c.total}</span>` : '<span class="tiny">—</span>'}</td>`; }).join('')}</tr>`).join('')}
      </tbody></table></div>`;
    app.innerHTML = html;
    wireCompare(p);
    document.getElementById('cmp-area').onchange = e => { setParams({ ...p, area: e.target.value }, '#/compare'); route(); };
    document.getElementById('cmp-cat').onchange = e => { setParams({ ...p, cat: e.target.value }, '#/compare'); route(); };
    document.getElementById('cmp-csv').onclick = () => download(`compare_${ids.join('-')}.csv`, csv);
  }
  function wireCompare() {
    document.getElementById('cmp-add').onchange = async e => { if (e.target.value) { await setSel([...SEL, e.target.value]); route(); } };
    document.getElementById('grp-save').onclick = async () => {
      const n = document.getElementById('grp-name').value.trim(); if (!n) { document.getElementById('grp-name').focus(); return; }
      GROUPS = await Store.saveGroup(n, SEL); route();
    };
    app.querySelectorAll('[data-load]').forEach(b => b.onclick = async () => { const g = [...PRESETS, ...GROUPS].find(g => g.name === b.dataset.load); if (g) { await setSel(g.states); route(); } });
    app.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { GROUPS = await Store.deleteGroup(b.dataset.del); route(); });
  }

  // ---- National view (ranked bars, one series; selected states highlighted)
  function viewNational() {
    const p = params();
    const m = p.m || 'current_expenditure_per_pupil';
    const M = D.national[m];
    const period = p.period && M.periods[p.period] ? p.period : M.order[M.order.length - 1];
    const hlSet = new Set([...(p.hl ? p.hl.split(',') : []), ...SEL]);
    const vals = Object.entries(M.periods[period] || {}).filter(([s, v]) => s !== 'US' && typeof v === 'number');
    vals.sort((a, b) => b[1] - a[1]);
    const us = (M.periods[period] || {}).US;
    const areas = ['F02', 'F03', 'F04', 'F05', 'F06'];
    let html = `<h1>National view</h1><p class="lede">One measure across all states from the national backbone (comparable definitions). States in your comparison set are highlighted. Profiled states are marked •.</p>
      <div class="row"><select id="nm">${areas.map(a => `<optgroup label="${esc(D.groups[a])}">${Object.keys(D.national).filter(k => D.national[k].area === a).map(k => `<option value="${k}" ${k === m ? 'selected' : ''}>${esc(D.national[k].label)}</option>`).join('')}</optgroup>`).join('')}</select>
      <select id="np">${M.order.map(pp => `<option ${pp === period ? 'selected' : ''}>${esc(pp)}</option>`).join('')}</select>
      <span class="spacer"></span><button id="ntab">Show table</button><button id="ncsv">Export CSV</button></div>
      <p class="tiny">${esc(M.def)}. ${esc(M.cmp)} Unit: ${esc(M.unit)}. Source: ${srcShort(natRefs(M))} ${infoBtn(natRefs(M), M.label)}</p>
      <div class="legend"><span><i style="background:var(--sel)"></i>Comparison set</span><span><i style="background:var(--other)"></i>Other states</span>${us != null ? '<span>│ U.S. value</span>' : ''}</div>
      <div class="chart" id="nchart"></div><div id="ntable" hidden></div>`;
    app.innerHTML = html;
    // chart
    const W = 900, rowH = 17, top = 22, left = 150, right = 90, H = top + vals.length * rowH + 8;
    const max = Math.max(...vals.map(v => v[1]), us || 0), min = Math.min(0, ...vals.map(v => v[1]));
    const x = v => left + (v - min) / (max - min || 1) * (W - left - right);
    let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(M.label)} by state, ${esc(period)}">`;
    const step = (() => { const raw = (max - min) / 4, mag = Math.pow(10, Math.floor(Math.log10(raw || 1))); return [1, 2, 2.5, 5, 10].map(k => k * mag).find(k => k >= raw); })();
    for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) { svg += `<line x1="${x(v)}" x2="${x(v)}" y1="${top - 6}" y2="${H - 6}" stroke="var(--line)" stroke-width="1"/><text x="${x(v)}" y="${top - 10}" text-anchor="middle">${fmt(v, M.unit)}</text>`; }
    vals.forEach(([s, v], i) => {
      const y = top + i * rowH, on = hlSet.has(s);
      svg += `<g data-s="${s}" data-v="${v}" data-i="${i}"><rect x="0" y="${y}" width="${W}" height="${rowH}" fill="transparent"/>
        <text x="${left - 8}" y="${y + 12}" text-anchor="end" class="${on ? 'lbl-sel' : ''}">${esc(NAME(s))}${D.states[s] ? ' •' : ''}</text>
        <rect x="${x(Math.min(0, v))}" y="${y + 3}" width="${Math.max(1, Math.abs(x(v) - x(0)))}" height="${rowH - 6}" rx="2" fill="var(${on ? '--sel' : '--other'})"/>
        <text x="${x(v) + 5}" y="${y + 12}" class="${on ? 'lbl-sel' : ''}">${on ? fmt(v, M.unit) : ''}</text></g>`;
    });
    if (us != null) svg += `<line x1="${x(us)}" x2="${x(us)}" y1="${top - 4}" y2="${H - 6}" stroke="var(--ref)" stroke-width="1.5" stroke-dasharray="4 3"/><text x="${x(us) + 4}" y="${H - 8}" style="fill:var(--text)">U.S. ${fmt(us, M.unit)}</text>`;
    svg += '</svg>';
    const ch = document.getElementById('nchart'); ch.innerHTML = svg;
    ch.querySelectorAll('g[data-s]').forEach(g => {
      g.addEventListener('mousemove', e => { const s = g.dataset.s; const r = metricRank(m, s, period);
        showTip(e, `<b>${esc(NAME(s))}</b><br>${fmt(+g.dataset.v, M.unit)} · ${esc(period)}${r && s !== 'DC' ? `<br>Rank ${ord(r.r)} of ${r.of}` : ''}${us != null ? `<br>U.S. ${fmt(us, M.unit)}` : ''}<br><span class="tiny">Click to open state</span>`); });
      g.addEventListener('mouseleave', hideTip);
      g.style.cursor = 'pointer'; g.addEventListener('click', () => { hideTip(); location.hash = '#/state/' + g.dataset.s; });
    });
    const tbl = document.getElementById('ntable');
    tbl.innerHTML = `<div class="tablewrap"><table><thead><tr><th>#</th><th>State</th><th class="num">${esc(M.label)}</th></tr></thead><tbody>${vals.map(([s, v], i) => `<tr><td>${i + 1}</td><td><a href="#/state/${s}">${esc(NAME(s))}</a></td><td class="num">${fmt(v, M.unit)}</td></tr>`).join('')}${us != null ? `<tr><td></td><td>United States</td><td class="num">${fmt(us, M.unit)}</td></tr>` : ''}</tbody></table></div>`;
    document.getElementById('ntab').onclick = e => { const h = tbl.hidden; tbl.hidden = !h; ch.hidden = h; e.target.textContent = h ? 'Show chart' : 'Show table'; };
    document.getElementById('nm').onchange = e => { setParams({ m: e.target.value }, '#/national'); route(); };
    document.getElementById('np').onchange = e => { setParams({ m, period: e.target.value }, '#/national'); route(); };
    document.getElementById('ncsv').onclick = () => download(`${m}_${period}.csv`, [['state', 'value', 'unit', 'period'], ...vals.map(([s, v]) => [s, v, M.unit, period]), ['US', us, M.unit, period]]);
  }

  // ---- Watch list and flags
  function viewWatch() {
    const p = params();
    const st = p.st || '';
    const kind = p.kind || '';
    const states = st === 'set' ? SEL : st ? [st] : null;
    const inS = s => !states || states.some(x => s.split(/[\s,/()]+/).includes(x));
    const w = D.watch.filter(x => inS(x.s));
    const terms = termsOf(p.q);
    const fl = D.flags.filter(f => f.id && (!states || states.includes(f.id.slice(0, 2))) && (!kind || f.k === kind) && (!terms.length || matchAll(f.title + ' ' + f.r, terms)));
    let html = `<h1>Watch list</h1><p class="lede">Dated check-ups come from the owner's follow-up list (${esc(D.meta.inputs.follow_up)}). Flags are the facts the team marked out of date or possibly inaccurate; they stay visible so nobody quotes them without rechecking.</p>
      <div class="row"><select id="w-st"><option value="">All states</option><option value="set" ${st === 'set' ? 'selected' : ''}>Comparison set (${SEL.length})</option>${PROFILED.map(s => `<option value="${s}" ${s === st ? 'selected' : ''}>${esc(NAME(s))}</option>`).join('')}</select></div>
      <h2>Dated check-ups (${w.length})</h2><div class="tablewrap" style="max-height:480px"><table><thead><tr><th>When</th><th>State</th><th>What to check</th><th>Recorded in</th></tr></thead><tbody>
      ${w.map(x => `<tr><td style="white-space:nowrap">${esc(x.when)}</td><td>${esc(x.s)}</td><td>${mdInline(x.what)}</td><td class="tiny">${mdInline(x.where)} ${infoBtn(refsOfRecords(recIdsIn(x.where + ' ' + x.what)), x.s + ' · ' + x.when)}</td></tr>`).join('') || '<tr><td colspan="4" class="empty">None.</td></tr>'}</tbody></table></div>
      <h2>Open reviews that need a person</h2><ul>${D.reviews.map(r => `<li><b>${esc(r.s)}</b> ${esc(r.what)} <span class="tiny">${esc(r.status)}</span></li>`).join('')}</ul>
      <h2>Cross-state items</h2><ul>${D.cross.map(c => `<li><b>${esc(c.t)}</b> ${esc(c.x)}</li>`).join('')}</ul>
      <h2>Review flags</h2><p>The ${D.flags.length} ⚑ review flags, with the reason for each, are in <a href="#/issues?tab=project&type=Review+flag${st && st !== 'set' ? '&st=' + st : ''}">Issues › Project review list</a>, where you can filter by state and policy area.</p>`;
    app.innerHTML = html;
    const go = patch => { setParams({ ...p, ...patch }, '#/watch'); route(); };
    document.getElementById('w-st').onchange = e => go({ st: e.target.value });
  }

  // ---- Coverage and status
  function viewStatus() {
    let html = `<h1>Coverage and approval status</h1><p class="lede">Where each profile stands. Approval here means the owner approved the profile at the Tier 1 and Tier 2 review standard; no state is approved for publication yet.</p>
      ${covLegend}<div class="tablewrap" style="margin-top:.5rem"><table><thead><tr><th>State</th><th>Approved</th><th>Tier 1</th><th>Tier 2</th><th class="num">⚑ Out of date</th><th class="num">⚑ Potential inaccuracy</th><th>Last checked</th><th>Data file</th><th>Tier 1 gaps</th></tr></thead><tbody>`;
    for (const st of PROFILED) {
      const S = D.states[st]; const c1 = coverage(st, q => q.tier === 1), c2 = coverage(st, q => q.tier === 2); const fl = stateFlags(st).filter(f => f.id);
      html += `<tr><td><a href="#/state/${st}">${esc(S.name)}</a></td><td>${esc(S.approval ? S.approval.approved : 'pending')}</td>
        <td style="min-width:120px">${covBar(c1, 'Tier 1')}<span class="tiny">${c1.F} found · ${c1.P} partial · ${c1.N} not found</span></td>
        <td style="min-width:120px">${covBar(c2, 'Tier 2')}<span class="tiny">${c2.F} · ${c2.P} · ${c2.N}</span></td>
        <td class="num">${fl.filter(f => f.k === 'Out of date').length}</td><td class="num">${fl.filter(f => f.k !== 'Out of date').length}</td>
        <td>${esc(S.last_checked || '')}</td><td class="tiny">${esc(S.file)}</td><td class="tiny">${esc(S.approval ? S.approval.tier1_gaps : '')}</td></tr>`;
    }
    html += `</tbody></table></div><p class="tiny">Not yet profiled (national measures only): ${ALL.filter(s => !D.states[s]).map(s => `<a href="#/state/${s}">${s}</a>`).join(', ')}.</p>`;
    // heat table: share of Tier 1-2 questions found or partial, by policy area
    const groupsAll = [...FOUND_GROUPS, ...TOPIC_GROUPS];
    const shade = v => v == null ? 'var(--notres)' : `color-mix(in srgb, var(--found) ${Math.round(15 + v * 75)}%, var(--surface))`;
    html += `<h2>Tier 1–2 coverage by policy area</h2><p class="tiny">Cell = share of Tier 1 and 2 questions with at least a partial answer. Darker = more covered. Hover a column header for the area name.</p>
      <div class="tablewrap"><table class="heat"><thead><tr><th>State</th>${groupsAll.map(g => `<th title="${esc(D.groups[g])}">${g}</th>`).join('')}</tr></thead><tbody>
      ${PROFILED.map(st => `<tr><td style="text-align:left"><a href="#/state/${st}">${st}</a></td>${groupsAll.map(g => { const c = coverage(st, q => q.g === g && (q.tier === 1 || q.tier === 2)); const v = c.total ? (c.F + c.P) / c.total : null;
        return `<td style="background:${shade(v)};color:${v != null && v > .6 ? '#fff' : 'var(--text)'}" title="${esc(D.groups[g])}: ${c.F} found, ${c.P} partial, ${c.N} not found of ${c.total}">${v == null ? '' : Math.round(v * 100)}</td>`; }).join('')}</tr>`).join('')}
      </tbody></table></div><p class="tiny">${groupsAll.map(g => `${g} ${esc(D.groups[g])}`).join(' · ')}</p>`;
    app.innerHTML = html;
  }

  // ---- Free-text search (secondary; points back to curated areas)
  function viewSearch() {
    const q = params().q || '';
    const terms = termsOf(q);
    document.getElementById('qs-input').value = q;
    if (!terms.length) { app.innerHTML = '<h1>Search</h1><p class="empty">Type a word or phrase in the search box. Use quotes for an exact phrase.</p>'; return; }
    const hints = new Set(); const lq = q.toLowerCase();
    Object.entries(CATEGORY_HINTS).forEach(([k, gs]) => { if (termRe(k).test(lq)) gs.forEach(g => hints.add(g)); });
    const recs = D.topics.filter(t => matchAll(t.t + ' ' + t.x, terms));
    const catCounts = {}; recs.forEach(t => catCounts[t.pc] = (catCounts[t.pc] || 0) + 1);
    const topCats = [...new Set([...hints, ...Object.entries(catCounts).sort((a, b) => b[1] - a[1]).slice(0, 4).map(e => e[0])])].filter(g => D.groups[g]);
    const orgs = D.orgs.filter(o => matchAll(o.n + ' ' + (o.type || '') + ' ' + (o.terr || ''), terms)).slice(0, 30);
    const watch = D.watch.filter(w => matchAll(w.what, terms));
    const stats = D.stats.filter(x => matchAll((x.def || '') + ' ' + x.m, terms)).slice(0, 50);
    const by = byState(recs);
    let html = `<h1>Search: “${esc(q)}”</h1>
      <div class="notice">Cleaner results usually come from a policy area. Suggested: ${topCats.map(g => `<a href="#/explore?cat=${g}&q=${encodeURIComponent(hints.has(g) ? '' : q)}">${esc(D.groups[g])}</a>${catCounts[g] ? ` (${catCounts[g]})` : ''}`).join(' · ') || 'none'}</div>
      <p class="tiny">${recs.length} facts · ${watch.length} watch items · ${stats.length} statistics · ${orgs.length} organizations</p>`;
    if (watch.length) html += `<h2>Watch items</h2><ul>${watch.map(w => `<li><b>${esc(w.when)} · ${esc(w.s)}</b> ${hl(w.what, terms)}</li>`).join('')}</ul>`;
    html += `<h2>Facts</h2>` + (Object.keys(by).sort().map(s => `<details open><summary><b>${esc(NAME(s))}</b> <span class="tiny">${by[s].length}</span></summary>${by[s].map(t => recordHtml(t, terms, { cats: true })).join('')}</details>`).join('') || '<p class="empty">No facts match.</p>');
    if (stats.length) html += `<h2>State statistics</h2><div class="tablewrap"><table><tbody>${stats.map(x => `<tr><td>${esc(x.s)}</td><td>${hl(x.def || x.m, terms)}${infoBtn(x.src, x.s + ' · ' + (x.def || x.m))}</td><td class="num">${fmt(x.v, x.u)}</td><td>${esc(x.p)}</td></tr>`).join('')}</tbody></table></div>`;
    if (orgs.length) html += `<h2>Organizations</h2><ul>${orgs.map(o => `<li><a href="#/state/${o.s}">${esc(o.s)}</a> ${hl(o.n, terms)} <span class="tiny">${esc(o.type || '')}</span></li>`).join('')}</ul>`;
    app.innerHTML = html;
  }


  // ------------------------------------------------------------ source drawer ("more info")
  const drawer = document.getElementById('drawer'), scrim = document.getElementById('scrim');
  let drawerText = '', drawerItem = null, drawerOrigin = null;
  function openDrawer(title, sub, items) {
    // items: [{refs, label}] -> one entry per source, with the items that use it
    const agg = new Map();
    items.forEach(({ refs, label }) => refs.forEach(([i, loc]) => {
      const a = agg.get(i) || { locs: new Set(), uses: new Set() };
      if (loc) a.locs.add(loc); if (label) a.uses.add(label); agg.set(i, a);
    }));
    const list = [...agg.entries()].sort((a, b) => b[1].uses.size - a[1].uses.size);
    document.getElementById('drawer-title').textContent = title;
    document.getElementById('drawer-sub').textContent = sub.replace('{n}', list.length);
    document.getElementById('drawer-body').innerHTML = list.map(([i, a]) => {
      const s = D.sources[i] || {};
      const uses = [...a.uses];
      return `<div class="srcitem"><div class="pub">${esc(s.pub || '')}${s.role ? ' · ' + esc(s.role) : ''}</div>
        ${s.u ? `<a class="t" href="${esc(s.u)}" target="_blank" rel="noopener noreferrer">${esc(s.t || s.u)} ↗</a>` : `<b class="t">${esc(s.t || 'Source')}</b>`}
        ${a.locs.size ? `<div class="kv"><b>Where in the source:</b> ${[...a.locs].slice(0, 4).map(esc).join('; ')}</div>` : ''}
        <div class="kv"><b>Checked:</b> ${esc(s.d || 'n/a')}</div>
        ${s.lim ? `<div class="kv"><b>Limitation:</b> ${esc(s.lim)}</div>` : ''}
        ${uses.length > 1 || items.length > 1 ? `<div class="uses">Used by ${uses.length} item${uses.length === 1 ? '' : 's'}: ${uses.slice(0, 5).map(esc).join(' · ')}${uses.length > 5 ? ' …' : ''}</div>` : ''}</div>`;
    }).join('') || '<p class="empty">No sources are attached to what is on screen.</p>';
    drawerText = list.map(([i]) => { const s = D.sources[i] || {}; return [s.pub, s.t, s.u, s.d ? 'checked ' + s.d : ''].filter(Boolean).join(' — '); }).join('\n');
    drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false'); scrim.hidden = false;
    document.getElementById('drawer-close').focus();
  }
  function closeDrawer() { drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); scrim.hidden = true; }
  const readItem = el => ({ refs: JSON.parse(el.dataset.refs || '[]'), label: el.dataset.label || '' });
  document.addEventListener('click', e => {
    const b = e.target.closest('button.info');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const it = readItem(b);
    openDrawer('Where this came from', it.label + ' · {n} source(s)', [it]);
    drawerItem = it; drawerOrigin = b; document.getElementById('drawer-flag').hidden = false;
  }, true);
  document.getElementById('viewsrc').onclick = () => {
    const els = [...document.querySelectorAll('#app button.info')].filter(el => el.getClientRects().length);
    const items = els.map(readItem);
    const view = (document.querySelector('#app h1') || {}).textContent || 'this view';
    openDrawer('Sources in this view', `${view} · {n} sources behind ${items.length} items on screen (filters applied)`, items);
    drawerItem = null; drawerOrigin = null; document.getElementById('drawer-flag').hidden = false;
  };
  document.getElementById('drawer-close').onclick = closeDrawer; scrim.onclick = closeDrawer;
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDrawer(); });
  document.getElementById('drawer-copy').onclick = async e => {
    try { await navigator.clipboard.writeText(drawerText); e.target.textContent = 'Copied'; } catch (err) { e.target.textContent = 'Copy blocked'; }
    setTimeout(() => { e.target.textContent = 'Copy list'; }, 1500);
  };


  // ------------------------------------------------------------ flag an issue
  const issueDrawer = document.getElementById('issue-drawer');
  let issueCtx = null;
  function sectionOf(el) {
    let n = el;
    while (n && n !== app && n !== document.body) {
      if (n.tagName === 'DETAILS' && n.querySelector('summary')) return n.querySelector('summary').textContent.trim();
      let p = n.previousElementSibling;
      while (p) {
        if (/^H[23]$/.test(p.tagName)) return p.textContent.trim();
        const hs = p.querySelectorAll ? p.querySelectorAll('h2,h3') : [];
        if (hs.length) return hs[hs.length - 1].textContent.trim();
        p = p.previousElementSibling;
      }
      n = n.parentElement;
    }
    return '';
  }
  function captureContext(el, item) {
    const hash = location.hash || '#/';
    const path = hash.split('?')[0].replace(/^#/, '') || '/';
    const prm = params();
    const parts = path.split('/').filter(Boolean);
    const filters = {};
    if (prm.cat) filters['Policy area'] = D.groups[prm.cat] || prm.cat;
    if (prm.qid) filters['Research question'] = (QBY[prm.qid] || {}).subj ? `${QBY[prm.qid].subj} (${prm.qid})` : prm.qid;
    if (prm.q) filters['Keyword'] = prm.q;
    if (prm.scope) filters['States shown'] = prm.scope === 'set' ? 'Comparison set' : prm.scope.replace(/^group:/, 'Group: ');
    if (prm.flagged) filters['Only flagged'] = 'yes';
    if (prm.m && D.national[prm.m]) filters['Measure'] = D.national[prm.m].label + (prm.period ? ' · ' + prm.period : '');
    if (prm.area) filters['Measure set'] = prm.area;
    if (prm.st) filters['State filter'] = prm.st;
    if (prm.kind) filters['Flag kind'] = prm.kind;
    return {
      view: ((document.querySelector('#app h1') || {}).textContent || '').trim(),
      link: hash, state: parts[0] === 'state' ? (parts[1] || '').toUpperCase() : '',
      section: el ? sectionOf(el) : '',
      filters, comparison_set: SEL.slice(),
      item: item || null,
      data_built: D.meta.built,
    };
  }
  function itemFromRecord(id) {
    const t = TOPIC_BY_ID[id]; if (!t) return null;
    return { record_id: t.id, state: t.s, title: t.t, existing_flag: t.f ? t.f.k + ': ' + t.f.r : '',
      sources: t.src.map(([i]) => (D.sources[i] || {}).u).filter(Boolean).slice(0, 5) };
  }
  function ctxHtml(c) {
    const rows = [['View', c.view], ['Section', c.section], ['State', c.state ? NAME(c.state) : '']];
    if (c.item) { rows.push(['Item', (c.item.record_id ? c.item.record_id + ' · ' : '') + (c.item.title || '')]);
      if (c.item.existing_flag) rows.push(['Already flagged', c.item.existing_flag]);
      if (c.item.sources && c.item.sources.length) rows.push(['Sources', c.item.sources.join(' ')]); }
    Object.entries(c.filters || {}).forEach(([k, v]) => rows.push([k, v]));
    if (c.comparison_set && c.comparison_set.length) rows.push(['Comparison set', c.comparison_set.join(', ')]);
    rows.push(['Link back', c.link]);
    return '<dl>' + rows.filter(r => r[1]).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('') + '</dl>';
  }
  async function openIssueForm(ctx) {
    closeDrawer();
    issueCtx = ctx;
    const f = document.getElementById('issue-form');
    f.reset(); f.who.value = (await Store.getPref('who')) || '';
    if (ctx.item && ctx.item.existing_flag) f.type.value = /Out of date/.test(ctx.item.existing_flag) ? 'Out of date' : 'Possibly inaccurate';
    document.getElementById('issue-ctx').innerHTML = ctxHtml(ctx);
    document.getElementById('issue-msg').textContent = '';
    issueDrawer.classList.add('open'); issueDrawer.setAttribute('aria-hidden', 'false'); scrim.hidden = false;
    setTimeout(() => f.desc.focus(), 50);
  }
  function closeIssue() { issueDrawer.classList.remove('open'); issueDrawer.setAttribute('aria-hidden', 'true'); if (!drawer.classList.contains('open')) scrim.hidden = true; }
  document.getElementById('issue-close').onclick = closeIssue;
  document.getElementById('issue-cancel').onclick = closeIssue;
  document.getElementById('issue-form').onsubmit = async e => {
    e.preventDefault();
    const f = e.target;
    const who = f.who.value.trim(); await Store.setPref('who', who);
    await Store.addIssue({ type: f.type.value, priority: f.priority.value, description: f.desc.value.trim(), suggested_fix: f.fix.value.trim(), reported_by: who, context: issueCtx });
    await refreshIssueCount();
    document.getElementById('issue-msg').textContent = 'Saved. See the Issues tab.';
    setTimeout(closeIssue, 700);
    if ((location.hash || '').startsWith('#/issues')) route(true);
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('button.flagit');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    openIssueForm(captureContext(b, itemFromRecord(b.dataset.rec)));
  }, true);
  document.getElementById('flagpage').onclick = () => openIssueForm(captureContext(null, null));
  document.getElementById('drawer-flag').onclick = () => {
    const it = drawerItem;
    const item = it ? { title: it.label, sources: [...new Set(it.refs.map(([i]) => (D.sources[i] || {}).u).filter(Boolean))].slice(0, 5) } : { title: 'Sources in this view' };
    const rec = drawerOrigin && drawerOrigin.closest('.rec');
    const fromRec = rec && rec.id ? itemFromRecord(rec.id.replace(/^rec-/, '')) : null;
    openIssueForm(captureContext(drawerOrigin, fromRec || item));
  };
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeIssue(); });
  async function refreshIssueCount() {
    const n = (await Store.listIssues()).filter(i => i.status !== 'Resolved').length;
    document.getElementById('issue-count').textContent = n || '';
  }


  // ---- Project review list: fact flags, backbone flags, dated check-ups and open reviews in one filterable list
  function projectItems() {
    const items = [];
    D.flags.forEach(f => {
      if (f.id) { const t = TOPIC_BY_ID[f.id] || {};
        items.push({ type: 'Review flag', kind: f.k, st: [f.id.slice(0, 2)], cats: t.c || [], pc: t.pc, id: f.id, title: f.title, reason: f.r, when: t.d ? 'checked ' + t.d : '', refs: t.src || [], link: `#/state/${f.id.slice(0, 2)}?rec=${f.id}` }); }
      else items.push({ type: 'Review flag', kind: f.k, st: [f.s], cats: [], pc: '', id: f.scope || 'Backbone', title: f.title, reason: f.r, when: '', refs: [], link: `#/state/${f.s}` });
    });
    D.watch.forEach(w => { const ids = recIdsIn(w.where + ' ' + w.what); const cats = [...new Set(ids.flatMap(id => TOPIC_BY_ID[id].c))];
      items.push({ type: 'Dated check-up', kind: 'Check on or after date', st: w.s.split(/[\s,/()]+/).filter(x => /^[A-Z]{2}$/.test(x)), cats, pc: ids[0] ? TOPIC_BY_ID[ids[0]].pc : '', id: ids.join(', '), title: w.what, reason: 'Recorded in ' + w.where, when: w.when, refs: refsOfRecords(ids), link: ids[0] ? `#/state/${ids[0].slice(0, 2)}?rec=${ids[0]}` : '#/watch' }); });
    D.reviews.forEach(r => items.push({ type: 'Open review (needs a person)', kind: 'Review', st: [r.s], cats: [], pc: '', id: '', title: r.what, reason: r.status, when: '', refs: [], link: `#/state/${r.s}` }));
    return items;
  }
  function viewProjectList(p) {
    const st = p.st || '', cat = p.cat || '', type = p.type || '', kind = p.kind || '';
    const terms = termsOf(p.q);
    const all = projectItems();
    const states = st === 'set' ? SEL : st ? [st] : null;
    const list = all.filter(i => (!states || i.st.some(x => states.includes(x))) && (!cat || i.cats.includes(cat)) && (!type || i.type === type) && (!kind || i.kind === kind) &&
      (!terms.length || matchAll(i.title + ' ' + i.reason + ' ' + i.id, terms)));
    const count = k => all.filter(i => i.type === k).length;
    let h = `<p class="lede">Everything the team has already marked to recheck: ⚑ review flags on facts (with the reason), dated check-ups from the owner's follow-up list (${esc(D.meta.inputs.follow_up)}) and reviews that need a person. Filter by state and policy area.</p>
      <div class="row"><select id="pl-st"><option value="">All states</option><option value="set" ${st === 'set' ? 'selected' : ''}>Comparison set (${SEL.length})</option>${PROFILED.map(x => `<option value="${x}" ${x === st ? 'selected' : ''}>${esc(NAME(x))}</option>`).join('')}</select>
      <select id="pl-cat"><option value="">All policy areas</option><optgroup label="Topics">${TOPIC_GROUPS.map(g => `<option value="${g}" ${g === cat ? 'selected' : ''}>${esc(D.groups[g])}</option>`).join('')}</optgroup><optgroup label="Foundations">${FOUND_GROUPS.map(g => `<option value="${g}" ${g === cat ? 'selected' : ''}>${esc(D.groups[g])}</option>`).join('')}</optgroup></select>
      <select id="pl-type"><option value="">All kinds of item</option>${['Review flag', 'Dated check-up', 'Open review (needs a person)'].map(k => `<option ${k === type ? 'selected' : ''}>${k}</option>`).join('')}</select>
      <select id="pl-kind"><option value="">Any flag type</option>${['Out of date', 'Potential inaccuracy'].map(k => `<option ${k === kind ? 'selected' : ''}>${k}</option>`).join('')}</select>
      <input type="search" id="pl-q" placeholder="Keyword in item or reason…" value="${esc(p.q || '')}"><span class="spacer"></span>
      <button id="pl-copy">Copy for email</button><button id="pl-csv">Export CSV</button></div>
      <p class="tiny">${list.length} of ${all.length} items shown (${count('Review flag')} review flags, ${count('Dated check-up')} dated check-ups, ${count('Open review (needs a person)')} open reviews).</p>
      <div class="tablewrap" style="max-height:70vh"><table><thead><tr><th>State</th><th>Item</th><th>Type</th><th>Issue / reason for flagging</th><th>Policy area</th><th></th></tr></thead><tbody>
      ${list.slice(0, 600).map(i => `<tr><td>${esc(i.st.join(', '))}</td>
        <td><a href="${esc(i.link)}">${esc(i.id || 'Open')}</a> ${esc(i.title)}${i.when ? `<div class="tiny">${esc(i.when)}</div>` : ''}</td>
        <td>${i.type === 'Review flag' ? flagHtml({ k: i.kind, r: i.reason }, false) : `<span class="pill">${esc(i.type)}</span>`}</td>
        <td class="tiny">${esc(i.reason)}</td><td class="tiny">${esc(D.groups[i.pc] || (i.cats[0] ? D.groups[i.cats[0]] : ''))}</td>
        <td style="white-space:nowrap">${infoBtn(i.refs, (i.id ? i.id + ' · ' : '') + i.title)}${i.type === 'Review flag' && TOPIC_BY_ID[i.id] ? `<button class="flagit" type="button" data-rec="${esc(i.id)}" title="Add a note or new concern about this">⚐</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="6" class="empty">Nothing matches these filters.</td></tr>'}
      </tbody></table></div>${list.length > 600 ? `<p class="tiny">Showing the first 600; narrow the filters or export CSV for all ${list.length}.</p>` : ''}<p class="tiny" id="pl-msg"></p>`;
    return { html: h, list, wire: () => {
      const go = patch => { setParams({ ...p, ...patch }, '#/issues'); route(); };
      document.getElementById('pl-st').onchange = e => go({ st: e.target.value });
      document.getElementById('pl-cat').onchange = e => go({ cat: e.target.value });
      document.getElementById('pl-type').onchange = e => go({ type: e.target.value });
      document.getElementById('pl-kind').onchange = e => go({ kind: e.target.value });
      let timer; document.getElementById('pl-q').oninput = e => { clearTimeout(timer); timer = setTimeout(() => { go({ q: e.target.value }); const x = document.getElementById('pl-q'); x.focus(); x.setSelectionRange(x.value.length, x.value.length); }, 300); };
      document.getElementById('pl-csv').onclick = () => download(`project_review_list${st ? '_' + st : ''}${cat ? '_' + cat : ''}.csv`,
        [['state', 'item_id', 'item', 'type', 'flag_type', 'reason', 'policy_area', 'when', 'link_sources'], ...list.map(i => [i.st.join(' '), i.id, i.title, i.type, i.type === 'Review flag' ? i.kind : '', i.reason, D.groups[i.pc] || '', i.when, i.refs.map(([x]) => (D.sources[x] || {}).u).filter(Boolean).slice(0, 3).join(' ')])]);
      document.getElementById('pl-copy').onclick = async () => {
        const txt = list.map(i => `${i.st.join(', ')} · ${i.id ? i.id + ' · ' : ''}${i.title}\n${i.type}${i.type === 'Review flag' ? ' (' + i.kind + ')' : ''}: ${i.reason}${i.when ? '\nWhen: ' + i.when : ''}`).join('\n\n');
        const msg = document.getElementById('pl-msg');
        try { await navigator.clipboard.writeText(txt); msg.textContent = `Copied ${list.length} items.`; } catch (e) { msg.textContent = 'Copy was blocked by the browser; use Export CSV instead.'; }
      };
    } };
  }

  // ---- Issues to look at
  const ISSUE_STATUSES = ['Open', 'Checking', 'Resolved', "Won't fix"];
  function issueRows(list) {
    return [['id', 'created', 'status', 'priority', 'type', 'description', 'suggested_fix', 'reported_by', 'view', 'section', 'state', 'item_id', 'item', 'existing_flag', 'item_sources', 'filters', 'comparison_set', 'link', 'data_built'],
      ...list.map(i => { const c = i.context || {}; const it = c.item || {};
        return [i.id, i.created, i.status, i.priority, i.type, i.description, i.suggested_fix, i.reported_by, c.view, c.section, c.state, it.record_id || '', it.title || '', it.existing_flag || '',
          (it.sources || []).join(' '), Object.entries(c.filters || {}).map(([k, v]) => k + ': ' + v).join('; '), (c.comparison_set || []).join(' '), c.link, c.data_built]; })];
  }
  function issueText(list) {
    return list.map(i => { const c = i.context || {}; const it = c.item || {};
      return [`[${i.id}] ${i.type} · ${i.priority} priority · ${i.status} · ${(i.created || '').slice(0, 10)}${i.reported_by ? ' · from ' + i.reported_by : ''}`,
        `Where: ${[c.view, c.section, c.state].filter(Boolean).join(' › ')}`,
        it.title ? `Item: ${it.record_id ? it.record_id + ' · ' : ''}${it.title}` : '',
        Object.keys(c.filters || {}).length ? `Filters: ${Object.entries(c.filters).map(([k, v]) => k + ': ' + v).join('; ')}` : '',
        `Issue: ${i.description}`, i.suggested_fix ? `Suggested fix: ${i.suggested_fix}` : '',
        (it.sources || []).length ? `Sources: ${it.sources.join(' ')}` : '', `Link: ${c.link || ''}`].filter(Boolean).join('\n'); }).join('\n\n');
  }
  async function viewIssues() {
    const p = params(); const st = p.status || 'active';
    const all = await Store.listIssues();
    const tab = p.tab || 'project';
    const tabs = `<div class="toc" role="tablist"><a href="#/issues?tab=project" class="${tab === 'project' ? 'on' : ''}">Project review list (${D.flags.length + D.watch.length + D.reviews.length})</a><a href="#/issues?tab=mine" class="${tab === 'mine' ? 'on' : ''}">Flagged by users (${all.length})</a></div>`;
    if (tab === 'project') {
      const v = viewProjectList(p);
      app.innerHTML = `<h1>Issues to look at</h1>${tabs}${v.html}`; v.wire(); return;
    }
    const list = all.filter(i => st === 'all' ? true : st === 'active' ? !['Resolved', "Won't fix"].includes(i.status) : i.status === st);
    app.innerHTML = `<h1>Issues to look at</h1>${tabs}
      <p class="lede">Concerns flagged from any page with “⚐ Flag an issue” or a fact's ⚐ button. Each one keeps the page, section, item and search filters it was flagged from. They are saved in this browser for now; export them to send. Later they will be shared through the sign-in view.</p>
      <div class="row"><select id="is-status"><option value="active">Open and checking</option>${ISSUE_STATUSES.map(s => `<option ${s === st ? 'selected' : ''}>${s}</option>`).join('')}<option value="all" ${st === 'all' ? 'selected' : ''}>All</option></select>
        <span class="tiny">${list.length} shown · ${all.length} total</span><span class="spacer"></span>
        <button id="is-copy">Copy for email</button><button id="is-csv">Export CSV</button><button id="is-json">Export file to share</button>
        <label class="tiny" style="cursor:pointer"><input type="file" id="is-import" accept=".json,application/json" hidden><span class="chip">Import a shared file</span></label>
        <button class="primary" id="is-new">⚐ New issue</button></div>
      <div class="tablewrap" style="margin-top:.6rem"><table><thead><tr><th>Flagged</th><th>Issue</th><th>Where</th><th>Status</th><th></th></tr></thead><tbody>
      ${list.map(i => { const c = i.context || {}; const it = c.item || {};
        return `<tr><td class="tiny" style="white-space:nowrap">${esc((i.created || '').slice(0, 10))}<br>${esc(i.id)}${i.reported_by ? '<br>' + esc(i.reported_by) : ''}</td>
          <td><b>${esc(i.type)}</b> <span class="pill">${esc(i.priority)}</span><div>${esc(i.description)}</div>${i.suggested_fix ? `<div class="tiny"><b>Suggested:</b> ${esc(i.suggested_fix)}</div>` : ''}</td>
          <td class="tiny"><a href="${esc(c.link || '#/')}">${esc(c.view || 'Open view')}</a>${c.section ? ' › ' + esc(c.section) : ''}${it.title ? `<br>Item: ${it.record_id ? esc(it.record_id) + ' · ' : ''}${esc(it.title)}` : ''}
            ${Object.keys(c.filters || {}).length ? '<br>' + Object.entries(c.filters).map(([k, v]) => esc(k) + ': ' + esc(v)).join('; ') : ''}</td>
          <td><select class="istatus" data-iss="${esc(i.id)}">${ISSUE_STATUSES.map(s => `<option ${s === i.status ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></td>
          <td><button class="link" data-del-iss="${esc(i.id)}">Delete</button></td></tr>`; }).join('') || '<tr><td colspan="5" class="empty">No issues yet. Use “⚐ Flag an issue” on any page.</td></tr>'}
      </tbody></table></div><p class="tiny" id="is-msg"></p>`;
    const go = patch => { setParams({ ...p, tab: 'mine', ...patch }, '#/issues'); route(); };
    document.getElementById('is-status').onchange = e => go({ status: e.target.value });
    document.getElementById('is-new').onclick = () => openIssueForm(captureContext(null, null));
    document.getElementById('is-csv').onclick = () => download(`issues_to_look_at_${new Date().toLocaleDateString('en-CA')}.csv`, issueRows(list));
    document.getElementById('is-json').onclick = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify({ kind: 'state-profiles-issues', exported: new Date().toISOString(), issues: all }, null, 1)], { type: 'application/json' }));
      a.download = `issues_${new Date().toLocaleDateString('en-CA')}.json`; document.body.appendChild(a); a.click(); a.remove();
    };
    document.getElementById('is-copy').onclick = async () => {
      const msg = document.getElementById('is-msg');
      try { await navigator.clipboard.writeText(issueText(list)); msg.textContent = `Copied ${list.length} issues. Paste into an email.`; } catch (e) { msg.textContent = 'Copy was blocked by the browser; use Export CSV instead.'; }
    };
    document.getElementById('is-import').onchange = async e => {
      const file = e.target.files[0]; if (!file) return;
      try { const j = JSON.parse(await file.text()); await Store.importIssues(j.issues || j); await refreshIssueCount(); route(); }
      catch (err) { document.getElementById('is-msg').textContent = 'That file could not be read as an issues export.'; }
    };
    app.querySelectorAll('[data-iss]').forEach(sel => sel.onchange = async () => { await Store.updateIssue(sel.dataset.iss, { status: sel.value }); refreshIssueCount(); });
    app.querySelectorAll('[data-del-iss]').forEach(b => b.onclick = async () => { await Store.deleteIssue(b.dataset.delIss); refreshIssueCount(); route(true); });
  }

  // ------------------------------------------------------------ router
  function route(keepScroll) {
    const h = location.hash.replace(/^#/, '') || '/';
    const [path] = h.split('?');
    const parts = path.split('/').filter(Boolean);
    const nav = parts[0] || 'home';
    document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('active', a.dataset.nav === nav || (nav === 'state' && a.dataset.nav === 'states')));
    const y = window.scrollY;
    hideTip(); closeDrawer(); closeIssue();
    if (nav === 'state') viewState((parts[1] || '').toUpperCase());
    else if (nav === 'explore') viewExplore();
    else if (nav === 'compare') viewCompare();
    else if (nav === 'national') viewNational();
    else if (nav === 'watch') viewWatch();
    else if (nav === 'status') viewStatus();
    else if (nav === 'search') viewSearch();
    else if (nav === 'states') viewStates();
    else if (nav === 'issues') viewIssues();
    else viewHome();
    if (keepScroll === true) window.scrollTo(0, y);
  }
  let lastPath = '';
  window.addEventListener('hashchange', () => {
    const p = location.hash.split('?')[0];
    route(p === lastPath); if (p !== lastPath && !params().rec) window.scrollTo(0, 0); lastPath = p;
  });
  document.getElementById('quicksearch').addEventListener('submit', e => {
    e.preventDefault(); location.hash = '#/search?q=' + encodeURIComponent(document.getElementById('qs-input').value);
  });
  document.getElementById('foot').innerHTML = `${esc(D.meta.note)} Data built ${esc(D.meta.built)} from ${D.meta.inputs.profiles.length} profile files, ${esc(D.meta.inputs.backbone)}, ${esc(D.meta.inputs.tiers || '')} and ${esc(D.meta.inputs.follow_up)}. Comparison sets, groups and flagged issues are stored in this browser only.`;
  // On GitHub Pages (<owner>.github.io/<repo>/), link to the repo's feedback form
  (function () {
    const m = location.hostname.match(/^([^.]+)\.github\.io$/); if (!m) return;
    const repo = location.pathname.split('/').filter(Boolean)[0]; if (!repo) return;
    const a = document.createElement('a');
    a.href = `https://github.com/${m[1]}/${repo}/issues/new?template=feedback.yml`; a.target = '_blank'; a.rel = 'noopener noreferrer';
    a.textContent = ' Send feedback on GitHub ↗';
    document.getElementById('foot').appendChild(a);
  })();

  (async function init() {
    SEL = await Store.getSelection(); GROUPS = await Store.listGroups();
    renderSetbar(); refreshIssueCount(); lastPath = location.hash.split('?')[0]; route();
  })();
})();
