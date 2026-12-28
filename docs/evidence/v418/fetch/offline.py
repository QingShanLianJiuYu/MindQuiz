"""Linux-only, no external commands besides isolated pwsh with a stub-only PATH."""
from pathlib import Path
import json, re, shutil, subprocess, sys, tempfile

here = Path(__file__).resolve().parent
pwsh = Path(shutil.which("pwsh")).resolve()
baseline = "--baseline" in sys.argv[1:]
script = Path(sys.argv[1]).resolve()
source = script.read_text()
pins = re.findall(r"\$commit = '([0-9a-f]{40})'", source)
assert len(pins) == 2 and "($options + @('fetch', '--quiet', '--no-tags', '--depth=1', $repository, $commit))" in source
with tempfile.TemporaryDirectory() as tmp:
    work = Path(tmp)
    bin_dir = work / "bin"
    bin_dir.mkdir()
    for name in ["git", "node", "tar", "zip", "npm"]:
        fake = bin_dir / name
        shutil.copyfile(here / "fake-command.py", fake)
        fake.chmod(0o700)
    log = work / "events.jsonl"
    env = dict(HOME=tmp, TMPDIR=tmp, PATH=str(bin_dir), XDG_CONFIG_HOME=tmp, XDG_CACHE_HOME=tmp,
               DOTNET_EnableDiagnostics="0", POWERSHELL_UPDATECHECK="Off", POWERSHELL_TELEMETRY_OPTOUT="1",
               MQ_FAKE_ONLY="1", MQ_FAKE_BIN=str(bin_dir), MQ_LOG=str(log), GIT_ASKPASS="fake-configured-provider")
    if not baseline:
        env.update(GIT_TERMINAL_PROMPT="", GCM_INTERACTIVE="")
    result = subprocess.run([str(pwsh), "-NoLogo", "-NoProfile", "-NonInteractive", "-File",
                             str(here / "probe.ps1"), str(script), *(["-Baseline"] if baseline else [])],
                            env=env, cwd=tmp, stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=90)
    if result.returncode:
        raise RuntimeError(result.stdout + result.stderr)
    events = [json.loads(line) for line in log.read_text().splitlines()]
    cases = {"baseline": [None, None]} if baseline else {
        "empty": ["", ""], "missing": [None, None], "configured": ["1", "auto"], "fetched": ["1", None],
        "head": [None, "always"], "lock": ["0", "never"]}
    reports = [json.loads(line) for line in result.stdout.splitlines()]
    assert [r["case"] for r in reports] == list(cases)
    for report in reports:
        key = report["case"]
        prior = cases[key]
        calls = [(tool, argv, pair) for k,tool,argv,pair in events if k == key]
        assert [c[1][0] for c in calls[:5]] == ["--version","--version","-e","init","config"]
        assert all(pair == prior for _,_,pair in calls[:5] + calls[6:])
        assert calls[5][2] == (prior if baseline else ["0", "never"])
        pin = pins[1] if report["scope"] == "pair-turn" else pins[0]
        options = calls[5][1][:3]
        assert options[:2] == ["--no-replace-objects", "-c"] and options[2].startswith("core.hooksPath=")
        assert all(tool == "git" and argv[:3] == options for tool,argv,_ in calls[5:])
        assert calls[5][1][3:] == ["fetch","--quiet","--no-tags","--depth=1",
                                  "https://github.com/QingShanLianJiuYu/MindQuiz.git",pin]
        expected = []
        if key in ("fetched","head","lock"):
            expected.append(["rev-parse","--verify","FETCH_HEAD^{commit}"])
        if key in ("head","lock"):
            expected.extend([["checkout","--quiet","--detach",pin],["rev-parse","--verify","HEAD^{commit}"]])
        assert [argv[3:] for _,argv,_ in calls[6:]] == expected
        print(json.dumps(dict(case=key, scope=report["scope"], pin=pin, callerRestored=report["restored"],
                         fetchPrompt=calls[5][2], afterFetch=[args[0] for args in expected],
                         failure=report["failure"].replace(str(bin_dir), "<stub>"))))
