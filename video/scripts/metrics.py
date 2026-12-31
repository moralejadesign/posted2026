# Uso: python3 scripts/metrics.py export.xlsx src/data.json
# Escribe data.json e imprime lo que va en src/person.ts
import sys,zipfile,re,datetime as D,json
import xml.etree.ElementTree as ET
from collections import defaultdict
z=zipfile.ZipFile(sys.argv[1]); N='{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
ss=[''.join(t.text or '' for t in si.iter(N+'t')) for si in ET.fromstring(z.read('xl/sharedStrings.xml')).findall(N+'si')] if 'xl/sharedStrings.xml' in z.namelist() else []
def col(ref):
    n=0
    for ch in re.match('[A-Z]+',ref)[0]: n=n*26+ord(ch)-64
    return n-1
def sheet(i):
    out=[]
    for r in ET.fromstring(z.read(f'xl/worksheets/sheet{i}.xml')).iter(N+'row'):
        d={}
        for k,c in enumerate(r.findall(N+'c')):
            v=c.find(N+'v'); t=c.get('t')
            d[col(c.get('r')) if c.get('r') else k]=ss[int(v.text)] if t=='s' and v is not None else (v.text if v is not None else ''.join(x.text or '' for x in c.iter(N+'t')))
        out.append(d)
    return out
dt=lambda s:D.datetime.strptime(s,'%m/%d/%Y').date()
isd=lambda s:bool(re.match(r'\d+/\d+/\d{4}$',s or ''))
days=[(dt(r[0]),int(r[1]),int(r[2])) for r in sheet(2) if isd(r.get(0))]
fol=[(dt(r[0]),int(r[1])) for r in sheet(5) if isd(r.get(0))]
total=int(sheet(5)[0][1]); reached=next(int(r[1]) for r in sheet(1) if r.get(0)=='Members reached')
ti=sum(d[1] for d in days); te=sum(d[2] for d in days)
print('dias',len(days),days[0][0],days[-1][0],'impr',ti,'eng',te,'rate',te/ti)
print('top dias',sorted(days,key=lambda d:-d[1])[:5]); s=sorted(d[1] for d in days); print('mediana',s[len(s)//2])
c=0
for i,d in enumerate(sorted(days,key=lambda d:-d[1]),1):
    c+=d[1]
    if c>=ti/2: print('mitad en',i,'dias');break
m=defaultdict(int); w=defaultdict(list); fm=defaultdict(int)
for d in days: m[d[0].month]+=d[1]; w[d[0].weekday()].append(d[1])
for d in fol: fm[d[0].month]+=d[1]
print('meses',dict(m)); print('semana',{k:round(sum(v)/len(v)) for k,v in sorted(w.items())})
g=sum(f[1] for f in fol); print('nuevos',g,'inicio',total-g,'x',total/(total-g),'mejor',max(fol,key=lambda f:f[1]),dict(fm))
c=0
for d in days:
    a=c;c+=d[1]
    for h in(100000,500000,1000000):
        if a<h<=c: print('hito impr',h,d[0])
c=total-g
for f in fol:
    a=c;c+=f[1]
    for h in(1000,2000,3000,4000,5000,6000,7000):
        if a<h<=c: print('hito seg',h,f[0])
H1=sum(d[1] for d in days if d[0].month<=6); print('H1',H1,'H2',ti-H1,(ti-H1)/H1)
E_,V={}, {}
for r in sheet(4):
    if (r.get(0)or'').startswith('http'): E_[r[0]]=int(r[2])
    if (r.get(4)or'').startswith('http'): V[r[4]]=int(r[6])
print('ambas',len(set(E_)&set(V)))
for u in sorted(set(E_)&set(V),key=lambda u:-E_[u]/V[u])[:6]: print(round(E_[u]/V[u]*100,2),E_[u],V[u],u[60:125])
print('top post share',max(V.values())/ti)
json.dump({'days':[d[1] for d in days],'eng':[d[2] for d in days],'followers':[f[1] for f in fol],'start':total-g},open(sys.argv[2],'w'))

# ---- lo que se copia en src/person.ts
MES='enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split()
DIA='Lunes Martes Miércoles Jueves Viernes Sábado Domingo'.split()
q=lambda s:json.dumps(s,ensure_ascii=False)
i=max(range(len(days)),key=lambda k:days[k][1]); d=days[i]; nuevos=dict(fol).get(d[0],0)
print('\n==== src/person.ts')
print(f'  year: {d[0].year},\n  impressions: {ti},\n  reached: {reached},\n  followers: {{ total: {total}, gained: {g} }},')
print('  week: ['+', '.join(f'[{q(DIA[k])}, {round(sum(v)/len(v))}]' for k,v in sorted(w.items()))+'],')
print('  places: ['+', '.join(f"[{q(r[1])}, {r[2].strip('< %')}]" for r in [r for r in sheet(7) if 'ocation' in (r.get(0) or '')][:8])+'],')
print(f"  record: {{ index: {i}, label: '{d[0].day} de {MES[d[0].month-1]}', impressions: {d[1]}, followers: {nuevos}, engagements: {d[2]} }},")
print('  posts (escribe tú los títulos):'); [print('   ',v,u) for u,v in sorted(V.items(),key=lambda x:-x[1])[:5]]
if nuevos<max(f[1] for f in fol) or d[2]<max(x[2] for x in days): print("  OJO: ese día no fue récord en las tres métricas; cambia 'Tres récords en un día' en src/scenes/data.tsx")
