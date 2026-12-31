# Mide a cuántos milisegundos del golpe queda cada corte del video final
# Uso: uv run --no-project --python 3.12 --with soundfile --with scipy python scripts/audio/sync.py video.wav
import sys,soundfile as sf,numpy as np
from scipy.signal import butter,sosfilt
y,sr=sf.read(sys.argv[1]); y=y.mean(1); P=60/117.75
hp=sosfilt(butter(4,1500,'high',fs=sr,output='sos'),y); w=int(.004*sr); e=np.sqrt(np.convolve(hp**2,np.ones(w)/w,'same')); d=np.maximum(0,e[w:]-e[:-w])
for k in (4,8,13,16,20,28,29,30,31,36,40,44,45,47,49,52,53,56):
    a=max(0,int((k*P-.07)*sr)); q=d[a:a+int(.14*sr)]; print(k,round(k*P,2),'s golpe a',round((q.argmax()/sr-.07)*1000),'ms',end=' | ')
print('\nfinal rms cada .25 s',[int(1000*np.sqrt((y[int(t*sr):int((t+.25)*sr)]**2).mean())) for t in np.arange(28,30,.25)])
