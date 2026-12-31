# Corta 30 s de la canción, la alinea con el bombo y le hace el final en el pulso 56
import soundfile as sf,numpy as np,sys
from scipy.signal import butter,sosfilt,fftconvolve
src,out=sys.argv[1:3]; y,sr=sf.read(src); P=60/117.75; grid=34.706
lo=sosfilt(butter(2,150,'low',fs=sr,output='sos'),y.mean(1)); L=[]
for k in (0,4,8,16,28,32,36,40,44,48,52,56):       # ataque real del bombo frente a la rejilla
    a=int((grid+k*P-.06)*sr); e=np.abs(lo[a:a+int(.16*sr)]); e=np.maximum.accumulate(e); L.append((np.argmax(e>.4*e[-1])/sr-.06)*1000)
print('ataque del bombo vs rejilla ms',[round(v) for v in L]); off=float(np.median(L))/1000
start=grid+off-.004; N=30*sr; i=int(start*sr); x=y[i:i+N].copy()
# final: suena el golpe del pulso 56, se corta y queda la cola de reverberacion
c=int((56*P+.004+.17)*sr); f=int(.05*sr); dry=x.copy(); dry[c:]=0; dry[c-f:c]*=np.linspace(1,0,f)[:,None]
rng=np.random.default_rng(3); n=int(1.6*sr); t=np.arange(n)/sr; ir=rng.standard_normal((n,2))*np.exp(-t/.28)[:,None]
ir=sosfilt(butter(2,[250,5000],'band',fs=sr,output='sos'),ir,axis=0); ir/=np.sqrt((ir**2).sum(0))
send=np.zeros_like(x); a=int(55.9*P*sr); send[a:c]=dry[a:c]
wet=np.stack([fftconvolve(send[:,j],ir[:,j])[:N] for j in (0,1)],1); m=dry+.55*wet
m[:int(.003*sr)]*=np.linspace(0,1,int(.003*sr))[:,None]; e=int(.35*sr); m[-e:]*=np.linspace(1,0,e)[:,None]**2
print('inicio',round(start,4),'pico',round(float(abs(m).max()),3)); sf.write(out,m,sr,subtype='FLOAT')
