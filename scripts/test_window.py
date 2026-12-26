import datetime as dt
import os,json,tempfile
from pathlib import Path
from unittest.mock import patch
import sync

def test():
    def node(i,stamp,kind):
        return {'id':str(i),'media_type':kind,'timestamp':stamp,'username':'account',
                'permalink':'https://www.threads.com/@account/post/'+str(i),'text':'fixture'}
    edge='2024-11-30T16:00:00+0000'
    old='2024-11-30T15:59:59+0000'
    now='2026-12-26T10:00:00+0900'
    assert sync.START==int(dt.datetime(2024,11,30,16,tzinfo=dt.timezone.utc).timestamp())
    page=[node(1,old,'VIDEO'),node(2,edge,'IMAGE'),node(3,now,'TEXT_POST'),
          node(4,now,'VIDEO'),node(5,now,'CAROUSEL_ALBUM'),node(6,now,'UNKNOWN')]
    page[4]['children']={'data':[{'id':'77'}]}
    assets=[]
    def asset(n,quota):
        assets.append(n['id'])
        return dict(src='media/'+n['id']+'.jpg',video=False)
    def graph(path,**args):
        if path=='me':return {'username':'account'}
        assert args['since']==sync.START
        return {'data':page}
    cwd=os.getcwd()
    with tempfile.TemporaryDirectory() as tmp:
        try:
            os.chdir(tmp)
            Path('docs').mkdir();Path('scripts').mkdir()
            sync.INDEX.write_text('{"account":"account","posts":[]}')
            with patch.object(sync,'graph',graph),patch.object(sync,'get_asset',asset):
                sync.sync()
                items=json.loads(sync.INDEX.read_text())['posts']
                assert {x['id'] for x in items}=={'2','4','5'}
                assert assets==['2','4','77']
                assert items[-1]['date']=='2024-12-01'
                def windows(until=None):
                    if until:
                        assert until==int(dt.datetime(2025,12,4,tzinfo=dt.timezone.utc).timestamp())+1
                        yield [node(21,edge,'IMAGE'),node(22,old,'VIDEO')]
                    else:
                        for i in range(7,0,-1):
                            yield [node(100+i,'2025-12-0'+str(i)+'T00:00:00Z','IMAGE')]
                sync.PROGRESS.write_text('{}')
                with patch.object(sync,'pages',windows),patch.dict(os.environ,{'FIRST_BATCH':'true','FULL_SYNC':'false'}):
                    sync.sync()
                    assert 'until' in json.loads(sync.PROGRESS.read_text())
                    sync.sync()
                    assert json.loads(sync.PROGRESS.read_text())['complete']
                    ids={x['id'] for x in json.loads(sync.INDEX.read_text())['posts']}
                    assert '21' in ids and '22' not in ids
        finally:os.chdir(cwd)
if __name__=='__main__':test()
