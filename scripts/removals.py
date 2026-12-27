"""Apply owner-approved removals to the current archive, never to Threads."""
import json
import re
from pathlib import Path
from urllib import request, parse

INDEX = Path('docs/archive.json')
ALIASES = Path('scripts/removed-aliases.json')
PROJECT = 'https://celnrhxknhpprixkrztm.supabase.co'
MEDIA_NAME = re.compile(r'media/[0-9]+\.(jpg|png|webp|gif|avif|mp4|mov|webm)')

class NoRedirect(request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        raise ValueError("Unexpected database redirect")

def removed_ids(config):
    if config['url'].rstrip('/') != PROJECT or not config['key'].startswith('sb_publishable_'):
        raise ValueError('Archive database mismatch')
    url = PROJECT+'/rest/v1/yushi_archive_edits?id=eq.1&select=removed:state->removed'
    req = request.Request(url,headers={'apikey':config['key'],'Cache-Control':'no-cache'})
    with request.build_opener(NoRedirect).open(req,timeout=20) as res:
        rows = json.load(res)
    if len(rows)!=1 or 'removed' not in rows[0]:
        raise ValueError('Archive state missing')
    entries=rows[0]['removed']
    if entries is None: return set()
    if not isinstance(entries,dict) or not all(v is True and re.fullmatch('[0-9]{1,32}',k) for k,v in entries.items()):
        raise ValueError('Malformed removal list')
    return set(entries)

def shortcode(row):
    return row.get('seed') or parse.urlsplit(row.get('url') or '').path.rstrip('/').split('/')[-1]

def aliases():
    return json.loads(ALIASES.read_text()) if ALIASES.exists() else {'ids':[], 'seeds':[]}

def cleanup():
    data=json.loads(INDEX.read_text())
    ids=removed_ids(data['comments'])
    prior=aliases()
    ids.update(prior['ids'])
    seeds=set(prior['seeds'])
    for row in data['posts']:
        if row['id'] in ids or row.get('api_id') in ids:
            if row.get('api_id'): ids.add(row['api_id'])
            if row.get('seed'): seeds.add(row['seed'])
    keep=[];discard=[]
    for row in data['posts']:
        drop=row['id'] in ids or row.get('api_id') in ids or shortcode(row) in seeds
        (discard if drop else keep).append(row)
    if not discard:return
    def refs(rows):
        return {m['src'] for parent in rows for p in [parent,*parent.get('replies',[])] for m in p.get('media',[]) if m.get('src')}
    exclusive=refs(discard)-refs(keep)
    overrides=INDEX.with_name('overrides.json')
    edits=json.loads(overrides.read_text()) if overrides.exists() else {}
    for row in discard: edits.pop(row['id'],None)
    for edit in edits.values():exclusive-=refs([edit])
    if isinstance(edits,dict) and overrides.exists() and edits!=json.loads(overrides.read_text()):
        overrides.write_text(json.dumps(edits,ensure_ascii=False,indent=2)+'\n')
    if (INDEX.parent/'media').is_symlink():raise ValueError('Unexpected media folder')
    for src in exclusive:
        if MEDIA_NAME.fullmatch(src):
            (INDEX.parent/src).unlink(missing_ok=True)
            if src.endswith('.mp4'):
                (INDEX.parent/(src[:-4]+'_frame.webp')).unlink(missing_ok=True)
    data['posts']=keep
    INDEX.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
    ALIASES.write_text(json.dumps({'ids':sorted(ids),'seeds':sorted(seeds)},indent=2)+'\n')
    print('Removed',len(discard),'posts from the active archive')

if __name__=='__main__':cleanup()

