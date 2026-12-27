"""Only the account's own replies to its archived roots, and private text review."""
from sync import *
import sys

def stream(path, fields, since):
    args=dict(fields=fields,limit=50,since=since)
    seen=set()
    for _ in range(300):
        res=graph(path,**args)
        yield from res['data']
        paging=res.get('paging',{})
        if not paging.get('next'):return
        cursor=paging.get('cursors',{}).get('after') or parse.parse_qs(parse.urlsplit(paging['next']).query).get('after',[''])[0]
        if not cursor or cursor in seen:raise RuntimeError('Missing cursor')
        args['after']=cursor
        seen.add(cursor)
    raise RuntimeError('Page budget reached')

def deliver(rows):
    oidc=os.environ['ACTIONS_ID_TOKEN_REQUEST_URL']
    q=oidc+('&' if '?' in oidc else '?')+'audience=yushi-inbox-celnrhxknhpprixkrztm'
    req=request.Request(q,headers={'Authorization':'Bearer '+os.environ['ACTIONS_ID_TOKEN_REQUEST_TOKEN']})
    with fetch(req,timeout=25) as r:identity=json.load(r)['value']
    for i in range(0,len(rows),80):
        req=request.Request('https://celnrhxknhpprixkrztm.supabase.co/functions/v1/archive-inbox',
              data=json.dumps([dict(id=x['id'],item=x) for x in rows[i:i+80]],ensure_ascii=False).encode(),
              headers={'X-Archive-Identity':identity,'Content-Type':'application/json'})
        with fetch(req,timeout=50) as r:
            if r.status!=204:raise RuntimeError('Inbox rejected batch')

def read_public(doc):
    req=request.Request('https://celnrhxknhpprixkrztm.supabase.co/rest/v1/yushi_inbox?select=item',headers={'apikey':doc['comments']['key']})
    with fetch(req,timeout=30) as r:return {rep['id']:rep for row in json.load(r) for rep in row['item'].get('replies',[])}

def supplement():
    doc=json.loads(INDEX.read_text())
    name=doc['account'].lower()
    if graph('me',fields='id,username')['username'].lower()!=name:raise RuntimeError('Account mismatch')
    blocked=removed_ids(doc['comments'])|set(aliases()['ids'])
    roots={str(x.get('api_id') or x['id']):x for x in doc['posts'] if x['id'] not in blocked}
    since=int(dt.datetime(2025,1,1,tzinfo=TAIPEI).timestamp())
    private={}
    for n in stream('me/threads',FIELDS,since):
        if n.get('username','').lower()!=name or n.get('media_type')!='TEXT_POST' or not n.get('text','').strip():continue
        k=numeric(n['id'])
        if k not in blocked and k not in roots and created(n).timestamp()>=since:private[k]=record(n,{},[0,0])
    print('Text candidates:',len(private),flush=True)
    req=request.Request("https://celnrhxknhpprixkrztm.supabase.co/rest/v1/yushi_inbox?select=id",headers={"apikey":doc["comments"]["key"]})
    with fetch(req,timeout=30) as r:published={x["id"] for x in json.load(r)}
    parents={**roots,**private}
    quota=[max(0,min(120000000,920000000-sum(p.stat().st_size for p in ROOT.rglob('*') if p.is_file()))),time.monotonic()+380]
    existing={k:{v['id']:v for v in x.get('replies',[])} for k,x in parents.items()}
    count=0
    try:
        for n in stream('me/replies',FIELDS+',root_post,replied_to',START):
            if n.get('username','').lower()!=name or created(n)<FIRST_DAY:continue
            root=n.get('root_post') or n.get('replied_to') or {}
            parent=str(root.get('id') if isinstance(root,dict) else root)
            if parent not in parents or n['id'] in blocked:continue
            if n.get('media_type') not in MEDIA_TYPES and not n.get('text'):continue
            x=record(n,existing[parent].get(n['id'],{}),[0,0])
            target=n.get('replied_to') or {}
            x['directAuthor']=str(target.get('id') if isinstance(target,dict) else target)==parent
            existing[parent][x['id']]=x
            count+=1
    except (RuntimeError,OSError,KeyError,ValueError) as e:
        print('::warning::Replies incomplete:',str(e)[:30] if isinstance(e,RuntimeError) else type(e).__name__)
    for k,root in parents.items():
        if existing[k]:root['replies']=sorted(existing[k].values(),key=lambda v:v['timestamp'])
        root['tags']=[t for t in root.get('tags',[]) if t.casefold()!='yushi']
    print('Matched author supplements:',count,'pending media:',sum(r['pending'] for group in existing.values() for r in group.values()),flush=True)
    if published:
        import cloud
        prior=read_public(doc)
        approved=[private[k] for k in published if k in private]
        for row in approved:
            for reply in row.get('replies',[]):
                if reply['id'] in prior:
                    for field in ['media','pending']:reply[field]=prior[reply['id']][field]
        cloud.backup(approved,cloud.config(doc),60)
    deliver(list(private.values()))
    INDEX.write_text(json.dumps(doc,ensure_ascii=False,indent=2)+'\n')
    print('Private review synchronized',len(private),flush=True)

if __name__=='__main__':
    try:supplement()
    except Exception as e:
        print('::error::Supplement sync failed',type(e).__name__,getattr(e,'code',''))
        sys.exit(1)

