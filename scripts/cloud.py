"""Opt-in mobile media cache. The metadata collectors never add original files."""
import os,json,time,subprocess,tempfile,shutil,re
from pathlib import Path
from urllib import request,parse,error
from sync import fetch,graph,get_asset,numeric,MEDIA_TYPES,INDEX,ROOT
from removals import PROJECT
BASE=PROJECT+'/storage/v1/object/public/yushi-posts/archive/'
clock=0
identity=''
def read(req):
    with fetch(req,timeout=35) as r:return json.load(r)
def send(path,root,source):
    global clock,identity
    if time.monotonic()>=clock:
        url=os.environ['ACTIONS_ID_TOKEN_REQUEST_URL']
        url+=('&' if '?' in url else '?')+'audience=yushi-backup-celnrhxknhpprixkrztm'
        identity=read(request.Request(url,headers={'Authorization':'Bearer '+os.environ['ACTIONS_ID_TOKEN_REQUEST_TOKEN']}))['value']
        clock=time.monotonic()+150
    req=request.Request(PROJECT+'/functions/v1/archive-backup',data=path.read_bytes(),headers={'X-Archive-Identity':identity,'X-File':path.name,'X-Root':root,'X-Source':source,'Content-Type':'application/octet-stream'})
    with fetch(req,timeout=90) as r:
        if r.status not in (200,201):raise RuntimeError('Upload failed')
    return BASE+path.name

def encode(src,dest,size,video=False):
    # Keep aspect ratio and never upscale. The even dimensions allow H.264 4:2:0.
    scale=f"scale=w='min(iw,{size})':h='min(ih,{size})':force_original_aspect_ratio=decrease:force_divisible_by=2"
    args=['ffmpeg','-v','error','-nostdin','-protocol_whitelist','file,pipe','-i',str(src),'-map','0:v:0','-map_metadata','-1','-vf',scale+',setsar=1','-threads','2']
    if video:
        args+=['-map','0:a:0?','-c:v','libx264','-preset','veryfast','-pix_fmt','yuv420p','-crf','27','-maxrate','1100k','-bufsize','2200k','-fpsmax','30','-c:a','aac','-b:a','96k','-movflags','+faststart']
    else:args+=['-frames:v','1','-c:v','libwebp','-quality','78']
    subprocess.run(args+['-y',str(dest)],check=True,timeout=150,stderr=subprocess.DEVNULL)
    if not 0<dest.stat().st_size<=24000000:raise ValueError('Output too large')

def exclusions(settings):
    hidden=set(settings.get('trash',{}))|set(settings.get('removed',{}))
    for entry in settings.get("trash",{}).values():hidden.update(entry.get("members",[]))
    hidden.update(k for k,e in settings.get('edits',{}).items() if e.get('hidden'))
    for g in settings.get('groups',[]):
        if g['id'] in hidden or g.get('edit',{}).get('hidden'):hidden.update(g['members'])
    return hidden

def linked_ids(settings):
    # Evaluate the same curated categories, group membership and overrides as the site.
    code = """
const fs=require('fs'), Y=require('./curation.js')
const state=JSON.parse(fs.readFileSync(0,'utf8'))
const rows=Y.build(require('./archive.json'),require('./overrides.json'),state)
process.stdout.write(JSON.stringify(rows.filter(p=>Y.threadsFirst(p,state.backup)).flatMap(p=>p.members||[p.id])))
"""
    raw=subprocess.run(['node','-e',code],cwd=ROOT,input=json.dumps(settings),capture_output=True,text=True,check=True,timeout=45)
    return set(json.loads(raw.stdout))

def backup(rows,settings,seconds=220,owner=""):
    cfg=settings.get('backup',{})
    if cfg.get('enabled') is not True:return
    if not shutil.which('ffmpeg'):raise RuntimeError('ffmpeg unavailable')
    skip=cfg.get('skip',{});pick=cfg.get('pick',{})
    hidden=exclusions(settings)
    categories={k:e.get('categoryId') for k,e in settings.get('edits',{}).items()}
    for g in settings.get('groups',[]):
        if g.get('members'):
            category=g.get('edit',{}).get('categoryId',categories.get(g['members'][0]))
            categories.update({i:category for i in g['members']})
    linked=linked_ids(settings)
    print('Threads preview only:',len(linked),flush=True)
    focus=os.getenv('COMPARE_GALLERY','')
    shared={}
    if focus:
        import hashlib
        group=next((g for g in settings.get('groups',[]) if g['id']==focus),None)
        if not group:return
        rows=[p for p in rows if p['id'] in group['members']]
    if not focus and owner:
        if os.getenv('COVERS_ONLY')=='true' and Path('scripts/recheck.json').exists():
            from refine import refine
            reserved={k for k,v in settings.get('edits',{}).items() if any(v.get(field) for field in ['frame','cover','poster'])}
            reserved.update(i for g in settings.get('groups',[]) for i in g['members'])
            reserved.update(json.loads((ROOT/'visibility.json').read_text()))
            keys=linked-hidden-reserved-set(skip)
            refine(rows,keys & set(pick) if cfg.get('only') else keys,send)
            return
        make_covers(rows,cfg,hidden,categories,linked)
        if os.getenv('COVERS_ONLY')=='true':return
    todo=[]
    for post in rows:
        root=post['id']
        if root in hidden or root in skip:continue
        for item in [post,*post.get('replies',[])]:
            key=item['id']
            if key in hidden or key in skip:continue
            if root not in pick and key not in pick:continue
            if item is not post:
                if focus and item.get('pending'):
                    try:
                        info=graph(numeric(key),fields='id,username,replied_to,root_post')
                        def ref(field):
                            value=info.get(field) or {}
                            return str(value.get('id') if isinstance(value,dict) else value)
                        expected=str(post.get('api_id') or root)
                        item['directAuthor']=(info.get('username','').lower()==owner.lower() and ref('replied_to')==expected and ref('root_post') in (expected,'None'))
                        print('Direct author reply:',item['directAuthor'])
                    except (OSError,RuntimeError,ValueError,KeyError):
                        print('Could not verify reply');continue
                if not item.get('directAuthor'):continue
            if focus:
                for asset in item.get('media',[]):
                    try:
                        mid=numeric(asset.get('sourceId') or Path(asset['src']).stem)
                        with tempfile.TemporaryDirectory() as tmp:
                            raw=get_asset({'id':mid},[90000000,time.monotonic()+45],Path(tmp))
                            digest=hashlib.sha256((Path(tmp)/Path(raw['src']).name).read_bytes()).digest()
                            shared[digest]=asset
                    except (OSError,RuntimeError,ValueError,KeyError):continue
            if not item.get('pending') and all(m.get('thumb') for m in item.get('media',[])):continue
            todo.append((root,item))
    if not todo:return
    if focus:print('Compared with existing files:',len(shared))
    todo.sort(key=lambda t:t[1].get('timestamp',''),reverse=True)
    todo.sort(key=lambda t:(not(t[0] in pick or t[1]['id'] in pick),not t[1].get('pending')))
    print('Newest media first:',len(todo),'items',flush=True)
    start=time.monotonic()
    end=start+seconds;done=errors=0
    # Recheck curation during long runs. Resume with fresh selections on the next run.
    check_at=start+60
    limit=180 if seconds>=600 else 100
    for root,item in todo:
        if time.monotonic()>end or done>=limit or errors>=40:break
        if time.monotonic()>=check_at:
            try:
                latest=config(json.loads(INDEX.read_text()))
                if latest!=settings:
                    print('Archive settings changed; saving completed media now',flush=True)
                    break
            except (OSError,ValueError,KeyError,IndexError,RuntimeError):
                print('Could not recheck settings; saving completed media now',flush=True)
                break
            check_at=time.monotonic()+60
            print('Mobile media progress:',done,'deferred:',errors,flush=True)
        try:
            parent=numeric(item.get('api_id') or item['id'])
            assets=item.setdefault('media',[])
            if item.get('pending'):
                node=graph(parent,fields='id,media_type,media_url,children')
                children=node.get('children') or {}
                parts=(children.get('data',[]) if isinstance(children,dict) else children) if node.get('media_type') in ('CAROUSEL','CAROUSEL_ALBUM') else [node]
            else:parts=[dict(id=Path(m['src']).stem) for m in assets]
            if not parts:continue
            ordered=[]
            for part in parts:
                if time.monotonic()>end or done>=limit:break
                mid=numeric(part['id'])
                asset=next((m for m in assets if m.get('sourceId',Path(m['src']).stem)==mid),None)
                if not asset or not asset.get('thumb'):
                    with tempfile.TemporaryDirectory() as temp:
                        tmp=Path(temp)
                        if asset and re.fullmatch(r'media/[0-9]+\.[a-z0-9]+',asset['src']):
                            src=ROOT/asset['src'];video=asset['video']
                        else:
                            original=tmp/'original'; original.mkdir();raw=get_asset(part,[90000000,end],original)
                            src=original/Path(raw['src']).name;video=raw['video']
                        digest=None
                        if focus and not asset:
                            digest=hashlib.sha256(src.read_bytes()).digest()
                            if digest in shared:
                                ordered.append(dict(shared[digest],sourceId=mid))
                                print("Verified identical attachment; reused existing backup")
                                continue
                        thumb=tmp/(mid+'-sm.webp')
                        encode(src,thumb,420)
                        if not asset:
                            dest=tmp/(mid+('.mp4' if video else '.webp'))
                            encode(src,dest,1280 if video else 1800,video)
                            asset=dict(src=send(dest,root,item['id']),video=video)
                            assets.append(asset)
                        asset['thumb']=send(thumb,root,item['id'])
                        if digest:shared[digest]=asset
                        done+=1
                ordered.append(asset)
            if len(ordered)==len(parts):
                item['media']=ordered+[m for m in assets if m not in ordered]
                item['pending']=False
        except error.HTTPError as e:
            if e.code in (507,423,403,401):
                print('Backup stopped by storage or access policy',e.code);break
            errors+=1
        except (ValueError,RuntimeError,KeyError,OSError,subprocess.SubprocessError):errors+=1
    print('Mobile media finished:',done,'deferred:',errors)

def make_covers(rows,cfg,hidden,categories,linked):
    """Generate one small still per missing post. Never save the remote video."""
    from concurrent.futures import ThreadPoolExecutor
    from collections import Counter
    from threading import Event
    initial=os.getenv('COVERS_ONLY')=='true'
    end=time.monotonic()+(1850 if initial else 620)
    hot=set(json.loads((ROOT/'popular.json').read_text())['ids'])
    unavailable=set(json.loads(Path('scripts/visibility-checks.json').read_text()))
    skips=set(cfg.get('skip',{}))
    picks=set(cfg.get('pick',{}))
    stop=Event()
    media_types={'VIDEO','CAROUSEL','CAROUSEL_ALBUM','IMAGE'}
    blank_ids=set(["18044035880061287","18020905289346208","18054010706350080","18066791809830964","18040827419565034","18149943184399424","17903624838289173","18043825285955857","18066135505762221","18104716123577678","17882583183213758","18087731464735650","17850565488398449","18351332449150817","18177374302349756","18128191483440479","18061153118280653","18055518899142355","17864222850643764","18111892285887871","18061487060193663","17942874750227005","18058108706603454","17850497718355764","18393011626094955","18103133308678805","18068836010112158","18483396214063220","18035819051405126","18026577065441157","18116890337022191","18145966357383142","18010612154722216"])
    def blank(p):
        return (p.get('featureThumb') or '').removeprefix(BASE).split('-sm.')[0] in blank_ids
    def wanted(p):
        root=p['id']
        if root not in linked or root in hidden or root in unavailable or root in skips:return False
        # Keep trivia title-only in its folder. The home page needs a still
        # for each individually qualifying source, including inside a group.
        if cfg.get('only') and root not in picks:return False
        if categories.get(root)=='habits' and root not in hot and root not in picks:return False
        if p.get('media') or (p.get('featureThumb') and not blank(p)) or p.get('media_type') not in media_types:return False
        return True
    queue=sorted(filter(wanted,rows),key=lambda p:p.get('timestamp',''),reverse=True)
    queue.sort(key=lambda p:p['id'] not in hot)
    if not queue:return
    print('Missing thumbnail sources:',len(queue),flush=True)
    thumbs=True
    def lookup(key):
        nonlocal thumbs
        fields='id,media_type,media_url,children'
        if thumbs:
            try:return graph(numeric(key),fields=fields+',thumbnail_url')
            except RuntimeError as exc:
                if 'HTTP 400' not in str(exc):raise
                node=graph(numeric(key),fields=fields)
                thumbs=False
                return node
        return graph(numeric(key),fields=fields)
    def generate(post):
        root=post['id']
        if stop.is_set() or time.monotonic()>=end:return 'later'
        try:
            node=lookup(post.get('api_id') or root)
            children=node.get('children') or {}
            parts=children.get('data',[]) if isinstance(children,dict) else children
            with tempfile.TemporaryDirectory() as tmp:
                def convert(source):
                    # get_asset caches by ID. A rejected still must not mask the video.
                    with tempfile.TemporaryDirectory(dir=tmp) as work:
                        raw=get_asset(source,[90000000,end],Path(work))
                        src=Path(work)/Path(raw['src']).name
                        try:
                            encode(src,dest,420)
                        except subprocess.CalledProcessError:
                            args=['ffmpeg','-nostdin','-v','error','-threads','1','-filter_threads','1',
                                  '-protocol_whitelist','file,pipe','-err_detect','ignore_err','-i',str(src),
                                  '-map','0:v:0','-an','-sn','-dn','-map_metadata','-1',
                                  '-vf',"scale='min(420,iw)':'min(420,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2:in_range=auto:out_range=full,format=bgra,setsar=1",
                                  '-frames:v','1','-c:v','libwebp','-quality','78','-threads','1','-y',str(dest)]
                            res=subprocess.run(args,timeout=70,stderr=subprocess.PIPE)
                            if res.returncode:
                                msg=res.stderr.lower()
                                reason=next((k for k in ('invalid data','moov atom','decoder','color','unsupported','filter','dimensions','encoder') if k.encode() in msg),'decode')
                                raise ValueError(reason)
                        if not dest.exists() or not 0<dest.stat().st_size<=1000000 or dest.read_bytes()[8:12]!=b'WEBP':
                            raise ValueError('bad still')
                        def flat():
                            frame=subprocess.run(['ffmpeg','-v','error','-nostdin','-threads','1','-filter_threads','1','-i',str(dest),'-vf','scale=36:36','-frames:v','1','-pix_fmt','gray','-f','rawvideo','pipe:1'],capture_output=True,timeout=15).stdout
                            return len(frame)!=1296 or max(frame)-min(frame)<24
                        if flat():
                            if not raw.get('video'):raise ValueError('flat')
                            for t in ('0.85','2.5','0.25','5'):
                                res=subprocess.run(['ffmpeg','-nostdin','-v','error','-threads','1','-filter_threads','1','-protocol_whitelist','file,pipe','-ss',t,'-i',str(src),'-map','0:v:0','-an','-sn','-dn','-map_metadata','-1','-vf',"scale='min(420,iw)':'min(420,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2:in_range=auto:out_range=full,format=bgra,setsar=1",'-frames:v','1','-c:v','libwebp','-quality','78','-threads','1','-y',str(dest)],capture_output=True,timeout=40)
                                if not res.returncode and dest.exists() and 0<dest.stat().st_size<1000000 and not flat():break
                            else:raise ValueError('flat')
                # Retry only material belonging to this post.
                for candidate in (parts or [node])[:4]:
                    try:
                        mid=numeric(candidate['id'])
                        dest=Path(tmp)/(mid+'-sm.webp')
                        if candidate is not node and not candidate.get('thumbnail_url'):
                            try:candidate=lookup(mid)
                            except RuntimeError:
                                if not candidate.get('media_url'):raise
                        if candidate.get('thumbnail_url'):
                            try:convert(dict(id=mid,media_url=candidate['thumbnail_url']))
                            except (OSError,RuntimeError,ValueError,KeyError,subprocess.SubprocessError):
                                convert(candidate)
                        else:convert(candidate)
                        break
                    except (OSError,RuntimeError,ValueError,KeyError,subprocess.SubprocessError) as exc:
                        if isinstance(exc,error.HTTPError) and exc.code in (401,429):raise
                        if isinstance(exc,RuntimeError) and 'HTTP 429' in str(exc):raise
                        last=exc
                else:raise last
                if stop.is_set():return 'later'
                if blank(post):
                    dest=dest.rename(dest.with_name(root+'0002-sm.webp'))
                post['featureThumb']=send(dest,root,root)
                return 'saved'
        except error.HTTPError as exc:
            if exc.code in (401,423,507,429):stop.set()
            return 'http'+str(exc.code)
        except RuntimeError as exc:
            if 'HTTP 429' in str(exc):stop.set()
            return 'api'+str(exc).split('.')[0][:18]
        except (OSError,ValueError,TypeError,IndexError,KeyError,subprocess.SubprocessError) as exc:
            if isinstance(exc,ValueError) and str(exc) in ('invalid data','moov atom','decoder','color','unsupported','filter','dimensions','encoder','decode','flat','bad still','file limit'):return str(exc)
            return type(exc).__name__
    counts=Counter()
    with ThreadPoolExecutor(max_workers=6) as pool:
        for offset in range(0,len(queue),60):
            if stop.is_set() or time.monotonic()>=end:break
            batch=Counter(pool.map(generate,queue[offset:offset+60]))
            counts.update(batch)
            print('Thumbnail progress',dict(counts),flush=True)
            if batch['saved']==0 and batch['http403']>=10:break
            if counts['saved']==0 and offset>=120:break
            if offset%300==0:
                checkpoint=json.loads(INDEX.read_text())
                done={x['id']:x['featureThumb'] for x in queue if x.get('featureThumb')}
                for x in checkpoint['posts']:
                    if x['id'] in done:x['featureThumb']=done[x['id']]
                INDEX.write_text(json.dumps(checkpoint,ensure_ascii=False,indent=2)+'\n')
    print('Remaining source thumbnails:',len(queue)-counts['saved'],flush=True)
    if counts['saved']<len(queue):print('::warning::Some Threads thumbnails are still missing. See thumbnail progress above.')

def config(doc):
    req=request.Request(PROJECT+'/rest/v1/yushi_archive_edits?id=eq.1&select=state',headers={'apikey':doc['comments']['key'],'Cache-Control':'no-cache'})
    return read(req)[0]['state']
if __name__=='__main__':
    if 'GALLERY_REQUEST' in os.environ:
        matched=re.fullmatch(r'Check merged gallery ([0-9]{1,32})',os.environ['GALLERY_REQUEST'])
        if not matched:raise SystemExit('Invalid gallery ID')
        os.environ['COMPARE_GALLERY']=matched[1]
    data=json.loads(INDEX.read_text())
    if graph('me',fields='username')['username'].lower()!=data['account'].lower():
        raise RuntimeError('Account mismatch')
    backup(data['posts'],config(data),260 if os.getenv("COMPARE_GALLERY") else 100 if os.getenv('FIRST_CLOUD')=='true' else 660,owner=data['account'])
    data['siteBytes']=sum(p.stat().st_size for p in ROOT.rglob('*') if p.is_file() and p!=INDEX)
    INDEX.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
