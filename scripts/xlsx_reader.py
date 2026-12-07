import zipfile, re, sys, csv
from xml.etree import ElementTree as ET
NS='{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
def col(ref):
    s=re.match(r'[A-Z]+',ref).group(); n=0
    for ch in s: n=n*26+ord(ch)-64
    return n-1
def sheets(path):
    z=zipfile.ZipFile(path)
    wb=ET.fromstring(z.read('xl/workbook.xml'))
    names=[s.get('name') for s in wb.iter(NS+'sheet')]
    return z,names
def rows(z,idx):
    with z.open(f'xl/worksheets/sheet{idx}.xml') as f:
        for _,el in ET.iterparse(f):
            if el.tag==NS+'row':
                out=[]
                for c in el.findall(NS+'c'):
                    i=col(c.get('r'))
                    while len(out)<=i: out.append(None)
                    t=c.get('t')
                    if t=='inlineStr':
                        out[i]=''.join(x.text or '' for x in c.iter(NS+'t'))
                    else:
                        v=c.find(NS+'v'); out[i]=None if v is None else v.text
                yield out
                el.clear()
if __name__=='__main__':
    z,names=sheets(sys.argv[1])
    for i,n in enumerate(names,1):
        if len(sys.argv)>2 and n not in sys.argv[2:]: continue
        it=rows(z,i); h=next(it); r=next(it,None); k=sum(1 for _ in it)+(1 if r else 0)
        print('##',n,k,'rows'); print(h); print([ (x[:50] if isinstance(x,str) else x) for x in (r or [])])
