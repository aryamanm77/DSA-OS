"""Run from the project root after compiling. Only writes to a temporary folder."""
import json, os, subprocess, tempfile, time, urllib.request, urllib.error
from pathlib import Path
root=Path(__file__).resolve().parents[1]
exe=root/('dsa-os.exe' if os.name=='nt' else 'dsa-os')
url='http://127.0.0.1:18087/api/'
count=0

def api(op, bad=False, **args):
    req=urllib.request.Request(url+op,json.dumps(args).encode(),{'Content-Type':'application/json'})
    try:
        with urllib.request.urlopen(req,timeout=5) as r:
            result=json.load(r)
    except urllib.error.HTTPError as err:
        message=json.load(err)['error']
        if not bad: raise AssertionError(message)
        return message
    assert not bad, (op,args)
    return result

def check(title,value):
    global count
    assert value,title
    count+=1
    print(f'{count:02}  PASS  {title}')

def start():
    global process
    process=subprocess.Popen([str(exe),'18087'],cwd=temp,stdout=subprocess.PIPE)
    assert b'running' in process.stdout.readline()

def term(line,cwd=3,bad=False):
    return api('terminal',cwd=cwd,line=line,bad=bad)
def state():return api('state')['data']
def node(i):return next(x for x in state()['nodes'] if x['id']==i)
def create(p,n,d=0):return api('create',parent=p,name=n,dir=d)['id']

with tempfile.TemporaryDirectory() as temp:
    start()
    try:
        check('Sample tree and user',len(state()['nodes'])==15 and term('whoami')['output']=='Aryaman')
        check('Empty queue, bin and stacks reject operations',all(api(op,True) for op in ['undo','redo','empty','dequeue']))
        check('Validate request types',api('create',True,parent=3,dir=7,name='Bad') and api('save',True,id=11,text=12))
        a=create(3,'Work',1)
        check('Insert folder',node(a)['dir'])
        b=create(a,'Nested',1)
        f=create(b,'Memo.txt')
        check('Nested directory and file creation',node(f)['path']=='/Users/Aryaman/Work/Nested/Memo.txt')
        check('Duplicate prevention','already' in api('create',True,parent=b,name='memo.txt'))
        check('Invalid names, file parent and system protection',api('create',True,parent=a,name='../xx') and api('create',True,parent=f,name='no') and api('delete',True,id=3))
        check('Preorder traversal',api('tree',parent=a)['order']==[a,b,f])
        check('Case-insensitive search',api('search',parent=3,key='MeMo')['hits']==[f])
        check('Reject cyclical move', 'itself' in api('move',True,id=a,parent=b))
        api('rename',id=f,name='Revised.txt')
        check('Rename',node(f)['name']=='Revised.txt')
        api('save',id=f,text='hello\nMysore')
        check('Text and stale edit check',node(f)['size']==12 and api('save',True,id=f,original='wrong',text='bad'))
        api('move',id=f,parent=a)
        check('Move retains name',node(f)['parent']==a and node(f)['name']=='Revised.txt')
        c=api('copy',id=a,parent=5)['id']
        check('Recursive copy uses independent IDs',c!=a and len(api('tree',parent=c)['order'])==3)
        api('delete',id=a)
        check('Recycle subtree and list search',api('binSearch',key='work')['hits']==[a] and len(state()['bin'][0]['tree'])==3)
        api('undo')
        check('Undo deletion',not state()['bin'] and node(f)['text']=='hello\nMysore')
        api('redo')
        check('Redo deletion',state()['bin'][0]['id']==a)
        api('restore',id=a)
        check('Restore subtree',node(f)['parent']==a and not state()['bin'])
        api('undo')
        conflict=create(3,'Work')
        check('New operation invalidates redo',not state()['redo'])
        check('Restore conflict leaves list intact',api('restore',True,id=a) and len(state()['bin'])==1)
        api('delete',id=conflict)
        api('purge',id=conflict)
        check('Permanent deletion clears history',len(state()['bin'])==1 and not state()['undo'])
        api('restoreAll')
        api('delete',id=f)
        api('delete',id=a)
        api('purge',id=a)
        api('restore',id=f)
        check('Missing parent falls back to home',node(f)['parent']==3)
        for key in ['name','date','size']:
            r=api('sort',parent=5,key=key)
            values=[node(i)['created' if key=='date' else key] for i in r['order']]
            check('Insertion sort by '+key,values==sorted(values) and len(r['steps'])==r['comparisons'])
        j=api('enqueue',id=f)['id']
        m=api('enqueue',id=11)['id']
        check('FIFO insertion',[x['id'] for x in state()['waiting']]==[j,m])
        api('pause')
        check('Pause blocks processing',api('dequeue',True))
        api('resume')
        check('Dequeue front',api('dequeue')['id']==j and state()['done'][0]['id']==j)
        api('cancel',id=m)
        check('Cancel last job',not state()['waiting'])
        term('mkdir "Lab day"')
        wd=term('cd "Lab day"')['cwd']
        for line in ['touch a','cp a b','mv b c','rm a','undo','redo']:term(line,wd)
        check('Terminal and GUI share state',term('ls',wd)['output']=='c\n' and 'Lab day' in term('pwd',wd)['output'])
        check('Terminal find and tree','/c' in term('find c',wd)['output'] and 'c' in term('tree',wd)['output'])
        term('restore '+str(state()['bin'][0]['id']),wd)
        check('Terminal restore',term('trash')['output']=='Trash is empty.')
        check('No host command execution',term('cmd.exe',bad=True) and term('cd /Windows',bad=True))
        api('enqueue',id=f)
        api('delete',id=f)
        api('profile',name='Student')
        saved=state()
        process.terminate();process.wait();start()
        check('Reload tree, trash, profile and queue',all(state()[k]==saved[k] for k in ['nodes','bin','user','waiting','done']))
        api('empty')
        check('Empty bin',not state()['bin'])
        api('reset')
        check('Reset data retains profile',len(state()['nodes'])==15 and state()['user']=='Student' and not state()['waiting'])
    finally:
        process.terminate();process.wait()
print(f'{count} API checks passed')
