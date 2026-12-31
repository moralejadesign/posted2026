# Compara, pulso a pulso, los tramos que empiezan 7 compases antes de cada drop (golpe/grave/medio/agudo)
# Uso: uv run --no-project --python 3.12 --with librosa python scripts/audio/sections.py cancion.wav
import sys,librosa,numpy as np
from scipy.signal import butter,sosfilt
y,sr=librosa.load(sys.argv[1],sr=22050); H=128;P=60/117.75;p0=.056
o=librosa.onset.onset_strength(y=y,sr=sr,hop_length=H);T=librosa.times_like(o,sr=sr,hop_length=H)
X=np.abs(librosa.stft(y,hop_length=H,n_fft=1024));fr=librosa.fft_frequencies(sr=sr,n_fft=1024);tt=librosa.times_like(X[0],sr=sr,hop_length=H)
B=lambda m:X[m].sum(0);lo,mi,hi=B(fr<120),B((fr>300)&(fr<3000)),B(fr>5000)
pk=lambda t,d=.06:float(o[(T>t-d)&(T<t+d)].max())
LO=sosfilt(butter(4,150,'low',fs=sr,output='sos'),y)
for drop in (24,40,56,88):
    s=p0+(drop-7)*4*P; print('\n== drop compas',drop,'inicio',round(s,3))
    for k in range(0,60,4):
        row=[]
        for j in range(k,k+4):
            t=s+j*P;w=(tt>=t)&(tt<t+P);row.append(f"{pk(t):4.1f}/{int(lo[w].mean()):3d}/{int(mi[w].mean()):3d}/{int(hi[w].mean()):3d}")
        print(k,' | '.join(row))
    d=s+28*P
    for j in (0,4,8,28,36,44,52):
        t=s+j*P;m=(T>t-.08)&(T<t+.08);print('  pulso',j,'golpe a',round((T[m][o[m].argmax()]-t)*1000),'ms',end=';')
print('\nfinal de la cancion, rms cada .25 s desde 214');a=int(214*sr);q=sr//4
print([int(1000*np.sqrt((y[i:i+q]**2).mean())) for i in range(a,len(y)-q,q)])
