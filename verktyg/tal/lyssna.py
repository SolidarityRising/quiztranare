import sherpa_onnx as so,json,subprocess,numpy as np,sys,unicodedata,time
Q=[q for q in json.load(open('./docs/fragor.json')) if q.get('tal')]
d='./modeller/sherpa-onnx-omnilingual-asr-1600-languages-300M-ctc-int8-2025-11-12/'
R=so.OfflineRecognizer.from_omnilingual_asr_ctc(model=d+'model.int8.onnx',tokens=d+'tokens.txt',num_threads=4)
w='./modeller/sherpa-onnx-whisper-medium/medium-'
L=so.SpokenLanguageIdentification(so.SpokenLanguageIdentificationConfig(whisper=so.SpokenLanguageIdentificationWhisperConfig(encoder=w+'encoder.int8.onnx',decoder=w+'decoder.int8.onnx'),num_threads=4))
def n(s):return ''.join(c for c in unicodedata.normalize('NFKC',s).lower() if unicodedata.category(c)[0] in 'LM')
def cer(a,b):
  p=list(range(len(b)+1))
  for i,x in enumerate(a,1):
    c=[i]
    for j,y in enumerate(b,1):c.append(min(p[j]+1,c[-1]+1,p[j-1]+(x!=y)))
    p=c
  return p[-1]/max(1,len(b))
o=[];t0=time.time()
for q in Q[:int(sys.argv[1]) if len(sys.argv)>1 else None]:
  for c in q['tal']:
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','./docs/tal/'+c['f']+'.mp3','-ac','1','-ar','16000','-f','s16le','-'],capture_output=True).stdout,np.int16).astype(np.float32)/32768
    s=R.create_stream();s.accept_waveform(16000,x);R.decode_stream(s);t=s.result.text
    s=L.create_stream();s.accept_waveform(16000,x);g=L.compute(s)
    e=cer(n(t),n(c['x']));o.append([q['a'],c['f'],round(e,2),g,t,c['x']]);print(q['a'],c['f'],f'{e:.2f}',g,'|',t[:70],'|',c['x'][:70],flush=True)
json.dump(o,open('./modeller/resultat.json','w'),ensure_ascii=False);print(time.time()-t0)
