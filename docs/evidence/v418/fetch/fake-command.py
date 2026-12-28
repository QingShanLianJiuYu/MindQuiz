#!/usr/bin/python3 -I
"""No subprocess, network, Git implementation, credentials, or account operations."""
import json, os, sys, tempfile
from pathlib import Path

tool = Path(sys.argv[0]).name
args = sys.argv[1:]
case = os.environ["MQ_CASE"]
prompt = [os.environ.get(k) for k in ("GIT_TERMINAL_PROMPT", "GCM_INTERACTIVE")]
with open(os.environ["MQ_LOG"], "a") as f:
    print(json.dumps([case, tool, args if tool == "git" else args[:1], prompt]), file=f)
assert os.environ.get("GIT_ASKPASS") == "fake-configured-provider"
if args == ["--version"]:
    print({"node": "v22.0.0", "git": "git version 2.45.0"}[tool])
elif tool == "node" and args[:1] == ["-e"] and "mkdtempSync" in args[1]:
    print(tempfile.mkdtemp(dir=os.environ["TMPDIR"], prefix="offline test "))
elif tool == "git" and args[0] == "init":
    Path(args[-1]).mkdir()
elif tool == "git" and args == ["config", "--local", "core.autocrlf", "false"]:
    pass
elif tool == "git" and args[3] == "fetch":
    if prompt != ["0", "never"]:
        sys.exit(91)  # Prompt trap exits immediately, even for the original script.
    if case in ("empty", "missing", "configured"):
        sys.exit(47)
    Path("pin").write_text(args[-1])
elif tool == "git" and args[3] == "rev-parse":
    mismatch = case == "fetched" or (case == "head" and args[-1] == "HEAD^{commit}")
    print("0" * 40 if mismatch else Path("pin").read_text())
elif tool == "git" and args[3] == "checkout":
    lock = Path("scripts/candidate-build/package-lock.json")
    lock.parent.mkdir(parents=True)
    lock.write_text("synthetic invalid lock")
else:
    sys.exit(98)
