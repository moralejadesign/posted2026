# Mide tempo, deriva y energía por compás para elegir el tramo de una canción
# Uso: uv run --no-project --python 3.12 --with librosa python scripts/audio/analyze.py cancion.wav
import sys,librosa,numpy as np
y,sr=librosa.load(sys.argv[1],sr=22050); H=256; D=len(y)/sr
o=librosa.onset.onset_strength(y=y,sr=sr,hop_length=H); T=librosa.times_like(o,sr=sr,hop_length=H)
def comb(b,p,a=0,z=None):
    z=z or D-1; return float(np.interp(np.arange(a+p,z,60/b),T,o).mean())
c=sorted(((comb(b,p),round(float(b),2),round(float(p),3)) for b in np.arange(70,180,.25) for p in np.arange(0,60/b,.02)),reverse=True)
print('dur',round(D,2),'global',[(round(x[0],2),)+x[1:] for x in c[:8]])
b0=c[0][1]
f=max((comb(b,p),round(float(b),3),round(float(p),4)) for b in np.arange(b0-.4,b0+.4,.02) for p in np.arange(0,60/b,.008)); print('fino',f)
b=f[1];P=60/b
# deriva: fase por ventanas de 20 s
for a in np.arange(0,D-20,20):
    k=np.ceil((a-f[2])/P); base=f[2]+k*P
    q=max((float(np.interp(np.arange(base+d,a+20,P),T,o).mean()),round(float(d)*1000)) for d in np.arange(-P/2,P/2,.008)); print('ventana',int(a),'desvio ms',q[1],'fuerza',round(q[0],2))
X=np.abs(librosa.stft(y,hop_length=H,n_fft=2048)); fr=librosa.fft_frequencies(sr=sr,n_fft=2048); tt=librosa.times_like(X[0],sr=sr,hop_length=H)
B=lambda m:X[m].sum(0); lo,mi,hi=B(fr<120),B((fr>300)&(fr<3000)),B(fr>5000); r=librosa.feature.rms(y=y,hop_length=H)[0]
print('compas  t  grave medio agudo rms (promedio por compas de 4)')
n=0;t=f[2]
while t+4*P<D:
    w=(tt>=t)&(tt<t+4*P); print(n,round(t,2),int(lo[w].mean()),int(mi[w].mean()),int(hi[w].mean()),int(r[:len(w)][w[:len(r)]].mean()*1000)); n+=1; t+=4*P
