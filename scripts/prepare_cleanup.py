from sync import INDEX, graph, json, os, request, fetch, Path, parse
from cloud import exclusions, linked_ids, BASE
from concurrent.futures import ThreadPoolExecutor
from collections import Counter
import re

doc=json.loads(INDEX.read_text())
def config():
    a=doc['comments']
    req=request.Request(a['url']+'/rest/v1/yushi_archive_edits?id=eq.1&select=revision,state',headers={'apikey':a['key']})
    with fetch(req,timeout=20) as f:return json.load(f)[0]
snap=config()
state=snap['state']
linked=linked_ids(state)-exclusions(state)
denied=set(json.loads(Path('scripts/visibility-checks.json').read_text()))
settings=json.dumps(state)+Path('docs/overrides.json').read_text()
pick=set(state['backup']['pick'])
for g in state['groups']:
    if set(g['members'])&pick or g['id'] in pick:pick.update(g['members'])
owner=doc['account'].lower()
assert graph('me',fields='username')['username'].lower()==owner
def videos(p):
    return [m for m in p['media'] if m.get('video') and m['src'].startswith(BASE) and re.fullmatch(r'\d{15,20}\.mp4',m['src'][len(BASE):])]
allitems=[(p,x) for p in doc['posts'] for x in [p]+p.get('replies',[]) if videos(x)]
freq=Counter(m['src'] for p,x in allitems for m in videos(x))
def path(u):return parse.urlsplit(u).path.rstrip('/').split('/')[-1]
def verify(pair):
    p,x=pair
    rid=p.get('api_id') or p['id']
    key=x.get('api_id') or x['id']
    if p['id'] not in linked or {p['id'],rid,x['id'],key}&(pick|denied):return []
    if x is not p and not x.get('directAuthor'):return []
    if not re.fullmatch(r'https://(www\.)?threads\.(com|net)/@[\w.]+/post/[\w-]+/?',x['url']):return []
    try:
        if x is not p:
            parent=graph(rid,fields='id,permalink')
            if path(parent['permalink'])!=path(p['url']):return []
        data=graph(key,fields='id,username,media_type,media_url,children,permalink')
        if data['id']!=key or data['username'].lower()!=owner or path(data['permalink'])!=path(x['url']):return []
        if data['media_type']=='VIDEO' and data.get('media_url'):live={key}
        else:
            children=data.get('children') or {}
            live={a['id'] for a in (children.get('data',[]) if isinstance(children,dict) else children)}
        eligible=[]
        for m in videos(x):
            mid=Path(m['src']).stem
            if mid not in live or freq[m['src']]!=1 or mid+'.mp4' in settings:continue
            if m.get('thumb')!=BASE+mid+'-sm.webp':continue
            eligible.append(m)
        return eligible
    except (OSError,RuntimeError,ValueError,KeyError,TypeError):return []
manifest=[]
with ThreadPoolExecutor(4) as executor:
    for (p,x),matches in zip(allitems,executor.map(verify,allitems)):
        if not matches:continue
        first=x['media'][0]
        if first in matches:
            x.setdefault('featureThumb',first['thumb'])
            if x is not p and not p['media']:p.setdefault('featureThumb',first['thumb'])
        for m in matches:
            manifest.append([Path(m['src']).stem,p['id'],x['id']])
            x['media'].remove(m)
        x['pending']=True
assert config()==snap
serialized=json.dumps(doc,ensure_ascii=False,separators=(',',':'))
assert all(mid+'.mp4' not in serialized for mid,p,x in manifest)
print('Verified videos:',len(manifest),'of',len(freq),'revision',snap['revision'])
assert manifest
INDEX.write_text(serialized+'\n')
Path('scripts/verified-cleanup.json').write_text(json.dumps(dict(revision=snap['revision'],videos=manifest))+'\n')
