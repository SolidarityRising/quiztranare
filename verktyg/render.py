import subprocess,glob,os,sys,csv,pretty_midi
from concurrent.futures import ThreadPoolExecutor
W=os.path.expanduser('~/w');out=W+'/app/site/audio';os.makedirs(out,exist_ok=True)
g=lambda p:sorted(glob.glob(f'{W}/mid/{p}',recursive=True))[0]
P={'cellosvit':('cellosvit/**/bwv1007.midi',0),'toccata':('toccata/**/*.midi',0),'air':('air/**/bach-air-score.midi',0),'prel1':('prel1/**/*.midi',0),
'elise':('elise/**/*.midi',0),'manskens':('manskens/**/moonlight1-a4.midi',0),'patet':('patet/**/*.midi',0),'femman':('femman/**/Symphony5_1.midi',0),'sjuan':('sjuan/**/Symphony7_2.midi',0),'ode':('ode/**/*.midi',0),
'turk':('turk/**/*.midi',0),'nacht':('nacht/**/eine-kleine-nachtmusik-mvt1-5.midi',0),'k545':('k545/**/*.midi',0),'sym25':('sym25/**/Symphony25_1.midi',0),'nattdrott':('nattdrott/**/MF14-ArieScore.midi',0),'diesirae':('diesirae/**/score.midi',0),'klarinett':('klarinett/**/Midi-2.midi',0),
'wiegen':('wiegen/**/Wiegenlied_piano_SATB.midi',0),'noct92':('noct92/**/*.midi',0),'fantimp':('fantimp/**/*.midi',0),'regn':('regn/**/*.midi',0),'revol':('revol/**/*.midi',0),'clair':('clair/**/*.midi',0),'arab':('arab/**/*Arabesque_1*.midi',0),
'nyavar':('nyavar/**/Mvt4_conFuoco.midi',0),'pavane':('pavane/**/*.midi',0),'aase':('aase/**/*.midi',0),'anitra':('anitra/**/anitrasdance.midi',0),'dovre':('dovre/**/*.midi',0),'trold':('trold/**/*.midi',0),
'halle':('halle/**/combined-score.midi',0),'holst':('holst/**/*.midi',0),'enter':('enter/**/*.midi',0),'brollop':('brollop/**/*.midi',0),'tavlor':('tavlor/**/promenade-1.midi',0),'kahla':('kahla/**/nobm.midi',0),'kanon':('kanon/**/canon_per_3_violini_e_basso.midi',0),'pag24':('pag24/**/*.midi',0),'gym1':('gym1/**/*.midi',0),'gnoss1':('gnoss1/**/*.midi',0),
'avem':('avem/**/*.midi',0),'forell':('forell/**/*.midi',0),'stars':('stars/**/*.midi',0),'liberty':('liberty/**/*.midi',0),'donau':('donau/**/*.midi',0),'brindisi':('brindisi/**/*.midi',0),'carmen':('carmen/p2*.midi',0),'vinter':('vinter/**/winter-score.midi',0),'sommar':('sommar/**/summer-score-2.midi',0)}
m={'campanella':'AUDIO_09_R1_2008_wav--3.midi','ungersk':'mp3_03_R1_2015_wav--4.midi','humla':'AUDIO_08_R1_2008_wav--5.midi','notknap':'AUDIO_02_R2_2008_wav--4.midi','asturias':'2009_06_WAV.midi','rach':'AUDIO_19_R1_2018_wav--5.midi'}
F={}
for k,(p,s) in P.items():
  try:F[k]=(g(p),s)
  except IndexError:print('NO',k,p)
for x in csv.DictReader(open(W+'/dl/maestro.csv')):
  for k,v in m.items():
    if x['midi_filename'].endswith(v) and (k!='humla' or 'Bunble' in x['canonical_title']) and (k!='asturias' or 'Asturias' in x['canonical_title']):F[k]=(glob.glob(f"{W}/dl/mae/*/{x['midi_filename']}")[0],0)
N='C C# D D# E F F# G G# A A# B'.split()
def r(kv):
  k,(f,s)=kv
  pm=pretty_midi.PrettyMIDI(f);ns=sorted([n for i in pm.instruments for n in i.notes],key=lambda n:(n.start,-n.pitch));t0=ns[0].start
  seen=[];[seen.append(n) for n in ns if not seen or n.start>seen[-1].start+.03]
  w=f'/tmp/{k}.raw.wav';subprocess.run(['fluidsynth','-ni','-g','0.7','-r','44100','-F',w,'/usr/share/sounds/sf2/FluidR3_GM.sf2',f],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
  d=min(40,pm.get_end_time()-t0+1.5)
  subprocess.run(['ffmpeg','-y','-v','error','-ss',str(max(0,t0+s-.1)),'-t',str(d),'-i',w,'-af',f'loudnorm=I=-17:TP=-1.5,afade=t=out:st={d-2.5}:d=2.5','-ar','44100','-b:a','96k',f'{out}/{k}.mp3']);os.remove(w)
  return f"{k:10} {pm.get_end_time():6.0f}s prog={sorted({i.program for i in pm.instruments})} {' '.join(N[n.pitch%12]+str(n.pitch//12-1) for n in seen[:12])}"
with ThreadPoolExecutor(4) as e:
  for l in e.map(r,F.items()):print(l)
