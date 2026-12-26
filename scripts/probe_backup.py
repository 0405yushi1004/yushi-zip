"""Verify that an empty, invalid object cannot be stored and that CI can authenticate."""
from cloud import send,Path,error
import tempfile
with tempfile.TemporaryDirectory() as directory:
    invalid=Path(directory)/'probe.invalid'
    invalid.touch()
    try:send(invalid,'1','1')
    except error.HTTPError as e:
        if e.code not in (400,423):raise RuntimeError('Backup check failed: '+str(e.code)) from None
        print('Cloud check:',e.code,'(no file written)')
    else:raise RuntimeError('Expected rejection')
