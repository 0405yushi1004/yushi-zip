import json,os,re,time
from urllib import request,error
from pathlib import Path
from sync import fetch,INDEX
from removals import PROJECT
data=json.loads(Path('scripts/verified-cleanup.json').read_text())
rows=data['videos']
ids=[r[0] for r in rows]
assert len(set(ids))==len(ids) and all(re.fullmatch('[0-9]{15,20}',i) for i in ids)
published='https://0405yushi1004.github.io/yushi-zip/archive.json?verification='+os.environ['GITHUB_RUN_ID']
with fetch(published,timeout=45) as res:live=res.read().decode()
assert len(json.loads(live)['posts'])>4000
for content in (INDEX.read_text(),live):
    assert all(mid+'.mp4' not in content for mid in ids)
with fetch(request.Request(os.environ['ACTIONS_ID_TOKEN_REQUEST_URL']+'&audience=yushi-backup-celnrhxknhpprixkrztm',headers={'Authorization':'Bearer '+os.environ['ACTIONS_ID_TOKEN_REQUEST_TOKEN']}),timeout=30) as r:
    token=json.load(r)['value']
for offset in range(0,len(ids),100):
    batch=ids[offset:offset+100]
    req=request.Request(PROJECT+'/functions/v1/archive-backup',data=json.dumps(batch).encode(),headers={'X-Archive-Identity':token,'X-Verified-Cleanup':'videos','Content-Type':'application/json'})
    try:
        with fetch(req,timeout=65) as res:
            print('Removed videos:',json.load(res)['count'],flush=True)
    except error.HTTPError as exc:
        print('Storage response',exc.code)
        raise
