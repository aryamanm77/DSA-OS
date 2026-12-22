"""Test C events against actual responses using an isolated local server."""
import json, os, subprocess, tempfile, time, urllib.request, urllib.error
from pathlib import Path
root = Path(__file__).resolve().parents[1]
exe = root / ("dsa-os.exe" if os.name=="nt" else "dsa-os")
port=18093
def request(op, bad=False, **args):
    q=urllib.request.Request(f'http://127.0.0.1:{port}/api/'+op,json.dumps(args).encode(),{'Content-Type':'application/json'})
    try:
        with urllib.request.urlopen(q,timeout=10) as r: result=json.load(r)
    except urllib.error.HTTPError as e:
        if not bad: raise
        return json.load(e)
    assert not bad
    return result
def check(msg, condition):
    assert condition,msg
    print("PASS ", msg)
def boot(folder):
    p=subprocess.Popen([str(exe),str(port)],cwd=folder,stdout=subprocess.PIPE)
    assert b"running" in p.stdout.readline()
    return p
def stop(p):
    p.terminate()
    p.wait(timeout=6)
def follow():
    global cursor
    res=request("events",**cursor)
    cursor={"session":res["session"],"since":res["cursor"],"revision":res["revision"]}
    return res
def run(op,bad=False,**args):
    result=request(op,bad,**args)
    r=follow()
    item,=r["items"]
    assert item["id"]==r["cursor"]==r["latest"]
    assert item["ok"]!=bad
    assert all(e["opId"]==item["id"] and e["seq"]==i+1 and e["eventId"]==str(item["id"])+"."+str(i+1) for i,e in enumerate(item["events"]))
    if not bad: assert item["id"]==result["operationId"]
    return result,item
def calls(o): return [e["action"] for e in o["events"]]
with tempfile.TemporaryDirectory() as folder:
    p=boot(folder)
    try:
        cursor={}
        initial=follow()
        check("Initial snapshot and empty structures",not initial["items"] and not any(initial["data"][k] for k in ["bin","waiting","undo","redo"]))
        check("Idle poll omits full state","data" not in follow())
        r,o=run("create",parent=5,name="lab",dir=1,source="Finder")
        lab=r["id"]
        check("Folder attach precedes stack push",calls(o)==["attach","push undo"] and o['source']=='Finder' and o["allocated"]>0)
        r,o=run("create",parent=lab,name="a.txt",text="private test")
        file=r["id"]
        check("File identity, before and after, no stored body",o["events"][0]["id"]==file and len(o["after"]["nodes"])==len(o["before"]["nodes"])+1 and "private test" not in str(o))
        r,o=run("rename",id=file,name="test.txt")
        check("Rename keeps the stable ID",r["id"]==file and calls(o)[0]=="rename")
        r,o=run("move",id=file,parent=6)
        check("Move reconnects parents",calls(o)[:2]==["detach","attach"] and [x["ref"] for x in o["events"][:2]]==[lab,6])
        r,o=run("copy",id=file,parent=5)
        check("Copy gets a new C ID",calls(o)[:2]==["copy","attach"] and r["id"]!=file)
        r,o=run("delete",id=file)
        check("Deletion spans three structures",calls(o)==["detach","insert","push undo"] and o["after"]["bin"][0]["id"]==file)
        r,o=run("restore",id=file)
        check("Restore unlinks before attach",calls(o)[-3:]==["unlink","attach","push undo"] and not o["after"]["bin"])
        r,o=run("undo")
        check("Undo stack transfer and list restore",calls(o)==["pop undo","push redo","snapshot","snapshot"] and o["after"]["bin"])
        r,o=run("redo")
        check("Redo transfer and file restore",calls(o)[:2]==["pop redo","push undo"] and not o["after"]["bin"])
        r,o=run("create",True,parent=5,name="test.txt")
        check("Error contains no successful mutation",calls(o)==["error"] and r["error"]==o["error"] and o["after"]==o["before"])
        r,o=run("search",parent=3,key="test")
        check("Search visits and matches agree with C",[e["id"] for e in o["events"]]==r["order"] and [e["id"] for e in o["events"] if e["action"]=="match"]==r["hits"])
        r,o=run("terminal",cwd=3,line="mkdir Work")
        check("Terminal task has one operation ID",o["source"]=="Terminal" and calls(o)[0]=="attach")
        r,o=run("terminal",cwd=3,line="find test")
        check("Terminal query and actual visits",o["op"]=="search" and len(o["events"])==len(r["order"]))
        r,o=run("terminal",cwd=3,line="rm Work")
        work=r["id"]
        check("Terminal removal",calls(o)==["detach","insert","push undo"])
        r,o=run("purge",id=work)
        check("Purge releases only the detached subtree in the diagram",[e["id"] for e in o["events"] if e["action"]=="free"]==[work])
        a,o=run("enqueue",id=11)
        b,o=run("enqueue",id=12)
        check("Queue order", [j["id"] for j in o["after"]["waiting"]]==[a["id"],b["id"]])
        r,o=run("cancel",id=b["id"])
        check("Cancellation corrects rear",calls(o)==["cancel"] and o["after"]["waiting"][-1]["id"]==a["id"])
        r,o=run("dequeue")
        check("Dequeue advances front",r["id"]==a["id"] and o["after"]["waiting"]==[])
        for i in range(40):request("create",parent=7,name=f"{40-i:03d}")
        rapid=[]
        while True:
            batch=follow();rapid+=batch["items"]
            if batch["cursor"]==batch["latest"]:break
        ids=[o["id"] for o in rapid]
        check("Rapid edits delivered in order without repeats",len(ids)==40 and ids==list(range(ids[0],ids[0]+40)) and not follow()["items"])
        for key in ["name","size","date"]:
            r,o=run("sort",parent=7,key=key)
            view=o["start"][:]
            for a,b,m,i,left,right in o["steps"]:
                assert [left,right]==([view[b],view[a]] if m else [view[a],view[b]])
                view[a],view[b]=left,right
            check("Exact comparison and movement trace by "+key,view==r["order"] and o["comparisons"]==len(o["steps"]) and (key!="name" or o["moves"]==780))
        for i in range(66):request("open",parent=3)
        r=follow()
        check("Gap reported and authoritative snapshot sent",r["gap"] and r["data"]==request("state")["data"] and r["latest"]-r["oldest"]<=64)
        stop(p);p=boot(folder)
        r=follow()
        check("Reconnect after restart returns a new session and saved tree",r["gap"] and r["session"]!=initial["session"] and r["cursor"]==0 and len(r["data"]["nodes"])>54)
    finally:stop(p)
