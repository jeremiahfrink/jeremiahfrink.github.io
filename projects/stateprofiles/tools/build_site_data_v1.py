"""Build the strategist dashboard's single site data file from the project's JSON and Markdown records.

Usage:  python3 -I build_site_data_v1.py [project_root]
Default project_root is /mnt/project-files. Writes <project_root>/site/data/site_data.js
(window.SITE_DATA = {...}) so the site works from file:// and from any static host.

Inputs (always the highest version per state, so new versions are picked up automatically):
  out/<ST>_State_Profile_Data_vN.json   authoritative state records (MD file also carries DC)
  out/<ST>_State_Profile_vN.md          "At a glance" table and the Review flags table (⚑)
  out/National_Backbone_Data_vN.json    50-state comparable statistics
  out/Question_Tiers_vN.xlsx            tier for each research question
  out/Follow_Up_List_vN.md              dated check-ups, open reviews, approval status
Nothing in out/ is modified.
"""
import json, re, glob, os, sys, datetime
from collections import defaultdict, Counter

ROOT = sys.argv[1] if len(sys.argv) > 1 else '/mnt/project-files'
OUT = os.path.join(ROOT, 'out')


def latest(pattern):
    """Return {prefix: (version, path)} keeping the highest _vN per prefix."""
    best = {}
    for p in glob.glob(os.path.join(OUT, pattern)):
        m = re.match(r'(.*)_v(\d+)\.\w+$', os.path.basename(p))
        if not m:
            continue
        key, v = m.group(1), int(m.group(2))
        if v > best.get(key, (0, ''))[0]:
            best[key] = (v, p)
    return best


def md_tables_after(text, heading_regex):
    """Parse the first Markdown table after each heading matching heading_regex.
    Returns list of (heading, header, rows)."""
    res = []
    lines = text.split('\n')
    for i, ln in enumerate(lines):
        if ln.startswith('#') and re.search(heading_regex, ln, re.I):
            j = i + 1
            while j < len(lines) and not lines[j].startswith('|'):
                if lines[j].startswith('#'):
                    break
                j += 1
            tbl = []
            while j < len(lines) and lines[j].startswith('|'):
                tbl.append(lines[j]); j += 1
            if len(tbl) >= 2:
                split = lambda r: [c.strip() for c in r.strip().strip('|').split(' | ')]
                res.append((ln.lstrip('# ').strip(), split(tbl[0]), [split(r) for r in tbl[2:]]))
    return res


# ---------------------------------------------------------------- national backbone
nb_path = latest('National_Backbone_Data_v*.json')['National_Backbone_Data'][1]
nb = json.load(open(nb_path))
definitions = nb['definitions']
groups = definitions['groups']

# tiers
tiers = {}
try:
    import openpyxl
    tpath = latest('Question_Tiers_v*.xlsx')['Question_Tiers'][1]
    ws = openpyxl.load_workbook(tpath, read_only=True)['Question_Tiers']
    for i, row in enumerate(ws.iter_rows(values_only=True)):
        if i == 0 or not row[0]:
            continue
        tiers[row[0]] = int(row[6]) if row[6] else None
except Exception as e:  # tiers are helpful, not essential
    print('WARN tiers not loaded:', e)
    tpath = None

questions = [{'id': q['id'], 'g': q['group'], 'subj': q['subject'], 'depth': q['depth'],
              'tier': tiers.get(q['id'])} for q in definitions['questions']]
qgroup = {q['id']: q['g'] for q in questions}

# ---------------------------------------------------------------- sources (shared, de-duplicated)
src_index, src_list = {}, []


def add_source(s):
    key = (s.get('url') or '') + '|' + (s.get('title') or '')
    if key not in src_index:
        src_index[key] = len(src_list)
        src_list.append({'pub': s.get('publisher'), 't': s.get('title'), 'u': s.get('url'),
                         'd': s.get('date_checked'), 'role': s.get('role'),
                         'lim': s.get('limitation')})
    return src_index[key]


def resolver(data):
    sid = {s['id']: add_source(s) for s in data.get('sources', [])}
    ev = {e['id']: e for e in data.get('evidence', [])}

    def refs(eids):
        out = []
        for e in eids or []:
            r = ev.get(e)
            if r and r.get('source_id') in sid:
                out.append([sid[r['source_id']], r.get('locator') or ''])
        return out
    return refs


nb_refs = resolver(nb)

# national metrics: statewide rows only (no subgroup), every period
METRIC_LABELS = {
    'public_school_membership': 'Public school enrollment', 'public_schools': 'Public schools',
    'local_education_agencies': 'Local education agencies', 'teacher_fte': 'Teachers (FTE)',
    'pupil_teacher_ratio': 'Pupil/teacher ratio', 'total_staff_fte': 'Total staff (FTE)',
    'teachers_share_of_staff': 'Teachers as share of staff', 'english_learners': 'English learners',
    'english_learner_share': 'English learner share', 'idea_partb_served_3_21': 'Students with disabilities (IDEA 3-21)',
    'idea_partb_share_of_enrollment': 'IDEA share of enrollment', 'frl_eligible': 'Free/reduced-price lunch eligible',
    'frl_eligible_share': 'Free/reduced-price lunch share', 'acgr_4year': 'Four-year graduation rate (ACGR)',
    'total_revenue': 'Total revenue', 'federal_revenue': 'Federal revenue', 'state_revenue': 'State revenue',
    'local_revenue': 'Local revenue', 'total_expenditure': 'Total expenditure', 'current_spending': 'Current spending',
    'capital_outlay': 'Capital outlay', 'other_expenditure': 'Other expenditure',
    'federal_revenue_share': 'Federal share of revenue', 'state_revenue_share': 'State share of revenue',
    'local_revenue_share': 'Local share of revenue', 'current_expenditure_per_pupil': 'Current spending per pupil',
    'current_spending_per_pupil_rank': 'Spending per pupil (national rank)',
    'naep_math_grade4': 'NAEP grade 4 math (scale)', 'naep_math_grade8': 'NAEP grade 8 math (scale)',
    'naep_reading_grade4': 'NAEP grade 4 reading (scale)', 'naep_reading_grade8': 'NAEP grade 8 reading (scale)',
    'naep_math_grade4_at_or_above_proficient': 'NAEP grade 4 math, % proficient+',
    'naep_math_grade8_at_or_above_proficient': 'NAEP grade 8 math, % proficient+',
    'naep_reading_grade4_at_or_above_proficient': 'NAEP grade 4 reading, % proficient+',
    'naep_reading_grade8_at_or_above_proficient': 'NAEP grade 8 reading, % proficient+',
    'top10_districts_share_of_membership': 'Ten largest districts, share of enrollment',
    'public_enrollment_projected': 'Projected enrollment', 'public_enrollment_projected_change': 'Projected enrollment change',
    'school_counselors_fte': 'School counselors (FTE)', 'school_psychologists_fte': 'School psychologists (FTE)',
    'student_support_staff_fte': 'Student support staff (FTE)', 'librarians_fte': 'Librarians (FTE)',
    'paraprofessionals_fte': 'Paraprofessionals (FTE)', 'students_per_school_counselor': 'Students per counselor',
    'school_age_children_in_poverty': 'School-age children in poverty', 'school_age_poverty_rate': 'School-age poverty rate',
    'household_broadband_subscription': 'Households with broadband', 'household_no_internet_access': 'Households with no internet',
    'household_computer_any': 'Households with a computer', 'household_no_computer': 'Households with no computer',
    'postsecondary_fall_enrollment': 'Postsecondary fall enrollment',
    'recent_hs_grads_enrolled_any_state': 'Recent HS grads enrolled in college (any state)',
    'recent_hs_grads_enrolled_home_state': 'Recent HS grads enrolled in home state',
    'recent_hs_grads_out_migration': 'Recent HS grads leaving state for college',
    'recent_hs_grads_in_migration': 'Recent HS grads arriving for college',
    'recent_hs_grads_net_migration': 'Net college migration of recent HS grads',
}
METRIC_AREA = {  # policy area each metric sits in, for grouping in pickers
    'F02': ['public_school_membership', 'public_schools', 'local_education_agencies', 'english_learners', 'english_learner_share',
            'idea_partb_served_3_21', 'idea_partb_share_of_enrollment', 'frl_eligible', 'frl_eligible_share',
            'top10_districts_share_of_membership', 'public_enrollment_projected', 'public_enrollment_projected_change',
            'school_age_children_in_poverty', 'school_age_poverty_rate'],
    'F03': ['total_revenue', 'federal_revenue', 'state_revenue', 'local_revenue', 'total_expenditure', 'current_spending',
            'capital_outlay', 'other_expenditure', 'federal_revenue_share', 'state_revenue_share', 'local_revenue_share',
            'current_expenditure_per_pupil', 'current_spending_per_pupil_rank'],
    'F04': ['household_broadband_subscription', 'household_no_internet_access', 'household_computer_any', 'household_no_computer'],
    'F05': ['acgr_4year', 'naep_math_grade4', 'naep_math_grade8', 'naep_reading_grade4', 'naep_reading_grade8',
            'naep_math_grade4_at_or_above_proficient', 'naep_math_grade8_at_or_above_proficient',
            'naep_reading_grade4_at_or_above_proficient', 'naep_reading_grade8_at_or_above_proficient',
            'postsecondary_fall_enrollment', 'recent_hs_grads_enrolled_any_state', 'recent_hs_grads_enrolled_home_state',
            'recent_hs_grads_out_migration', 'recent_hs_grads_in_migration', 'recent_hs_grads_net_migration'],
    'F06': ['teacher_fte', 'pupil_teacher_ratio', 'total_staff_fte', 'teachers_share_of_staff', 'school_counselors_fte',
            'school_psychologists_fte', 'student_support_staff_fte', 'librarians_fte', 'paraprofessionals_fte',
            'students_per_school_counselor'],
}
area_of = {m: a for a, ms in METRIC_AREA.items() for m in ms}
LOWER_IS_BETTER = {'current_spending_per_pupil_rank', 'pupil_teacher_ratio', 'students_per_school_counselor',
                   'school_age_poverty_rate', 'household_no_internet_access', 'household_no_computer'}

national = {}
for r in nb['statistics']:
    pop = r['population']
    if ':' in pop:   # subgroup, locale, size band or ranked district
        continue
    m = r['metric_id']
    e = national.setdefault(m, {'label': METRIC_LABELS.get(m, m.replace('_', ' ').capitalize()),
                                'unit': r['unit'], 'def': r['definition'], 'cmp': r['comparability'],
                                'cls': r['comparison_class'], 'area': area_of.get(m, 'F02'),
                                'lower_better': m in LOWER_IS_BETTER, 'src': [], 'periods': {}})
    e['periods'].setdefault(r['reporting_period'], {})[r['state_id']] = r['value']
    if not e['src']:
        e['src'] = nb_refs(r['evidence_ids'])[:1]
for m, e in national.items():
    def pkey(p):
        y = re.findall(r'(\d{4})', p)
        return (int(y[-1]) if y else 0, '5-year' not in p, p)
    e['order'] = sorted(e['periods'], key=pkey)   # oldest -> newest
nat_states = {s['id']: s['name'] for s in nb['states']}

# ---------------------------------------------------------------- state profiles
profiles = latest('*_State_Profile_Data_v*.json')
profile_md = latest('*_State_Profile_v*.md')

states, topics, stats, orgs, findings, legislation, initiatives, flags_all, coverage = {}, [], [], [], [], [], [], [], {}
glance = {}

for key, (ver, path) in sorted(profiles.items()):
    st = key.split('_')[0]
    if st == 'National':
        continue
    d = json.load(open(path))
    refs = resolver(d)
    fname = os.path.basename(path)

    # review flags and at-a-glance tables from the latest narrative profile
    flag = {}
    mdv, mdp = profile_md.get(st + '_State_Profile', (None, None))
    if mdp:
        text = open(mdp).read()
        for rid, title, kind, reason in re.findall(
                r'^\| ([A-Z]{2}-T\d{3}) \| (.*?) \| (Out of date|Potential inaccuracy) \| (.*?) \|$', text, re.M):
            flag[rid] = {'k': kind, 'r': reason}
        for heading, header, rows in md_tables_after(text, r'at a glance'):
            sid = 'DC' if heading.startswith('DC') else st
            glance.setdefault(sid, {'h': header, 'rows': rows, 'file': os.path.basename(mdp)})
        for _, header, rows in md_tables_after(text, r'^#+ *Review flags'):
            for r in rows:
                if len(r) == 4 and not re.match(r'[A-Z]{2}-T\d{3}$', r[0]):
                    flags_all.append({'s': st, 'id': None, 'title': r[1], 'k': r[2], 'r': r[3], 'scope': r[0]})
            break

    for s in d['states']:
        states[s['id']] = {'id': s['id'], 'name': s['name'], 'file': fname, 'ver': ver,
                           'md': os.path.basename(mdp) if mdp else None,
                           'data_version': d['metadata'].get('data_version'),
                           'review_status': s.get('review_status'), 'last_reviewed': s.get('last_reviewed')}

    dates = defaultdict(list)
    for t in d['topic_records']:
        cats = set([t.get('primary_topic_id')] + list(t.get('related_topic_ids') or []))
        cats |= {qgroup.get(q) for q in t.get('question_ids', [])}
        cats.discard(None)
        rec = {'id': t['id'], 's': t['state_id'], 't': t['title'], 'x': t['summary'],
               'rt': t.get('record_type'), 'p': t.get('reporting_period'), 'v': t.get('verification'),
               'd': t.get('date_checked'), 'pc': t.get('primary_topic_id'), 'c': sorted(cats),
               'q': t.get('question_ids', []), 'src': refs(t.get('evidence_ids'))}
        if t.get('legal'):
            L = t['legal']
            rec['legal'] = {k: L.get(k) for k in ('identifier', 'status', 'effective_date') if L.get(k)}
        if t['id'] in flag:
            rec['f'] = flag[t['id']]
            flags_all.append({'s': t['state_id'], 'id': t['id'], 'title': t['title'],
                              'k': flag[t['id']]['k'], 'r': flag[t['id']]['r']})
        topics.append(rec)
        dates[t['state_id']].append(t.get('date_checked') or '')

    for x in d['statistics']:
        if any(e.startswith('E-NB') for e in x.get('evidence_ids', [])):
            continue   # national backbone rows are served from the national table
        cats = sorted({qgroup.get(q) for q in x.get('question_ids', [])} - {None})
        stats.append({'id': x['id'], 's': x['state_id'], 'm': x['metric_id'], 'v': x['value'], 'u': x['unit'],
                      'pop': x['population'], 'p': x['reporting_period'], 'def': x['definition'],
                      'cc': x.get('comparison_class'), 'ver': x.get('verification'), 'c': cats,
                      'src': refs(x.get('evidence_ids'))[:2]})

    members = defaultdict(list)
    for r in d.get('district_relationships', []):
        members[r.get('organization_id')].append(r.get('district_name'))
    for o in d.get('organizations', []):
        orgs.append({'id': o['id'], 's': o['state_id'], 'n': o['name'], 'type': o.get('organization_type'),
                     'geo': o.get('geography'), 'u': o.get('official_url'), 'terr': o.get('territory'),
                     'gov': o.get('governance'), 'ver': o.get('verification'),
                     'members': sorted(m for m in members.get(o['id'], []) if m)})

    for f in d.get('strategic_findings', []):
        findings.append({'id': f['id'], 's': f['state_id'], 't': f['title'], 'obs': f.get('observation'),
                         'imp': f.get('implication'), 'lim': f.get('limitation'), 'facts': f.get('fact_ids', [])})
    for b in d.get('pending_legislation', []):
        legislation.append({'id': b['id'], 's': b['state_id'], 'bill': b.get('bill_id'), 'session': b.get('session'),
                            'status': b.get('status'), 'chamber': b.get('chamber'), 'x': b.get('summary'),
                            'why': b.get('selection_reason'), 'q': b.get('question_ids', []), 'd': b.get('date_checked'),
                            'src': refs(b.get('evidence_ids'))})
    for i in d.get('initiatives', []):
        initiatives.append({'id': i['id'], 's': i['state_id'], 'n': i.get('name'), 'status': i.get('status'),
                            'facts': i.get('fact_ids', []), 'src': refs(i.get('evidence_ids'))})
    # coverage: one status code per question (in `questions` order) plus "still missing" notes for Tiers 1-2
    code = {'found': 'F', 'partially_found': 'P', 'not_found': 'N', 'not_researched': '-',
            'confirmed_absence': 'A', 'not_applicable': 'X'}
    trk = defaultdict(dict)
    for r in d.get('research_tracker', []):
        trk[r['state_id']][r['question_id']] = r
    for sid, rows in trk.items():
        coverage[sid] = {'codes': ''.join(code.get(rows[q['id']]['status'], '?') if q['id'] in rows else '?'
                                          for q in questions),
                         'rem': {qid: r['remaining'] for qid, r in rows.items()
                                 if r.get('remaining') and tiers.get(qid) in (1, 2)}}
    for sid, ds in dates.items():
        states[sid]['last_checked'] = max(ds) if ds else None

# ---------------------------------------------------------------- follow-up list: watch items and approvals
fu_v, fu_path = latest('Follow_Up_List_v*.md')['Follow_Up_List']
fu = open(fu_path).read()
watch, reviews, approvals = [], [], {}
for heading, header, rows in md_tables_after(fu, r'.'):
    h = heading.lower()
    if h.startswith('dated check-ups'):
        for r in rows:
            if len(r) >= 4:
                watch.append({'when': r[0], 's': r[1], 'what': r[2], 'where': r[3]})
    elif h.startswith('open reviews'):
        for r in rows:
            reviews.append({'s': r[0], 'what': r[1], 'status': r[2] if len(r) > 2 else ''})
    elif h.startswith('before publication'):
        for r in rows:
            sid = r[0].split()[0]
            approvals[sid] = {'approved': r[1], 'flag_note': r[2], 'regional_check': r[3], 'tier1_gaps': r[4] if len(r) > 4 else ''}
cross = re.findall(r'^- \*\*(.+?)\*\* (.+)$', fu.split('### Cross-state items')[-1], re.M) if '### Cross-state items' in fu else []

for sid, s in states.items():
    s['approval'] = approvals.get(sid)

# ---------------------------------------------------------------- write
site = {
    'meta': {'built': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d %H:%M UTC'),
             'inputs': {'profiles': sorted(os.path.basename(p) for _, p in profiles.values()),
                        'backbone': os.path.basename(nb_path), 'follow_up': os.path.basename(fu_path),
                        'tiers': os.path.basename(tpath) if tpath else None},
             'backbone_version': nb['metadata'].get('data_version'),
             'note': 'Internal draft for strategists. Not approved for publication.'},
    'groups': groups, 'questions': questions, 'vocab': definitions.get('vocabularies', {}),
    'all_states': nat_states, 'states': states, 'glance': glance,
    'national': national, 'topics': topics, 'stats': stats, 'orgs': orgs, 'findings': findings,
    'legislation': legislation, 'initiatives': initiatives, 'flags': flags_all, 'coverage': coverage,
    'watch': watch, 'reviews': reviews,
    'cross': [{'t': a, 'x': b} for a, b in cross if not a.lower().startswith('earlier similar project')],  # internal note, not for readers
    'sources': src_list,
}
os.makedirs(os.path.join(ROOT, 'site', 'data'), exist_ok=True)
out = os.path.join(ROOT, 'site', 'data', 'site_data.js')
payload = json.dumps(site, ensure_ascii=False, separators=(',', ':'))
with open(out, 'w') as f:
    f.write('window.SITE_DATA=' + payload + ';\n')
print('wrote', out, '%.2f MB' % (len(payload.encode()) / 1e6))
print('profiled states', len(states), 'topics', len(topics), 'state stats', len(stats), 'orgs', len(orgs),
      'flags', len(flags_all), 'national metrics', len(national), 'sources', len(src_list), 'watch', len(watch))
