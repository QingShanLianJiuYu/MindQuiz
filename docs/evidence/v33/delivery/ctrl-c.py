"""Smoke-test the owner command under a Linux pseudo-terminal with a real Ctrl+C."""
import argparse, json, os, pathlib, pty, re, select, signal, socket, tempfile, time, urllib.request, urllib.parse

arguments = argparse.ArgumentParser()
arguments.add_argument('scope', choices=['five','six','v32'])
options = arguments.parse_args()
scope = options.scope
expected = next(p for p in json.loads(pathlib.Path('docs/evidence/v32/final/profiles.json').read_text())['profiles'] if p['name']==scope)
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
            match=re.search(rb'http://127\.0\.0\.1:(\d+)/candidate/',data)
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
        readback=list(pathlib.Path(outer).glob('mindquiz-*/preview/receipt.json'))
        assert len(readback)==1,readback
        receipt=json.loads(readback[0].read_text())
        assert receipt['source']['commit']=='88ad931188ad04a1eaab490e167144fd4a151fbe'
        assert receipt['testIds']==expected['catalog']
        assert receipt['staticFileCount']==expected['file_count']
        assert receipt['manifestSha256']==expected['manifest_sha256']
    finally:
        if not stopped:
            os.killpg(child,signal.SIGTERM)
            os.waitpid(child,0)
        os.close(fd)
assert not pathlib.Path(outer).exists()
print(json.dumps(dict(scope=scope, manifest=receipt['manifestSha256'], response=response.status, ctrlC=True,
    pwshExit=os.waitstatus_to_exitcode(status), listenerClosed=True, scratchRemoved=True)))
