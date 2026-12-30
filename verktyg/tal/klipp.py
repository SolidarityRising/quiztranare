import json,subprocess,os,glob,sys,numpy as np
from concurrent.futures import ThreadPoolExecutor
O=os.path.dirname(os.path.abspath(__file__))+'/../../docs/tal/';os.makedirs(O,exist_ok=True)
def ff(*a):subprocess.run(['ffmpeg','-v','error','-y',*a],check=True)
def load(f):
  r=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','16000','-f','s16le','-'],capture_output=True).stdout;return np.frombuffer(r,np.int16)/32768
def rms(x):n=1600;x=x[:len(x)//n*n].reshape(-1,n);return 20*np.log10(np.sqrt((x**2).mean(1))+1e-6)
ENC=['-ac','1','-ar','24000','-c:a','libmp3lame','-b:a','40k','-map_metadata','-1']
def fl(j):
  c=os.path.basename(j)[:-5];g=json.load(open(j));o=[]
  for i,x in enumerate(g,1):
    f=f'wav/{c}-{i}.wav';os.path.exists(f'{O}{c}-{i}.mp3') or ff('-i',f,'-af','loudnorm=I=-17:TP=-1.5:LRA=11,silenceremove=start_periods=1:start_threshold=-38dB:start_silence=0.1,areverse,silenceremove=start_periods=1:start_threshold=-38dB:start_silence=0.2,areverse',*ENC,f'{O}{c}-{i}.mp3');y=load(f'{O}{c}-{i}.mp3');r=rms(y);o.append((c,i,round(len(y)/16000,1),round(float(np.percentile(r,90))),round(float(np.percentile(r,10)))))
  return o
def wt(k,v):
  f=f'wt-{k}.wav'
  if not os.path.exists(f):
    subprocess.run(['curl','-sfL','--retry','5','--retry-all-errors','-A','quiz-app-build/1.0','-o',f'wt-{k}.webm',v['u']],check=True);ff('-i',f'wt-{k}.webm','-vn','-ac','1','-ar','24000',f);os.remove(f'wt-{k}.webm')
  y=load(f);r=rms(y);T=len(r)/10;thr=np.percentile(r,90)-22;sp=r>thr;c=[]
  for s in range(int(min(15,T*.3)*10),int((T-11)*10)):
    if not sp[s-3:s].any() and sp[s:s+3].all():c.append((sp[s:s+90].mean(),s/10))
  c.sort(reverse=True);p=[]
  for q,s in c:
    if all(abs(s-t)>=9.5 for _,t in p):p.append((q,s))
    if len(p)==3:break
  o=[]
  for i,(q,s) in enumerate(p,1):ff('-ss',str(max(0,s-.1)),'-t','9.3','-i',f,'-af','loudnorm=I=-17:TP=-1.5:LRA=11,afade=t=out:st=8.9:d=0.4',*ENC,f'{O}{k}-{i}.mp3');o.append((k,i,s,round(float(q),2)))
  return o
W=json.load(open('wt.json'));W.pop('bre',None)
with ThreadPoolExecutor(4) as x:
  for r in x.map(fl,sorted(glob.glob('wav/*.json'))):print(*r,flush=True)
  for r in x.map(lambda a:wt(*a),W.items()):print(*r,flush=True)
