"""Reconcile original posts; never remove data or modify editor settings."""
import json, os, time
from pathlib import Path
from urllib import error
from sync import graph, INDEX, START, parse, created
from collections import Counter

STATE = Path('scripts/visibility-checks.json')
PUBLIC = Path('docs/visibility.json')

def listing(start, end):
    params = dict(fields='id,timestamp', since=start-1, until=end+1, limit=100)
    ids, cursors = set(), set()
    for _ in range(30):
        page = graph('me/threads', **params)
        if not isinstance(page.get('data'), list):
            raise ValueError('Invalid list')
        for item in page['data']:
            ids.add(str(item['id']))
        paging = page.get('paging', {})
        if not paging.get('next'):
            return ids
        after = paging.get('cursors', {}).get('after') or parse.parse_qs(
            parse.urlsplit(paging['next']).query).get('after', [''])[0]
        if not after or after in cursors:
            raise ValueError('Incomplete pagination')
        cursors.add(after)
        params['after'] = after
    raise ValueError('Page limit reached')

def missing(key):
    try:
        item = graph(key, fields='id,timestamp')
        return False if item.get('id') == key else None
    except RuntimeError as exc:
        cause = exc.__context__
        if not isinstance(cause, error.HTTPError) or cause.code != 400:
            return None
        info = json.load(cause).get('error', {})
        if info.get('is_transient'):
            return None
        code, sub = info.get('code'), info.get('error_subcode')
        if (code == 100 and sub == 33) or code == 803:
            return True
        if code == 100 and 'unsupported get request' in str(info.get('message','')).lower():
            return True
        print('Unconfirmed API response', code, sub)
        return None

def reconcile(records, counts, now, run):
    # Complete each time window independently. Require healthy nearby controls.
    windows = {}
    for key, stamp in records.items():
        if START <= stamp <= now-900:
            day = (stamp-START)//(28*86400)
            windows.setdefault(day, set()).add(key)
    stats = Counter()
    for day, keys in sorted(windows.items(), reverse=True):
        start = START+day*28*86400
        try:
            live = listing(start, min(now,start+28*86400))
            controls = live & keys
            if not controls and len(keys)<=12:
                nearby=listing(max(START,start-7*86400),min(now,start+35*86400))
                controls=nearby & records.keys()
                live.update(nearby)
            if not controls or len(keys-live)>max(12,len(keys)//4):
                stats['incomplete'] += 1
                continue
            stats['checked'] += len(keys)
            for key in keys & live:
                counts.pop(key,None)
            absent = keys-live
            if not absent:
                continue
            if missing(sorted(controls)[0]) is not False:
                stats['incomplete'] += 1
                continue
            for key in sorted(absent):
                previous = counts.get(key, {})
                status = missing(key)
                if status is False:
                    counts.pop(key,None)
                elif status is None:
                    stats['uncertain'] += 1
                elif previous.get('run') != run and now-previous.get('at',0)>=900 and previous.get('n',0)<2:
                    counts[key] = dict(n=previous.get('n',0)+1,at=now,run=run)
        except (OSError, RuntimeError, ValueError, KeyError, TypeError, AttributeError):
            stats['incomplete'] += 1
    print('Visibility scan',dict(stats),flush=True)
    if not stats['checked']:
        raise RuntimeError('No complete window; retaining prior status')

def main():
    archive = json.loads(INDEX.read_text())
    if graph('me',fields='id,username')['username'].lower()!=archive['account'].lower():
        raise RuntimeError('Account mismatch')
    rows = archive['posts'][:]
    if archive.get('comments'):
        from sync import request, fetch
        config=archive['comments']
        url=config['url'].rstrip('/')+'/rest/v1/yushi_inbox?select=item&status=eq.visible&order=id.desc&limit=500'
        try:
            for offset in range(0,50000,500):
                with fetch(request.Request(url+'&offset='+str(offset),headers={'apikey':config['key']}),timeout=15) as res:
                    batch=json.load(res)
                rows.extend(entry['item'] for entry in batch)
                if len(batch)<500:break
        except (OSError,ValueError,KeyError):
            print('Text inbox unavailable; preserving previous status')
    records = {}
    for row in rows:
        key = str(row.get('api_id') or row['id'])
        if key.isdecimal() and row.get('timestamp') and not row.get('manual'):
            records[key] = int(created(row).timestamp())
    counts = json.loads(STATE.read_text())
    reconcile(records,counts,int(time.time()),os.environ['GITHUB_RUN_ID'])
    hidden = sorted(k for k,v in counts.items() if v['n']>=2)
    print('Visibility pending',len(counts)-len(hidden),'hidden',len(hidden))
    STATE.write_text(json.dumps(counts,sort_keys=True,indent=2)+'\n')
    PUBLIC.write_text(json.dumps(hidden)+'\n')

if __name__=='__main__':
    main()
