"""Original score rendered as stereo PCM for Meridian."""
import numpy as np, scipy.signal as sig
from scipy.io.wavfile import write
np.random.seed(2290)
S=48000
N=16*S
T=np.arange(N)/S
tau=np.pi*2
sound=np.zeros((N,2),float)
music=sound.copy()
def add(dest,start,wave,level=1,pan=0):
 k=int(start*S)
 ns=min(len(wave),N-k)
 dest[k:k+ns,0]+=wave[:ns]*level*np.sqrt((1-pan)*.5)
 dest[k:k+ns,1]+=wave[:ns]*level*np.sqrt((1+pan)*.5)
def tim(d):
 return np.arange(0,int(d*S))/S
def white(f0,f1,secs):
 x=np.random.normal(size=round(secs*S));x=sig.sosfilt(sig.butter(3,[f0,f1],btype='bandpass',fs=S,output='sos'),x);return x/np.std(x)
def freq(k):
 return 440*2**((k-69)/12)
def arc(t,rise,hold,decay):
 return np.minimum(1,np.minimum(np.clip(t/rise,0.,1.),np.clip((rise+hold+decay-t)/decay,0.,1.)))**1.55
def pad(start,keys,level):
 t=tim(8.7);e=arc(t,1.92,1.36,5.42)
 for i,k in enumerate(keys):
  f=freq(k);p=np.random.rand()*tau
  for u in [-1,1]:
   ph=tau*f*(t*(1+u*.00142)+.00026*np.sin(1.9*t+p))
   w=(np.sin(ph)+.152*np.sin(ph*2.001)+.064*np.sin(ph*3.002))*e
   add(music,start,w,level*(.84**i)*.68,u*.42)
def key(start,k,level,pan):
 t=tim(5.4);f=freq(k)
 for ratio,rel,tail in [(1,1,1.33),(1.0027,.55,1.54),(2.001,.36,.95),(3.002,.17,.45),(4.02,.095,.53),(6.056,.066,.17),(9.09,.034,.09)]:
  w=(1-np.exp(-t/.005))*np.exp(-t/tail)*np.sin(tau*f*ratio*t)
  add(music,start,w,level*rel,pan)
def bell(start,k,level):
 t=tim(7)
 for r,a in [(1,1),(2.009,.53),(.501,.51),(3.23,.16),(5.052,.1),(6.73,.11),(8.01,.08)]:
  w=np.sin(tau*r*freq(k)*t)*(1.-np.exp(-t/.009))*np.exp(-t*(.36+.25*r))
  add(music,start,w,a*level,np.random.uniform(-.47,.47))
for start,keys in [(0,[38,45,50,57,64,66]),(3.23,[35,42,50,57,61]),(7,[31,43,50,59,62]),(10.66,[26,38,45,52,57,62,66])]:pad(start,keys,.078)
bell(.061,50,.137)
for st,k,l,p in [(.64,69,.083,-.21),(1.319,76,.066,.18),(2.618,74,.113,.11),(3.324,69,.045,.41),(4.02,62,.152,-.17),(4.685,66,.092,.32),(5.342,69,.077,-.37),(6.027,73,.082,.17),(6.674,74,.113,-.07),(7.35,76,.049,-.19),(8.05,59,.082,-.29),(9.31,66,.054,.14),(10,69,.066,-.33),(11.4,64,.052,.19),(12.05,62,.197,.27),(12.68,69,.076,-.26),(13.39,76,.062,.16),(14.04,74,.084,-.2)]:
 key(st,k,l,p)
bell(12.014,62,.11)
for ch in range(2):
 irt=tim(4.4)
 ir=np.random.normal(size=len(irt))*np.exp(-irt*1.68)*np.clip(irt/.037,0,1)
 ir=sig.sosfilt(sig.butter(2,7500,btype='lowpass',fs=S,output='sos'),ir);ir/=np.linalg.norm(ir)
 for u in [0.031,.078,.152]:ir[int(u*S)]+=.22
 sound[:,ch]+=sig.fftconvolve(music[:,ch],ir)[:N]*.57+music[:,ch]*.85
 sound[:,ch]+=white(105,510,16)*.008
 sound[:,ch]+=white(440,5600,16)*(.0023+.021*arc(T-6.75,1.72,2.62,1.91))
 sound[:,ch]+=white(37,83,16)*.047*arc(T-7.32,.731,.41,2.63)
# Dry mechanical escapement, then the first raindrops
for i in range(1,24):
 t=tim(.133)
 click=(.68*np.sin(tau*t*(1407+209*(i%2)))+white(1824,5820,.133))*np.exp(-t*83)
 add(sound,.333*i,click,.022 if i%4 else .036,.31 if i%2 else -.31)
for i in range(42):
 t=tim(.17);f=np.random.uniform(650,2100)
 drop=np.sin(tau*f*(t+1.7*t*t))*(1.-np.exp(-t/.004))*np.exp(-t*38.)
 add(sound,np.random.uniform(7.88,11.9),drop,np.random.uniform(.008,.039),np.random.uniform(-1,1))
for u in [3.99,8,12]:
 t=tim(2.5);v=white(95,380,2.5)*arc(t,1.,0,1.5)
 add(sound,u-1,v,.019)
sound*=np.minimum(np.clip(T/.14,0.,1.),np.clip((16.-T)/1.43,0.,1.))[:,None]
sound=np.tanh(sound*1.73);sound*=.84/np.max(np.abs(sound))
write('score.wav',S,np.int16(sound*32767))
