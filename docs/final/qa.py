"""Local Sprint 4 QA. No remote writes or release transitions."""
import argparse
import contextlib
import platform
import hashlib
import json
import io
import os
from pathlib import Path
import re
import secrets
import shutil
import socket
import subprocess as sp
import sys
import tempfile
import time
from urllib.request import urlopen
from zipfile import ZipFile, ZIP_DEFLATED

docs = Path(__file__).resolve().parent
root = docs.parents[1]
tools = docs / "regression-drafts"
base = docs / "evidence/167/07e5d12"
local = root / "qa4"
metrics = ("lines","statements","branches","functions")

def git(*args):
    return sp.check_output(["git","-C",str(root),*args],text=True).strip()

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def write(path, data):
    path.write_text(json.dumps(data,indent=2),encoding="utf8")

def runtime():
    env=dict(os.environ, PYTHONUTF8="1", PYTHONDONTWRITEBYTECODE="1")
    for key in ["QA_REUSE_07","QA_SCANS","PYTHONOPTIMIZE"]:
        env.pop(key,None)
    node=Path(env.get("LOCALAPPDATA","."))/"Programs/Sprint4Node/node-v22.17.0-win-x64"
    if node.is_dir():
        env["PATH"]=str(node)+os.pathsep+env["PATH"]
    if (local/"py").is_dir():
        env["PYTHONPATH"]=str(local/"py")
        env["PLAYWRIGHT_BROWSERS_PATH"]=str(local/"browser")
    return env

@contextlib.contextmanager
def server(work, out, env):
    with tempfile.TemporaryDirectory() as tmp:
        with socket.socket() as sock:
            sock.bind(("127.0.0.1",0))
            port=sock.getsockname()[1]
        url=f"http://127.0.0.1:{port}"
        front=work/"src/frontend/dist"
        conf=dict(env,DB_PATH=str(Path(tmp)/"qa.db"),PORT=str(port),HOST="127.0.0.1",
                  STATIC_DIR=str(front),APP_URL=url,NODE_ENV="production",JWT_SECRET=secrets.token_hex(40),
                  SMTP_URL="",AUTH_TEST_TOKENS="off",REMINDER_INTERVAL_MINUTES="0")
        with (out/"server.log").open("ab") as log:
            proc=sp.Popen(["node","dist/server.js"],cwd=work/"src/backend",env=conf,stdout=log,stderr=log)
            try:
                for _ in range(100):
                    if proc.poll() is not None:
                        raise RuntimeError("Server stopped")
                    try:
                        if urlopen(url+"/health",timeout=2).status==200:
                            break
                    except OSError:
                        time.sleep(.25)
                else:
                    raise TimeoutError("health")
                if urlopen(url,timeout=5).read()!=(front/"index.html").read_bytes():
                    raise RuntimeError("Unexpected build")
                yield str(port),dict(env,QA_OUT=str(out),E2E_URL=url+"/",E2E_SHOTS=str(out/"shots"))
            finally:
                proc.terminate()
                proc.wait()

def stage(out, status, name, cmd, cwd, env):
    log=out/(name+".log")
    with log.open("wb") as stream:
        result=sp.run(cmd,cwd=cwd,env=env,stdout=stream,stderr=sp.STDOUT)
    text=log.read_text(encoding="utf8",errors="replace")
    ok=result.returncode==0
    if name=="smoke":
        match=re.search(r"(\d+)/(\d+) checks passed",text)
        ok=bool(ok and match and int(match[1])>=57 and match[1]==match[2])
    if name=="coverage" and ok:
        counts=json.loads((cwd/"coverage/coverage-summary.json").read_text())["total"]
        write(out/"coverage.json",counts)
        ok=all(counts[m]["pct"]>=50 for m in metrics)
    status[name]="REVIEW" if name=="matrix" and result.returncode==2 else "PASS" if ok else "FAIL"
    print(name,status[name],flush=True)
    write(out/"status.json",status)
    return ok

def suites(out,work,env,status,names):
    axe=Path(env.get("AXE_PATH",local/"axe411/node_modules/axe-core/axe.min.js")).resolve()
    scripts={"smoke":[work/"src/frontend/e2e/smoke_test.py"],
             "matrix":[tools/"matrix.py",out],"contrast":[tools/"contrast.py"],
             "account-switch":[tools/"browser_cases.py","--suite","account-switch"],
             "controls":[tools/"controls.py","--suite","account-switch"],
             "functional":[tools/"browser_cases.py","--suite","functional"],
             "reflow":[tools/"reflow.py"]}
    if "matrix" in names:
        if not axe.is_file() or sha(axe)!=json.loads((base/"revision.json").read_text())["axe"]:
            raise RuntimeError("Pin axe-core 4.11.1 to the verified baseline or review the version change")
    for name in names:
        with server(work,out,env) as (port,settings):
            cmd=[sys.executable,"-u",*scripts[name]]
            if name!="smoke":
                cmd.extend(["--port",port,"--axe",axe])
            stage(out,status,name,cmd,root,settings)

def run(work,out,env,status,mode):
    npm=shutil.which("npm.cmd" if os.name=="nt" else "npm",path=env["PATH"])
    if not npm:
        raise RuntimeError("npm unavailable")
    front,back=work/"src/frontend",work/"src/backend"
    for path in [back,front]:
        if not stage(out,status,"install-"+path.name,[npm,"ci","--no-fund","--no-audit"],path,env):
            return
    for path in [back,front]:
        if not stage(out,status,"build-"+path.name,[npm,"run","build"],path,env):
            return
    write(out/"assets.json",{p.relative_to(front/"dist").as_posix():sha(p) for p in (front/"dist").rglob("*") if p.is_file()})
    flags=["--no-file-parallelism","--testTimeout=30000"]
    if mode=="final":
        stage(out,status,"coverage",[npm,"run","test:coverage","--",*flags],front,env)
        names=["smoke","functional","matrix","contrast","account-switch","controls","reflow"]
    else:
        filters=["notify-across-tabs","notifications.test","notify-account-switch"] if mode=="160" else ["refresh.test","header-reflow"]
        stage(out,status,"targeted",[npm,"test","--",*filters,*flags],front,env)
        names=["account-switch","controls","functional"] if mode=="160" else ["reflow"]
    suites(out,work,env,status,names)

def package(out,mode,revision,status):
    summary=["# Frontend QA · HOLD", "",f"Mode {mode} · revision `{revision}`","",
             "The report separates the December 18 baseline and December 19 local pair. Only files in run describe this execution.",
             "Release approval, issue closure, deployment, Android and Narrator decisions require separate evidence.",
             "Omitted stages have no result. Review local screenshots and raw logs before sharing.",""]
    if mode=="prepare":
        summary+=["Baseline results are in docs/final/e2e-test-report.md. Start with docs/final/handover.md.",
                  "December 19 local pair passed 286/286 Vitest and 59/59 smoke. Integrated verification pending.",
                  "Manual Narrator PARTIAL / NOT VERIFIED. Physical Android NOT VERIFIED.",""]
    summary.extend(f"- {k} — {v}" for k,v in status.items())
    coverage=out/"coverage.json"
    if coverage.exists():
        totals=json.loads(coverage.read_text())
        summary+=["","## Coverage",""]+[f"- {m} {totals[m]['pct']}% (minimum 50%, target 95%)" for m in metrics]
    if (out/"summary.json").exists():
        summary+=["","## Accessibility",json.dumps(json.loads((out/"summary.json").read_text()))]
    (out/"RUN.md").write_text("\n".join(summary)+"\n",encoding="utf8")
    archive=out.with_suffix(".zip")
    paths=["docs/final","docs/sprint-3/FRONTEND_RTM.md","CONTRIBUTIONS.md",".github/workflows/e2e-smoke.yml"]
    # Use committed bytes to preserve historical SHA256SUMS across Windows line endings.
    raw=sp.check_output(["git","-C",str(root),"archive","--format=zip",json.loads((out/"revision.json").read_text())["qa"],*paths])
    with ZipFile(io.BytesIO(raw)) as source:
        files={n:source.read(n) for n in source.namelist() if not n.endswith("/")}
    for name,content in files.items():
        if name.endswith("/SHA256SUMS"):
            for line in content.decode().splitlines():
                digest,rel=line.split("  ",1)
                target=(Path(name).parent/rel).as_posix()
                if hashlib.sha256(files[target]).hexdigest()!=digest:
                    raise RuntimeError("Historical hash mismatch "+target)
    for p in out.rglob("*"):
        if p.is_file() and p.name!="server.log" and p.suffix in (".txt",".md",".csv",".json",".log",".png"):
            files["run/"+p.relative_to(out).as_posix()]=p.read_bytes()
    with ZipFile(archive,"x",ZIP_DEFLATED) as z:
        for name,p in sorted(files.items()):
            z.writestr(name,p)
        z.writestr("SHA256SUMS","".join(f"{hashlib.sha256(p).hexdigest()}  {name}\n" for name,p in sorted(files.items())))
    with ZipFile(archive) as z:
        if z.testzip() or any(z.read(n)!=p for n,p in files.items()):
            raise RuntimeError("Evidence verification failed")
    archive.with_suffix(".sha256").write_text(sha(archive)+"  "+archive.name+"\n")
    print(archive,flush=True)

def main():
    cli=argparse.ArgumentParser()
    cli.add_argument("mode",choices=["prepare","160","193","final"])
    cli.add_argument("revision",nargs="?",help="Full SHA or fetched Git ref. Required for new runs.")
    args=cli.parse_args()
    if sys.flags.optimize or (args.mode=="prepare") != (args.revision is None):
        cli.error("Use normal Python, prepare without revision or a test mode with an explicit revision")
    env=runtime()
    os.environ["PATH"]=env["PATH"]
    rev=json.loads((base/"revision.json").read_text())["revision"]
    if git("status","--porcelain","--","docs/final","docs/sprint-3/FRONTEND_RTM.md","CONTRIBUTIONS.md",".github/workflows/e2e-smoke.yml"):
        cli.error("QA documents or tests differ from the commit that would be packaged")
    if args.revision:
        ref=args.revision
        if re.fullmatch(r"pr-[1-9][0-9]*",ref):
            number=ref[3:]
            ref="refs/qa/review/"+number
            git("fetch","--no-write-fetch-head","origin",f"+refs/pull/{number}/head:{ref}")
        elif ref in ("develop","main"):
            git("fetch","--no-write-fetch-head","origin",f"refs/heads/{ref}:refs/remotes/origin/{ref}")
            ref="origin/"+ref
        elif not re.fullmatch("[a-f0-9]{40}",ref):
            cli.error("Use a full local SHA, develop, main or pr-N")
        rev=git("rev-parse","--verify","--end-of-options",ref+"^{commit}")
    out=local/"technical"/(time.strftime("qa-%Y%m%d-%H%M%S-")+args.mode+"-"+rev[:8]+"-"+secrets.token_hex(2))
    out.mkdir(parents=True)
    print(out,flush=True)
    status={}
    env["QA_REVISION"]=rev
    write(out/"revision.json",dict(revision=rev,mode=args.mode,qa=git("rev-parse","HEAD"),release="HOLD"))
    try:
        if args.mode=="prepare":
            status["Packaging only, no rerun"]="HOLD"
        else:
            write(out/"environment.json",dict(python=sys.version,platform=platform.platform(),node=sp.check_output(
                ["node","--version"],env=env,text=True).strip()))
            work=out.parent/("wt-"+secrets.token_hex(5))
            git("worktree","add","--detach",str(work),rev)
            if git("-C",str(work),"rev-parse","HEAD")!=rev:
                raise RuntimeError("Wrong worktree")
            run(work,out,env,status,args.mode)
    except BaseException:
        status["execution"]="INCOMPLETE"
        raise
    finally:
        write(out/"status.json",status)
        package(out,args.mode,rev,status)
    if args.mode!="prepare":
        if "FAIL" in status.values() or not status:
            raise SystemExit(1)
        if any(v!="PASS" for v in status.values()):
            raise SystemExit(2)

if __name__=="__main__":
    main()
