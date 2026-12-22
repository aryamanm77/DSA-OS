"""Refresh code samples after edits. Pass a lucide-static icons folder to rebuild the SVG sprite."""
import re,json,sys
from pathlib import Path
sources='\n'.join(x.read_text(encoding='utf-8') for x in Path('backend').glob('*.c'))
out={}
for name in 'newNode traverse recycle findBin restore purge matches history enqueue dequeue cancelJob sortFiles transfer edit cloneTree writeText attach detach push pop freeTree lookup dispatch terminal recordPair compare clearStack memoryChange event allocate release request'.split():
    text=re.search(r'^[\w *]+\b'+name+r'\([^;{]*?\) \{[\s\S]*?^\}',sources,re.M).group().strip()
    out[name]=text
Path('frontend/assets/source.json').write_text(json.dumps(out,indent=2),encoding='utf-8')
if len(sys.argv)>1:
    js=''.join(p.read_text(encoding='utf-8') for p in Path('frontend').glob('*.js'))
    names=set(re.findall(r"""['"]([a-z][a-z0-9-]*)['"]""",js))
    svg='<svg xmlns="http://www.w3.org/2000/svg">'
    for name in sorted(names):
        f=Path(sys.argv[1])/(name+'.svg')
        if f.is_file():
            data=f.read_text(encoding='utf-8')
            svg+=f'<symbol id="{name}" viewBox="0 0 24 24">'+data.split('<svg',1)[1].split('>',1)[1].split('</svg>')[0]+'</symbol>'
    Path('frontend/assets/icons.svg').write_text(svg+'</svg>',encoding='utf-8')
