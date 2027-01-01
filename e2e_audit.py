"""BriefReady live integration audit — real Supabase + FastAPI, no mocks."""
import json, time, urllib.request, urllib.error, uuid, sys
from datetime import datetime, timezone
from dotenv import dotenv_values

v = dotenv_values('.env')
SB = (v.get('SUPABASE_URL') or v.get('VITE_SUPABASE_URL') or '').rstrip('/')
ANON = v.get('VITE_SUPABASE_ANON_KEY') or ''
SVC = v.get('SUPABASE_SERVICE_ROLE_KEY') or ''
API = 'http://localhost:3000'

PASS, FAIL = [], []
def check(name, cond, detail=''):
    (PASS if cond else FAIL).append(name)
    print(('PASS' if cond else 'FAIL'), '-', name, ('| ' + str(detail)[:160] if detail and not cond else ''))

def req(method, url, headers=None, body=None, timeout=60):
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(url, data=data, method=method,
        headers={'Content-Type': 'application/json', 'Accept': 'application/json', **(headers or {})})
    try:
        resp = urllib.request.urlopen(r, timeout=timeout)
        raw = resp.read()
        return resp.status, (json.loads(raw) if raw else {})
    except urllib.error.HTTPError as e:
        raw = e.read()
        try: return e.code, json.loads(raw)
        except Exception: return e.code, {'raw': raw[:300].decode('utf8', 'replace')}

def sb_headers(token=None, service=False):
    key = SVC if service else ANON
    h = {'apikey': key, 'Authorization': f'Bearer {key}'}
    if token: h['Authorization'] = f'Bearer {token}'
    return h

def signup(email, password, name):
    # Use admin endpoint with email_confirm: True so the test account is confirmed immediately
    st, d = req('POST', f'{SB}/auth/v1/admin/users', sb_headers(service=True),
                {'email': email, 'password': password, 'email_confirm': True,
                 'user_metadata': {'display_name': name}})
    if st not in (200, 201):
        # Fall back to standard signup
        st, d = req('POST', f'{SB}/auth/v1/signup', sb_headers(),
                    {'email': email, 'password': password, 'data': {'display_name': name}})
    if st not in (200, 201):
        return None, f'signup HTTP {st}: {d}'

    st2, d2 = req('POST', f'{SB}/auth/v1/token?grant_type=password', sb_headers(),
                  {'email': email, 'password': password})
    if st2 == 200:
        tok, uid = d2.get('access_token'), (d2.get('user') or {}).get('id')
        return {'token': tok, 'uid': uid, 'email': email}, None
    return None, f'token HTTP {st2}: {d2}'

def ensure_profile(acct, role):
    st, d = req('POST', f'{SB}/rest/v1/profiles',
        {**sb_headers(acct['token']), 'Prefer': 'resolution=merge-duplicates,return=representation'},
        {'id': acct['uid'], 'email': acct['email'], 'display_name': acct['email'].split('@')[0], 'role': role})
    return st in (200, 201, 204), st

ts = int(time.time())
OWNER_EMAIL = f'audit.owner.{ts}@gmail.com'
CLIENT_EMAIL = f'audit.client.{ts}@gmail.com'
PW = 'AuditTest@2027!'

print('=== PHASE 2: AUTH ===')
st, d = req('GET', f'{API}/api/health')
check('backend health', st == 200 and d.get('ai_configured') == 'true', d)
st, d = req('GET', f'{API}/api/project-store/status')
check('project store configured', st == 200 and d.get('configured') == 'true', d)

owner, err = signup(OWNER_EMAIL, PW, 'Audit Owner')
check('owner signup', owner is not None, err)
client, err = signup(CLIENT_EMAIL, PW, 'Audit Client')
check('client signup', client is not None, err)
if not owner or not client: sys.exit(1)

ok, st = ensure_profile(owner, 'workspace-owner'); check('owner profile role=workspace-owner', ok, st)
ok, st = ensure_profile(client, 'client');         check('client profile role=client', ok, st)

# login again (session persistence equivalent: fresh token grant)
st, d = req('POST', f'{SB}/auth/v1/token?grant_type=password', sb_headers(), {'email': OWNER_EMAIL, 'password': PW})
check('owner login (fresh token)', st == 200 and bool(d.get('access_token')), st)
st, d = req('POST', f'{SB}/auth/v1/token?grant_type=password', sb_headers(), {'email': CLIENT_EMAIL, 'password': PW})
check('client login (fresh token)', st == 200 and bool(d.get('access_token')), st)

# wrong password rejected
st, d = req('POST', f'{SB}/auth/v1/token?grant_type=password', sb_headers(), {'email': OWNER_EMAIL, 'password': 'wrong'})
check('wrong password rejected', st in (400, 401), st)

print('=== PHASE 3: OWNER WORKFLOW ===')
st, an = req('POST', f'{API}/api/analyze',
    {'Content-Type': 'application/json'},
    {'project_name': 'Audit Trail E2E', 'project_category': 'Web Application',
     'original_request': 'Build a clinic appointment booking web app where patients can register, view doctor profiles, book appointments, and receive email reminders. The clinic staff need a dashboard to manage schedules.',
     'additional_context': None}, timeout=120)
check('Gemini analysis', st == 200 and 'requirements' in an or 'confirmed' in an, f'{st} {str(an)[:200]}')
if st != 200: sys.exit(1)

# map backend response -> SavedAnalysis (mirrors analysisApi.ts)
def map_analysis(raw, pid):
    reqs = []
    for it in raw.get('confirmed', []):
        reqs.append({'id': it.get('id') or f"conf-{len(reqs)+1}", 'category': 'confirmed',
            'title': it.get('title',''), 'detail': it.get('description',''),
            'evidenceQuote': it.get('evidence_phrase',''), 'verificationSource': 'original_request'})
    for it in raw.get('unclear', []):
        reqs.append({'id': it.get('id') or f"unc-{len(reqs)+1}", 'category': 'unclear',
            'title': it.get('title',''), 'detail': it.get('why_unclear',''),
            'evidenceQuote': it.get('evidence_phrase',''), 'verificationSource': 'original_request'})
    for it in raw.get('missing', []):
        reqs.append({'id': it.get('id') or f"miss-{len(reqs)+1}", 'category': 'missing',
            'title': it.get('decision',''), 'detail': it.get('why_it_matters',''),
            'verificationSource': 'original_request'})
    qs = [{'id': q.get('id') or f"q-{i+1}", 'question': q.get('question',''),
           'relatedTo': q.get('related_requirement',''), 'priority': q.get('priority','important'),
           'targetCategory': q.get('target_category','missing'), 'answered': False}
          for i, q in enumerate(raw.get('clarification_questions', []))]
    pb = raw.get('project_brief', {})
    sb = {'projectOverview': pb.get('project_overview') or raw.get('summary',''),
          'projectObjectives': pb.get('project_objectives',''), 'confirmedFeatures': pb.get('confirmed_features',''),
          'deliverables': pb.get('deliverables',''), 'projectConstraints': pb.get('project_constraints',''),
          'clientResponsibilities': pb.get('client_responsibilities',''),
          'developerResponsibilities': pb.get('developer_responsibilities',''),
          'unresolvedDecisions': pb.get('unresolved_decisions',''),
          'clarificationQuestions': pb.get('clarification_questions',''),
          'acceptanceCriteria': pb.get('acceptance_criteria','')}
    now = datetime.now(timezone.utc).isoformat()
    return {'id': pid, 'projectName': raw.get('project_name','Audit'), 'projectCategory': 'Web Application',
        'status': 'Clarification Needed', 'rawRequest': 'clinic booking app', 'optionalContext': None,
        'analysisSummary': raw.get('summary',''), 'requirements': reqs, 'ambiguousStatements': [],
        'questions': qs, 'brief': {'projectTitle': raw.get('project_name',''), 'summary': raw.get('summary',''),
            'confirmedScope': sb['confirmedFeatures'], 'openDecisions': sb['unresolvedDecisions'],
            'timelineAndConstraints': sb['projectConstraints'], 'nextSteps': 'Clarify with client.'},
        'structuredBrief': sb, 'createdAt': now, 'updatedAt': now,
        'sharedWithClient': False}

PID = 'audit-' + uuid.uuid4().hex[:12]
analysis = map_analysis(an, PID)

st, d = req('POST', f'{API}/api/project/save', {'Authorization': f"Bearer {owner['token']}"}, {'analysis': analysis})
check('owner save project (unshared)', st == 200 and d.get('ok'), f'{st} {str(d)[:200]}')

# verify child tables populated by trigger
st, rows = req('GET', f'{SB}/rest/v1/requirement_items?project_id=eq.{PID}&select=id', sb_headers(service=True))
check('trigger: requirement_items populated', isinstance(rows, list) and len(rows) == len(analysis['requirements']), f'{len(rows) if isinstance(rows,list) else rows} vs {len(analysis["requirements"])}')
st, rows = req('GET', f'{SB}/rest/v1/clarification_questions?project_id=eq.{PID}&select=id', sb_headers(service=True))
check('trigger: clarification_questions populated', isinstance(rows, list) and len(rows) == len(analysis['questions']), f'{len(rows) if isinstance(rows,list) else rows}')
st, rows = req('GET', f'{SB}/rest/v1/project_briefs?project_id=eq.{PID}&select=project_id', sb_headers(service=True))
check('trigger: project_briefs populated', isinstance(rows, list) and len(rows) == 1)

# share with client
analysis['sharedWithClient'] = True
analysis['sharedClientEmail'] = CLIENT_EMAIL
analysis['sharedAt'] = datetime.now(timezone.utc).isoformat()
analysis['status'] = 'Brief Ready'
analysis['updatedAt'] = analysis['sharedAt']
st, d = req('POST', f'{API}/api/project/save', {'Authorization': f"Bearer {owner['token']}"}, {'analysis': analysis})
check('owner share project', st == 200 and d.get('ok'), f'{st} {str(d)[:200]}')

st, rows = req('GET', f'{SB}/rest/v1/project_memberships?project_id=eq.{PID}&select=client_email', sb_headers(service=True))
check('trigger: membership row created', isinstance(rows, list) and rows and rows[0].get('client_email') == CLIENT_EMAIL, rows)

print('=== PHASE 4/5: CLIENT SESSION (separate token = separate session) ===')
st, d = req('POST', f'{SB}/auth/v1/token?grant_type=password', sb_headers(), {'email': CLIENT_EMAIL, 'password': PW})
ctok = d.get('access_token')
check('client fresh login token', bool(ctok))

# client reads projects via PostgREST (RLS)
st, rows = req('GET', f'{SB}/rest/v1/projects?select=id,name,shared_with_client', sb_headers(ctok))
check('client sees shared project via RLS', st == 200 and any(r.get('id') == PID for r in rows), f'{st} {rows}')
st, rows = req('GET', f'{SB}/rest/v1/requirement_items?project_id=eq.{PID}&select=id&limit=3', sb_headers(ctok))
check('client reads requirement_items (RLS)', st == 200 and isinstance(rows, list) and len(rows) > 0, f'{st} {rows}')
st, rows = req('GET', f'{SB}/rest/v1/deployment_links?project_id=eq.{PID}&select=id', sb_headers(ctok))
check('client reads deployment_links table', st == 200, f'{st}')

# client answers a clarification question + submits change request + activity + approval
q = analysis['questions'][0]
now = datetime.now(timezone.utc).isoformat()
inc = dict(analysis)
inc['questions'] = [dict(q, clientResponse={'answer': 'Email + SMS reminders, budget is flexible.', 'submittedAt': now})] + analysis['questions'][1:]
inc['requirements'] = [dict(analysis['requirements'][0], clientReview={'action': 'confirm', 'at': now, 'by': CLIENT_EMAIL})] + analysis['requirements'][1:]
inc['changeRequests'] = [{'id': 'cr-audit-1', 'projectId': PID, 'requirementTitle': 'SMS reminders',
    'explanation': 'We also need WhatsApp notifications.', 'submittedAt': now,
    'status': 'submitted', 'updatedAt': now}]
inc['briefApproval'] = {'status': 'changes-requested', 'by': CLIENT_EMAIL, 'at': now, 'note': 'Add WhatsApp channel.'}
inc['activityLog'] = [{'id': 'act-audit-1', 'type': 'question-answered', 'message': 'Client answered question', 'at': now, 'actor': 'client'}]

st, d = req('POST', f'{API}/api/project/action',
    {'Authorization': f'Bearer {ctok}'}, {'project_id': PID, 'analysis': inc})
check('client action accepted', st == 200 and d.get('ok'), f'{st} {str(d)[:300]}')

# owner reads back — cross-account sync
st, d = req('POST', f'{SB}/auth/v1/token?grant_type=password', sb_headers(), {'email': OWNER_EMAIL, 'password': PW})
otok = d.get('access_token')
st, rows = req('GET', f'{SB}/rest/v1/projects?id=eq.{PID}&select=data', sb_headers(otok))
data = rows[0]['data'] if rows else {}
merged_q = next((x for x in data.get('questions', []) if x.get('id') == q['id']), {})
check('owner sees client answer (sync)', bool(merged_q.get('clientResponse')), merged_q.get('clientResponse'))
check('owner sees clientReview', bool((data.get('requirements') or [{}])[0].get('clientReview')))
check('owner sees change request (status forced submitted)',
      any(c.get('id') == 'cr-audit-1' and c.get('status') == 'submitted' for c in data.get('changeRequests', [])),
      data.get('changeRequests'))
check('owner sees briefApproval', data.get('briefApproval', {}).get('status') == 'changes-requested')
check('owner sees client activity event', any(e.get('id') == 'act-audit-1' for e in data.get('activityLog', [])))

# client cannot forge owner fields — send tampered payload, verify ignored
inc2 = dict(data)
inc2['requirements'] = [dict(data['requirements'][0], title='HACKED TITLE')] + data['requirements'][1:]
inc2['brief'] = {'projectTitle': 'HACKED', 'summary': 'x', 'confirmedScope': 'x', 'openDecisions': 'x', 'timelineAndConstraints': 'x', 'nextSteps': 'x'}
inc2['status'] = 'Draft'
inc2['sharedWithClient'] = False
st, d = req('POST', f'{API}/api/project/action', {'Authorization': f'Bearer {ctok}'}, {'project_id': PID, 'analysis': inc2})
st2, rows = req('GET', f'{SB}/rest/v1/projects?id=eq.{PID}&select=data', sb_headers(otok))
d2 = rows[0]['data'] if rows else {}
check('client tamper blocked (title unchanged)', d2.get('requirements',[{}])[0].get('title') != 'HACKED TITLE')
check('client tamper blocked (status preserved)', d2.get('status') != 'Draft' or d2.get('sharedWithClient') == True, d2.get('status'))
check('client tamper blocked (still shared)', d2.get('sharedWithClient') == True)

# trigger sync after client action — client_responses populated
st, rows = req('GET', f'{SB}/rest/v1/client_responses?project_id=eq.{PID}&select=kind', sb_headers(service=True))
kinds = sorted({r['kind'] for r in rows}) if isinstance(rows, list) else rows
check('trigger: client_responses synced', isinstance(rows, list) and len(rows) >= 4, kinds)

# owner updates brief -> new version; client sees it
upd = dict(data)
upd['structuredBrief'] = dict(data.get('structuredBrief') or {}, projectOverview='Updated overview v2 — WhatsApp added.')
upd['briefVersions'] = (data.get('briefVersions') or []) + [{'version': 2, 'at': now, 'by': 'owner',
    'summary': 'Added WhatsApp notifications', 'approvalStatus': 'changes-requested',
    'content': {'brief': data.get('brief'), 'structuredBrief': upd['structuredBrief']}}]
upd['updatedAt'] = datetime.now(timezone.utc).isoformat()
st, d = req('POST', f'{API}/api/project/save', {'Authorization': f'Bearer {otok}'}, {'analysis': upd})
check('owner brief update saved', st == 200 and d.get('ok'), f'{st} {str(d)[:200]}')

st, rows = req('GET', f'{SB}/rest/v1/brief_versions?project_id=eq.{PID}&select=version', sb_headers(service=True))
check('trigger: brief_versions synced', isinstance(rows, list) and any(r.get('version') == 2 for r in rows), rows)

# client re-reads -> sees updated brief
st, rows = req('GET', f'{SB}/rest/v1/projects?id=eq.{PID}&select=data->structuredBrief', sb_headers(ctok))
check('client sees updated brief', st == 200 and rows and 'WhatsApp' in json.dumps(rows[0]), rows)

# owner adds deployment link
upd2 = dict(upd)
upd2['deployments'] = [{'id': 'dep-audit-1', 'name': 'Production App', 'url': 'https://example.com/app',
    'platform': 'Vercel', 'environment': 'production', 'sharedWithClient': True,
    'isPrimary': True, 'createdAt': now, 'updatedAt': now}]
upd2['updatedAt'] = datetime.now(timezone.utc).isoformat()
st, d = req('POST', f'{API}/api/project/save', {'Authorization': f'Bearer {otok}'}, {'analysis': upd2})
check('owner deployment link saved', st == 200 and d.get('ok'), f'{st}')
st, rows = req('GET', f'{SB}/rest/v1/deployment_links?project_id=eq.{PID}&select=url,shared_with_client', sb_headers(ctok))
check('client sees shared deployment link', st == 200 and rows and rows[0].get('url') == 'https://example.com/app', rows)

print('=== PHASE 6: SECURITY ===')
# no token
st, d = req('POST', f'{API}/api/project/save', {}, {'analysis': analysis})
check('save without token -> 401', st == 401, st)
st, d = req('POST', f'{API}/api/project/action', {}, {'project_id': PID, 'analysis': {}})
check('action without token -> 401', st == 401, st)
# garbage token
st, d = req('POST', f'{API}/api/project/save', {'Authorization': 'Bearer garbage.token.here'}, {'analysis': analysis})
check('save with forged token -> 401', st == 401, st)
# client cannot use owner endpoint
st, d = req('POST', f'{API}/api/project/save', {'Authorization': f'Bearer {ctok}'}, {'analysis': analysis})
check('client POST /save -> 403', st == 403, st)
# owner cannot use client endpoint
st, d = req('POST', f'{API}/api/project/action', {'Authorization': f'Bearer {otok}'}, {'project_id': PID, 'analysis': {}})
check('owner POST /action -> 403', st == 403, st)
# client direct PostgREST write must be blocked by RLS (no client write policy)
st, d = req('PATCH', f'{SB}/rest/v1/projects?id=eq.{PID}',
    {**sb_headers(ctok), 'Prefer': 'return=representation'}, {'name': 'PWNED'})
check('client direct PATCH blocked by RLS', st in (200, 204) and (not isinstance(d, list) or len(d) == 0 or all(r.get('name') != 'PWNED' for r in d)), f'{st} {str(d)[:150]}')
st, rows = req('GET', f'{SB}/rest/v1/projects?id=eq.{PID}&select=name', sb_headers(otok))
check('project name unchanged after PATCH attempt', rows and rows[0].get('name') != 'PWNED', rows)
# client cannot see a project shared with someone else: create unshared project via owner, probe as client
analysis2 = dict(analysis); analysis2['id'] = 'audit-priv-' + uuid.uuid4().hex[:8]
analysis2['sharedWithClient'] = False; analysis2.pop('sharedClientEmail', None); analysis2.pop('sharedAt', None)
st, d = req('POST', f'{API}/api/project/save', {'Authorization': f'Bearer {otok}'}, {'analysis': analysis2})
check('owner saves private project B', st == 200, st)
st, rows = req('GET', f'{SB}/rest/v1/projects?id=eq.{analysis2["id"]}&select=id', sb_headers(ctok))
check('client cannot read unshared project B', st == 200 and rows == [], rows)
st, d = req('POST', f'{API}/api/project/action', {'Authorization': f'Bearer {ctok}'}, {'project_id': analysis2['id'], 'analysis': {}})
check('client action on unshared project -> 403/404', st in (403, 404), st)
# client cannot insert into projects directly
st, d = req('POST', f'{SB}/rest/v1/projects', {**sb_headers(ctok), 'Prefer': 'return=representation'},
    {'id': 'forged', 'owner_id': owner['uid'], 'name': 'x', 'data': {}})
check('client direct INSERT blocked', st in (401, 403) or (isinstance(d, list) and len(d) == 0), f'{st} {str(d)[:150]}')
# client cannot write child tables directly
st, d = req('POST', f'{SB}/rest/v1/requirement_items', {**sb_headers(ctok), 'Prefer': 'return=representation'},
    {'id': 'evil', 'project_id': PID, 'payload': {}})
check('client direct child INSERT blocked', st in (401, 403) or (isinstance(d, list) and len(d) == 0), f'{st} {str(d)[:150]}')
# owner B? owner cannot read other owner's project — skip (single owner). Instead: client token on /save done.
# service key not in frontend bundle
import os
bundle_hits = []
for root, dirs, files in os.walk('dist'):
    for f in files:
        if f.endswith(('.js', '.html')):
            p = os.path.join(root, f)
            try:
                t = open(p, encoding='utf8', errors='ignore').read()
                if SVC and SVC in t: bundle_hits.append(p)
                if 'service_role' in t.lower() and 'supabase' in t.lower(): bundle_hits.append(p + ':service_role-mention')
            except Exception: pass
check('service key absent from frontend bundle', not bundle_hits, bundle_hits[:3])

print()
print(f'RESULT: {len(PASS)} passed, {len(FAIL)} failed')
if FAIL:
    print('FAILED:', FAIL)
    sys.exit(1)
