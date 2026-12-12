"""Smoke-test the owner command under a Linux pseudo-terminal with a real Ctrl+C."""
import argparse, json, os, pathlib, pty, re, select, signal, socket, tempfile, time, urllib.request, urllib.parse

arguments = argparse.ArgumentParser()
arguments.add_argument('scope', choices=['five','six','v32','workbench','night-shop','resume-task','pair-turn'])
options = arguments.parse_args()
scope = options.scope
pair = scope == "pair-turn"
expected = {"manifest_sha256":"0ed2d1ae4bb94f9a8f2371b26e25d2b70ccaee77368d768a55efaa1673453d5d"} if pair else next(p for p in json.loads(pathlib.Path('docs/evidence/v35/compact/profiles.json').read_text())['profiles'] if p['name']==('v32' if scope=='workbench' else scope))
packaged = scope in ('five', 'six', 'v32')
route = '/candidate/research/pair-turn/' if pair else '/candidate/' if packaged else '/content-inspector/' if scope == 'workbench' else '/'
with tempfile.TemporaryDirectory(prefix='心测 体验 ') as outer:
    child, fd = pty.fork()
    if child == 0:
        os.environ['TMPDIR'] = outer
        os.execvp('pwsh', ['pwsh','-NoLogo','-NoProfile','-File','scripts/candidate-delivery/Rebuild-MindQuiz.ps1','-Scope',scope])
    stopped=False
    try:
        data=b''
        deadline=time.monotonic()+200
        while time.monotonic()<deadline:
            if not select.select([fd], [], [], 1)[0]:
                continue
            try:
                chunk=os.read(fd, 4096)
            except OSError:
                break
            if not chunk:
                break
            data+=chunk
            match=re.search(rb'http://127\.0\.0\.1:(\d+)' + route.encode(),data)
            if match:
                break
        else:
            raise TimeoutError(data)
        assert match,data
        page=match[0].decode()
        assert expected['manifest_sha256'].encode() in data, data
        response=urllib.request.build_opener(urllib.request.ProxyHandler({})).open(page,timeout=5)
        assert response.status==200 and response.read()
        os.write(fd,b'\x03')
        for _ in range(60):
            result,status=os.waitpid(child,os.WNOHANG)
            if result:
                stopped=True
                break
            time.sleep(.1)
        assert stopped
        with socket.socket() as probe:
            probe.settimeout(2)
            assert probe.connect_ex(('127.0.0.1',int(match[1])))!=0
        if pair:
            files=list(pathlib.Path(outer).glob('mindquiz-*/source/scripts/candidate-build'))
            assert len(files)==1 and not (files[0]/'node_modules').exists()
            assert not list(pathlib.Path(outer).glob('mindquiz-*/delivery/*.zip'))
            assert b'be2e3ad0f3bf5b5bc866e0a87c3197d854cfc75b' in data
        elif packaged:
            readback=list(pathlib.Path(outer).glob('mindquiz-*/preview/receipt.json'))
            assert len(readback)==1,readback
            receipt=json.loads(readback[0].read_text())
            assert receipt['source']['commit']=='86e0f4cab5f0def4a6ad58f916bd59c8a9ec3122'
            assert receipt['testIds']==expected['catalog']
            assert receipt['staticFileCount']==expected['file_count']
            assert receipt['manifestSha256']==expected['manifest_sha256']
        else:
            assert not list(pathlib.Path(outer).glob('mindquiz-*/delivery/*.zip'))
            readback=list(pathlib.Path(outer).glob('mindquiz-*/preview/internal-manifest.json'))
            assert len(readback)==1
            manifest=json.loads(readback[0].read_text())
            assert manifest['testIds']==expected['catalog']
            assert len(manifest['files'])+1==expected['file_count']
    finally:
        if not stopped:
            os.killpg(child,signal.SIGTERM)
            os.waitpid(child,0)
        os.close(fd)
assert not pathlib.Path(outer).exists()
print(json.dumps(dict(scope=scope, manifest=expected['manifest_sha256'], response=response.status, ctrlC=True,
    pwshExit=os.waitstatus_to_exitcode(status), listenerClosed=True, scratchRemoved=True)))
