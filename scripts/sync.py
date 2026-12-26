"""Mirror a single authorized account. Run from repository root. No third-party packages."""
import os, re, json, datetime as dt
from pathlib import Path
from urllib import request, parse, error
from zoneinfo import ZoneInfo
from removals import aliases, removed_ids

ROOT = Path("docs")
INDEX = ROOT / "archive.json"
MEDIA = ROOT / "media"
API = 'https://graph.threads.net/v1.0/'
MAX_FILE = 90_000_000
MAX_SITE = 930_000_000
BATCH = 180_000_000
FIELDS = 'id,username,text,media_type,media_url,permalink,timestamp,children'
CATEGORIES = {'簽售':'簽售|簽名會|팬싸','直播':'直播|라이브|live','飯拍':'飯拍|直拍|fancam','翻譯':'翻譯|中譯|字幕|中文|中字|日翻|韓翻'}
MIME = {'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif','image/avif':'avif','video/mp4':'mp4','video/quicktime':'mov','video/webm':'webm'}

class Direct(request.HTTPRedirectHandler):
    def redirect_request(self,*args):
        raise ValueError("Redirect refused")

fetch = request.build_opener(Direct).open

def graph(path, **params):
    req = request.Request(API+path+'?'+parse.urlencode(params),headers={
        'Authorization':'Bearer '+os.environ['THREADS_TOKEN']})
    try:
        with fetch(req,timeout=35) as res:
            return json.load(res)
    except error.HTTPError as e:
        raise RuntimeError(f'Threads HTTP {e.code}. Check threads_basic and token expiry.') from None

def numeric(x):
    s = str(x)
    if not re.fullmatch('[0-9]+',s):
        raise ValueError('Unexpected Threads ID')
    return s

def pages():
    after = ''
    seen = set()
    while True:
        result = graph('me/threads',fields=FIELDS,limit=50,**({'after':after} if after else {}))
        yield result['data']
        paging = result.get('paging',{})
        if not paging.get('next'):
            break
        after = paging.get('cursors',{}).get('after') or parse.parse_qs(parse.urlsplit(paging['next']).query).get('after',[''])[0]
        if not after or after in seen:
            raise RuntimeError('Unexpected pagination. Previous archive retained.')
        seen.add(after)

def get_asset(node, quota):
    mid = numeric(node['id'])
    for ext in MIME.values():
        path = MEDIA/(mid+'.'+ext)
        if path.is_file() and path.stat().st_size:
            return dict(src='media/'+path.name,video=ext in ('mp4','mov','webm'))
    if quota[0]<=0:
        raise ValueError('batch limit')
    if not node.get('media_url'):
        node = graph(mid,fields='id,media_type,media_url')
    url = node['media_url']
    parsed = parse.urlsplit(url)
    host = parsed.hostname or ''
    if parsed.scheme!='https' or not host.endswith(('.cdninstagram.com','.fbcdn.net','.threads.net','.threads.com','.instagram.com')) or parsed.username or parsed.port not in (None,443):
        raise ValueError('Unrecognized media URL')
    with fetch(url,timeout=60) as response:
        ext = MIME[response.headers.get_content_type()]
        maximum = min(quota[0],MAX_FILE)
        length = int(response.headers.get('Content-Length','0'))
        if length>maximum:
            raise ValueError('file limit')
        data = response.read(maximum+1)
        if not data or len(data)>maximum or (length and len(data)!=length):
            raise ValueError('Incomplete or oversized file')
    path = MEDIA/(mid+'.'+ext)
    path.write_bytes(data)
    quota[0]-=len(data)
    return dict(src='media/'+path.name,video=ext in ('mp4','mov','webm'))

def record(node, old, quota):
    key = numeric(node['id'])
    when = dt.datetime.fromisoformat(node['timestamp'].replace('Z','+00:00')).astimezone(ZoneInfo('Asia/Taipei'))
    txt = node.get('text') or ''
    taglist = list(dict.fromkeys(re.findall(r'#([\w]+)',txt)))
    kind = next((k for k,v in CATEGORIES.items() if re.search(v,txt,re.I)), '物料')
    mode = node.get('media_type','')
    assets = list(old.get('media',[]))
    children = node.get('children') or {}
    items = children.get('data',[]) if isinstance(children,dict) else children
    if mode in ('IMAGE','VIDEO'):
        items = [node]
    pending = mode in ('CAROUSEL','CAROUSEL_ALBUM') and not items
    for m in items:
        try:
            asset = get_asset(m,quota)
            if asset not in assets:
                assets.append(asset)
        except (KeyError,ValueError,OSError):
            pending=True
    if pending:
        print(f'::warning::Media pending for {key} (size, CDN, format, or batch limit)')
    first = next((line.strip() for line in txt.splitlines() if line.strip()),'')
    return dict(id=key, date=when.date().isoformat(), timestamp=when.isoformat(),
                title=first[:42] or kind+' · '+when.strftime('%m/%d'), text=txt,
                tags=taglist or ['YUSHI'],category=kind,url=node.get('permalink') or old.get('url',''),
                media=assets,pending=pending)

def sync():
    data=json.loads(INDEX.read_text(encoding='utf8'))
    blocked=aliases()
    removed=set(blocked['ids'])
    if data.get('comments'):
        removed.update(removed_ids(data['comments']))
    excluded_codes=set(blocked['seeds'])
    account=data['account']
    if graph('me',fields='id,username')['username'].lower()!=account.lower():
        raise RuntimeError('Token account does not match the archive.')
    MEDIA.mkdir(exist_ok=True)
    used=sum(f.stat().st_size for f in ROOT.rglob('*') if f.is_file())
    quota=[min(BATCH,MAX_SITE-used)]
    records={row['id']:row for row in data['posts']}
    # Match manually indexed posts by permalink before their API IDs are known.
    seeded={row['seed']:row for row in records.values() if row.get('seed')}
    full=any(not row.get('api_id') for row in seeded.values()) or os.environ.get('FULL_SYNC')=='true' or not records or any(r.get('pending') for r in records.values())
    for page in pages():
        known=True
        for node in page:
            if node.get('username','').lower()!=account.lower():
                continue
            key=numeric(node['id'])
            code=parse.urlsplit(node.get('permalink') or '').path.rstrip('/').split('/')[-1]
            original=seeded.get(code) or next((v for v in seeded.values() if v.get('api_id')==key),None)
            if key in removed or code in excluded_codes or (original and original['id'] in removed):
                continue
            if original:
                row=record(node,original,quota)
                for field in ('id','seed','category','tags','title','icon'):
                    row[field]=original[field]
                row['api_id']=key
                if not row['text']:
                    row['text']=original['text']
                if original.get('preview') and row['text']==original['text']:
                    row['preview']=original['preview']
                records[row['id']]=row
            else:
                if key not in records:
                    known=False
                records[key]=record(node,records.get(key,{}),quota)
        if known and not full:
            break
    data['posts']=sorted(records.values(),key=lambda r:r['timestamp'],reverse=True)
    payload=json.dumps(data,ensure_ascii=False,indent=2)+'\n'
    if used-INDEX.stat().st_size+len(payload.encode())+max(0,min(BATCH,MAX_SITE-used)-quota[0])>950_000_000:
        raise RuntimeError('Storage near capacity. Move media before publishing.')
    INDEX.write_text(payload,encoding='utf8')
    print('Saved',len(records),'posts. Media pending:',sum(r['pending'] for r in records.values()))

if __name__=='__main__':
    sync()
