"""Publish only the IDs of verified 1000+ posts. Resume bounded scans hourly."""
import os,json,time,re
from pathlib import Path
from urllib import request,error
from sync import API,INDEX,fetch

OUT=Path('docs/popular.json')
def read(path):
    req=request.Request(API+path,headers={'Authorization':'Bearer '+os.environ['THREADS_TOKEN']})
    try:
        with fetch(req,timeout=15) as response:
            return json.load(response)
    except error.HTTPError as e:
        try:
            detail=json.load(e).get('error',{})
            code=int(detail.get('code',0)); sub=int(detail.get('error_subcode',0))
        except Exception:
            code=sub=0
        print(f'::warning::Threads likes HTTP {e.code}, API code {code}, subcode {sub}.')
        if code==100 and sub==33:raise LookupError() from None
        raise RuntimeError('Insights unavailable') from None

def scan(doc,previous):
    if read('me?fields=id,username')['username'].lower()!=doc['account'].lower():
        raise RuntimeError('Wrong account')
    # Include published text posts, but never query private drafts.
    posts=list(doc['posts'])
    if doc.get('comments'):
        config=doc['comments']
        if config['url']=='https://celnrhxknhpprixkrztm.supabase.co':
            url=config['url']+'/rest/v1/yushi_inbox?select=item&status=eq.visible&limit=500'
            try:
                for offset in range(0,20000,500):
                    req=request.Request(url+'&offset='+str(offset)+'&order=id.asc',headers={'apikey':config['key']})
                    with fetch(req,timeout=8) as response:rows=json.load(response)
                    posts.extend(r['item'] for r in rows if r.get('item'))
                    if len(rows)<500:break
            except Exception:
                print('::warning::Published text index unavailable, continuing media archive.')
    from concurrent.futures import ThreadPoolExecutor
    from cloud import config, exclusions
    blocked=exclusions(config(doc)) if doc.get('comments') else set()
    posts.sort(key=lambda x:(x.get('timestamp') or x.get('date',''),str(x['id'])),reverse=True)
    keys={str(x['id']):str(x.get('api_id') or x['id']) for x in posts
          if str(x['id']) not in blocked and re.fullmatch(r'1[0-9]{16}',str(x.get('api_id') or x['id']))}
    stamps={str(x["id"]):x.get("timestamp") or x.get("date","") for x in posts}
    ids=list(keys)
    if not ids:return previous
    hot=set(previous.get('ids',[]))
    cursor=previous.get('next') if previous.get('order')=='desc' else None
    start=ids.index(cursor) if cursor in keys else 0
    if cursor and cursor not in keys and previous.get('before'):
        start=next((i for i,k in enumerate(ids) if stamps[k]<=previous['before']),0)
    print('Newest first: eligible',len(ids),'starting at',start,flush=True)
    deadline=time.monotonic()+145
    count=0
    def check(k):
        try:
            rows=read(keys[k]+'/insights?metric=likes')['data']
            value=next(row for row in rows if row.get('name')=='likes')['values'][0]['value']
            if type(value)!=int or value<0:raise ValueError()
            return value
        except LookupError:return -1
        except Exception:return None
    batch=list(dict.fromkeys(ids[:5]+ids[start:start+300]))
    with ThreadPoolExecutor(max_workers=3) as workers:
        for i in range(0,len(batch),3):
            if time.monotonic()>=deadline:break
            group=batch[i:i+3]
            values=list(workers.map(check,group))
            for key,value in zip(group,values):
                if value is None:continue
                if value>1000:hot.add(key)
                if ids[start]==key:start=(start+1)%len(ids)
                if value>=0:count+=1
            if None in values:break
    if not count and None in values:return previous
    print('Likes checked:',count,'pinned:',len(hot),'next offset:',start)
    return {'ids':sorted(hot),'next':ids[start],'order':'desc','before':stamps[ids[start]]}

if __name__=='__main__':
    if os.getenv('THREADS_TOKEN'):
        try:
            before=json.loads(OUT.read_text()) if OUT.exists() else {}
            after=scan(json.loads(INDEX.read_text()),before)
            if after!=before:OUT.write_text(json.dumps(after)+'\n')
        except Exception as exc:
            print('::warning::Likes not updated. Keeping previous verified pins.',type(exc).__name__)
    else:print('::warning::No Threads authorization configured.')


