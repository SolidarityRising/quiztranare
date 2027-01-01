// Bygger fragor.json, flaggor och geodata till docs/
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const B=__dirname+'/bank/',S=__dirname+'/docs/',NPM=process.env.NPM||__dirname+'/../dl/npm/x/';
const rd=f=>fs.readFileSync(B+f,'utf8').split('\n').map(l=>l.trim()).filter(Boolean);
const id=s=>crypto.createHash('sha1').update(s).digest('hex').slice(0,7);
const CC=require(NPM+'world-countries/package/countries.json');
const tg=JSON.parse(fs.readFileSync(__dirname+'/targets.json')),ok=new Set(rd('kontrollerat.txt').filter(l=>l[0]!='#'));
const Q=[],skipped=[];const wiki=t=>'https://en.wikipedia.org/wiki/'+t;
const seen=new Set();
function add(q){if(seen.has(q.id))throw Error('dubblett '+q.q);seen.add(q.id);for(const k in q)if(q[k]===''||q[k]==null)delete q[k];
  if(q.w){if(q.w.includes(q.a)||new Set(q.w).size!=q.w.length)throw Error('felaktiga alternativ: '+q.q);}Q.push(q);return q.id;}
function rnd(seed){let h=parseInt(id(seed),16);return()=>(h=(h*1103515245+12345)&0x7fffffff)/0x7fffffff;}
function pick(arr,n,seed){const r=rnd(seed),a=arr.slice(),o=[];while(o.length<n&&a.length)o.push(a.splice(Math.floor(r()*a.length),1)[0]);return o;}
// 1. Handskrivna
let head;
for(const f of['religion','aktivism','samhalle','kultur','sverige'])for(const l of rd(f+'.txt')){
  if(l[0]=='#'){const[c,s,n,u]=l.slice(2).split('|');head={c,s,n,u};continue;}
  const[q,a,w,h,fa]=l.split('|');if(w===undefined||h===undefined)throw Error('rad: '+l);
  if(!ok.has(head.u)){skipped.push(head.u);continue;}
  add({id:id(q),c:head.c,s:head.s,q,a,w:w.split(';').map(x=>x.trim()),h,f:fa,src:[head.n,head.u]});
}
// 2. Länder
const NAMN={US:'USA',GB:'Storbritannien',BY:'Belarus',CI:'Elfenbenskusten',CZ:'Tjeckien',NL:'Nederländerna'};
const SVCAP={};const HOOK={};for(const l of rd('lander.txt')){const[c,k,h]=l.split('|');SVCAP[c]=k;HOOK[c]=h;}
const FH={};for(const l of rd('flaggor.txt')){const[c,h]=l.split('|');FH[c]=h;}
const U=CC.filter(c=>c.unMember||['PS','XK','TW','VA'].includes(c.cca2)).map(c=>({i:c.cca2,n:NAMN[c.cca2]||c.translations.swe.common,r:c.region,sr:c.subregion,cap:SVCAP[c.cca2]||c.capital[0]}));
const CAPSV={AD:'Andorra la Vella',KW:'Kuwait City',SG:'Singapore',MC:'Monaco',SM:'San Marino',VA:'Vatikanstaten',DJ:'Djibouti',MV:'Malé',KG:'Bisjkek',TJ:'Dusjanbe',TM:'Asjchabad',TD:"N'Djamena",CV:'Praia'};
U.forEach(c=>{if(CAPSV[c.i])c.cap=CAPSV[c.i];if(c.i=='SZ')c.n='Eswatini';});
const noCap=new Set(['SZ','LK','ZA','NR','IL','PS','KI','TV','GQ','ID','BO','YE','BI','BJ','MC','SG','VA','SM','DJ','GT','PA','KW']);
const view=c=>['NO','SE','FI','DK','IS'].includes(c.i)?'europa':c.r=='Europe'?'europa':c.r=='Africa'?'afrika':c.r=='Oceania'?'oceanien':c.r=='Asia'?'asien':/South America/.test(c.sr)?'sydamerika':'nordamerika';
const SRC=['Wikipedia: List of national capitals',wiki('List_of_national_capitals')],FS=['Wikipedia: Gallery of sovereign state flags',wiki('Gallery_of_sovereign_state_flags')],NE=['Natural Earth (kartdata)','https://www.naturalearthdata.com/'];
const near=(c,seed)=>{let p=U.filter(x=>x!==c&&x.sr==c.sr);if(p.length<6)p=U.filter(x=>x!==c&&x.r==c.r);return pick(p,3,seed);};
const LIK=[['NO','IS','DK','FI','SE'],['TD','RO','MD','AD'],['ID','MC','PL'],['IE','CI','IT','HU'],['NL','LU','FR','RU'],['AU','NZ','FJ','GB'],['PS','JO','SD','KW'],['SI','SK','RU','RS'],['CO','EC','VE'],['ML','GN','SN','CM'],['HN','NI','SV','GT'],['SY','IQ','EG','YE'],['CU','CL','PR','US'],['AR','UY','HN','GT']];
fs.mkdirSync(S+'flaggor',{recursive:true});
for(const c of U){
  const common=!!SVCAP[c.i],capOk=!noCap.has(c.i);const lv=common?1:2;
  if(capOk){const w=near(c,'cap'+c.i).filter(x=>!noCap.has(x.i)||SVCAP[x.i]);const ws=[...w.map(x=>x.cap)];for(const x of pick(U.filter(x=>x.r==c.r&&x!==c&&!noCap.has(x.i)&&!ws.includes(x.cap)),3-ws.length,'x'+c.i))ws.push(x.cap);
    add({id:'cap-'+c.i,c:'geografi',s:'Huvudstäder',l:lv,q:`Vad heter huvudstaden i ${c.n}?`,a:c.cap,w:ws,h:HOOK[c.i],src:SRC});
    if(common)add({id:'rev-'+c.i,c:'geografi',s:'Huvudstäder',l:lv,q:`${c.cap} är huvudstad i vilket land?`,a:c.n,w:near(c,'rev'+c.i).map(x=>x.n),h:HOOK[c.i],src:SRC});
    const p=tg.cap[c.i];if(p&&common&&c.i!='GL')add({id:'kap-'+c.i,c:'geografi',s:'Blindkarta',l:lv,q:`Sätt ut ${c.cap} på kartan.`,a:`${c.cap}, ${c.n}`,h:HOOK[c.i],m:{v:view(c),xy:p[1]},src:NE});}
  const g=LIK.find(g=>g.includes(c.i));let w=g?pick(g.filter(x=>x!=c.i).map(x=>U.find(u=>u.i==x)).filter(Boolean),3,'f'+c.i):[];for(const x of near(c,'flag'+c.i))if(w.length<3&&!w.includes(x))w.push(x);
  const f=NPM+'flag-icons/package/flags/4x3/'+c.i.toLowerCase()+'.svg';fs.copyFileSync(f,S+'flaggor/'+c.i.toLowerCase()+'.svg');
  add({id:'fla-'+c.i,c:'geografi',s:'Flaggor',l:lv,q:'Vilket lands flagga är det här?',a:c.n,w:w.map(x=>x.n),h:FH[c.i],img:{f:c.i.toLowerCase()},src:FS});
}
// 3. Blindkarta: hav, berg, floder, öar, öknar
const VERB={hav:['Hav','Var ligger'],berg:['Bergskedjor','Var ligger'],flod:['Floder','Var rinner'],o:['Öar','Var ligger'],oken:['Öknar','Var ligger']};
const names={};for(const n in tg.T)(names[tg.T[n].k]=names[tg.T[n].k]||[]).push(n);
const TH={};for(const l of rd('platser.txt')){const[n,h]=l.split('|');TH[n]=h;}
for(const n in tg.T){const t=tg.T[n];add({id:'kar-'+id(n),c:'geografi',s:'Blindkarta',q:`${VERB[t.k][1]} ${n}? Peka på kartan.`,a:n,h:TH[n],m:{v:t.v,t:n},src:NE});
  add({id:'mar-'+id(n),c:'geografi',s:VERB[t.k][0],q:{hav:'Vilket hav eller vatten är markerat?',berg:'Vilken bergskedja är markerad?',flod:'Vilken flod är markerad?',o:'Vilken ö är markerad?',oken:'Vilken öken är markerad?'}[t.k],a:n,w:(()=>{const same=names[t.k].filter(x=>x!=n&&tg.T[x].v==t.v);const w=pick(same,3,n);for(const x of pick(names[t.k].filter(x=>x!=n&&!w.includes(x)),3-w.length,n+'x'))w.push(x);return w;})(),h:TH[n],show:{v:t.v,t:n},src:NE});}
// 4. Landskap och svenska städer
const geo=JSON.parse(fs.readFileSync(__dirname+'/geo.json'));const LN=Object.keys(geo.s),LK=['Lantmäteriets distriktskarta via svenska-landskap','https://github.com/perliedman/svenska-landskap'];
const LH={};for(const l of rd('landskap.txt')){const[n,h]=l.split('|');LH[n]=h;}
for(const n of LN){add({id:'lan-'+id(n),c:'sverige',s:'Landskap',q:`Var ligger ${n}? Peka på kartan.`,a:n,h:LH[n],m:{v:'sverige',s:n},src:LK});
  add({id:'lam-'+id(n),c:'sverige',s:'Landskap',q:'Vilket landskap är markerat?',a:n,w:pick(LN.filter(x=>x!=n),3,n),h:LH[n],show:{v:'sverige',s:n},src:LK});}
const SY=rd('symboler.txt').map(l=>l.split('|')),BL=SY.map(x=>x[1]).filter(Boolean),DJ=SY.map(x=>x[2]),gen=n=>n+(/s$/.test(n)?'':'s');
for(const[n,b,d,hb,hd]of SY){if(b)add({id:'blo-'+id(n),c:'sverige',s:'Landskapssymboler',q:`Vilken är ${gen(n)} landskapsblomma?`,a:b,w:pick(BL.filter(x=>x!=b),3,'b'+n),h:hb,src:['Wikipedia: Province flowers of Sweden',wiki('Province_flowers_of_Sweden')]});
  add({id:'dju-'+id(n),c:'sverige',s:'Landskapssymboler',q:`Vilket är ${gen(n)} landskapsdjur?`,a:d,w:pick(DJ.filter(x=>x!=d),3,'d'+n),h:hd,src:['Nordic Perspective: Provincial animals','https://nordicperspective.com/nature/national-provincial-animals-sweden']});}
tg.city['Göteborg']={xy:[11.967,57.707],l:'Västergötland'};
for(const n in tg.city){const c=tg.city[n];add({id:'sta-'+id(n),c:'sverige',s:'Städer',q:`Sätt ut ${n} på kartan.`,a:n,h:'',m:{v:'sverige',xy:c.xy},src:NE});
  if(!['Stockholm','Göteborg','Jönköping','Vänersborg'].includes(n))add({id:'stl-'+id(n),c:'sverige',s:'Städer',q:`I vilket landskap ligger ${n}?`,a:c.l,w:pick(LN.filter(x=>x!=c.l),3,'l'+n),h:LH[c.l],src:LK});}
// 5. Musik, konst, träd, djur, ledare
const TS={};for(const l of rd('tonsattare.txt')){const[k,n,land,w,h]=l.split('|');TS[k]={k,n,land,w,h};}
const LANDER=['Tyskland','Österrike','Frankrike','Ryssland','Italien','Polen','Ungern','Norge','Tjeckien','England','USA','Spanien'];
for(const k in TS){const t=TS[k];t.id=add({id:'ton-'+id(k),c:'kultur',s:'Klassisk musik',q:`Från vilket land kom tonsättaren ${t.n}?`,a:t.land,w:pick(LANDER.filter(x=>x!=t.land),3,k),h:t.h,src:['Wikipedia: '+decodeURIComponent(t.w).replace(/_/g,' '),wiki(t.w)]});}
for(const l of rd('musik.txt')){const[f,k,n]=l.split('|');if(!fs.existsSync(S+'audio/'+f+'.mp3'))throw Error('saknar '+f);const t=TS[k];
  add({id:'mus-'+f,c:'kultur',s:'Klassisk musik',q:'Vem har komponerat stycket?',a:t.n,w:pick(Object.values(TS).filter(x=>x!==t&&!(k=='Mozart'&&x.k=='Haydn')),3,f).map(x=>x.n),h:t.h,f:`Stycket är ${n}.`,au:f,n:t.id,src:['Wikipedia: '+decodeURIComponent(t.w).replace(/_/g,' '),wiki(t.w)]});}
const T=t=>decodeURIComponent(t).replace(/_/g,' ');
for(const l of rd('konst.txt')){const[n,w,a,ws,h]=l.split('|');add({id:'kon-'+id(w),c:'kultur',s:'Konst',q:a==='Hokusai'?'Vem har gjort det här träsnittet?':'Vem har målat det här?',a,w:ws.split(';').map(x=>x.trim()),h,f:`Verket heter ${n}.`,img:{w:T(w)},src:['Wikipedia: '+T(w),wiki(w)]});}
for(const l of rd('trad.txt')){const[a,w,ws,h]=l.split('|');add({id:'tra-'+id(w),c:'sverige',s:'Träd',q:'Vilket träd är det här?',a,w:ws.split(';').map(x=>x.trim()),h,f:`Vetenskapligt namn: ${T(w)}.`,img:{w:T(w)},src:['Wikipedia: '+T(w),wiki(w)]});}
for(const l of rd('djur.txt')){const[q,w,a,ws,h]=l.split('|');if(!ok.has(wiki(w))){skipped.push(wiki(w));continue;}add({id:id(q),c:'geografi',s:'Flora och fauna',q,a,w:ws.split(';').map(x=>x.trim()),h,img:{w:T(w)},src:['Wikipedia: '+T(w),wiki(w)]});}
for(const l of rd('ledare.txt')){const[q,a,ws,h]=l.split('|');add({id:'led-'+id(q),c:'samhalle',s:'Statsledare',q,a,w:ws.split(';').map(x=>x.trim()),h,f:'Uppgiften kontrollerades i december 2026.',src:['Wikipedia: List of current heads of state and government',wiki('List_of_current_heads_of_state_and_government')]});}
// 6. Minneskrokar och berättelser ur bank/svar ersätter de korta krokarna
const V=f=>rd('svar/'+f).filter(l=>l[0]!='#').map(l=>l.split('|'));
const K={};const put=(k,w,b,t)=>{if(!w||!b)throw Error('ofullständig krok '+k);if(K[k])throw Error('dubbel krok '+k);K[k]={w,b,t};};
for(const f of['religion-aktivism.txt','samhalle-konst-sverige.txt','ovrigt.txt'])for(const[k,w,b,t]of V(f))put(k,w,b,t);
for(const[k,w,b]of V('krok-musik.txt'))put(k,w,b);
for(const[k,w,b]of V('krok-huvudstader.txt'))put('hs:'+k,w,b);
for(const[k,w,b]of V('krok-flaggor.txt'))put('fl:'+k,w,b);
for(const[k,w,b,t]of V('platser.txt'))put('pl:'+k,w,b,t);
const OM={};for(const[k,t]of V('om-musik.txt'))OM[k]=t;
const LT={};for(const[k,t]of V('lander.txt'))LT[k]=t;
const sprak=new Intl.DisplayNames(['sv'],{type:'language'}),valuta=new Intl.DisplayNames(['sv'],{type:'currency'}),I2=JSON.parse(fs.readFileSync(__dirname+'/sprak.json'));
const REG={'Northern Europe':'Nordeuropa','Western Europe':'Västeuropa','Southern Europe':'Sydeuropa','Southeast Europe':'sydöstra Europa','Central Europe':'Centraleuropa','Eastern Europe':'Östeuropa','North America':'Nordamerika','Central America':'Centralamerika','South America':'Sydamerika','Caribbean':'Karibien','Northern Africa':'Nordafrika','Western Africa':'Västafrika','Eastern Africa':'Östafrika','Middle Africa':'Centralafrika','Southern Africa':'södra Afrika','Western Asia':'Västasien','Central Asia':'Centralasien','Southern Asia':'Sydasien','Eastern Asia':'Östasien','South-Eastern Asia':'Sydostasien','Australia and New Zealand':'Oceanien','Melanesia':'Melanesien i Stilla havet','Micronesia':'Mikronesien i Stilla havet','Polynesia':'Polynesien i Stilla havet'};
const och=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' och '+a[a.length-1];
const by3={};CC.forEach(c=>by3[c.cca3]=c);const svn=c=>(U.find(u=>u.i==c.cca2)||{}).n||c.translations.swe.common;
function land(i){const c=CC.find(x=>x.cca2==i),r=REG[c.subregion];if(!r)throw Error('region '+c.subregion);
  const g=c.borders.map(b=>svn(by3[b])).sort((a,b)=>a.localeCompare(b,'sv')),l=Object.keys(c.languages).map(k=>I2[k]||sprak.of(k)).filter((x,j,a)=>x&&x.length>3&&a.indexOf(x)==j),v=Object.keys(c.currencies).map(k=>valuta.of(k));
  return (c.landlocked?'Saknar kust. ':'')+`Ligger i ${r}${g.length?' och gränsar till '+(g.length>5?g.length+' länder':och(g)):''}.`+(l.length?' Språk: '+(l.length>4?l.length+' stycken':och(l))+'.':'')+(LT[i]?' '+LT[i]:'');}
const WT=JSON.parse(fs.readFileSync(__dirname+'/bank/svar/uppslag.json'));
const used=new Set(),hit=k=>{if(K[k])used.add(k);return K[k];};const kn={};for(const k in TS)kn['ton-'+id(k)]=k,kn['ton-'+id(TS[k].n)]=k;
for(const q of Q){const p=q.id.slice(0,3),r=q.id[3]=='-'?q.id.slice(4):'';let k,t;
  if(['cap','rev','kap'].includes(p)&&r){k=hit('hs:'+r);t=land(r);}
  else if(p=='fla'&&r){k=hit('fl:'+r);t=land(r);}
  else if(['kar','mar'].includes(p)&&r)k=hit('pl:'+q.a);
  else if(['lan','lam'].includes(p)&&r)k=hit('lan:'+q.a);
  else if(p=='blo'&&r||p=='dju'&&r){const n=LN.find(n=>id(n)==r);k=hit(p+':'+n);t=(K['lan:'+n]||{}).t;t=t&&n+': '+t;}
  else if(p=='sta'&&r){k=hit('sta:'+q.a);}
  else if(p=='stl'&&r){const n=Object.keys(tg.city).find(n=>id(n)==r),s=K['sta:'+n],l=hit('lan:'+q.a);k=l&&{w:l.w,b:l.b,t:n+': '+s.t};}
  else if(p=='ton'&&r||p=='mus'&&r){const key=p=='ton'?kn[q.id]:kn[q.n];k=hit('ton:'+key);t=OM[decodeURIComponent(TS[key].w).replace(/_/g,' ')];}
  else if(p=='kon'&&r)k=hit('kon:'+(q.f.match(/^Verket heter (.*)\.$/)||[])[1]);
  else if(p=='tra'&&r)k=hit('tra:'+q.a);
  else if(p=='led'&&r)k=hit('led:'+q.a);
  else{k=hit(q.id);t=OM[decodeURIComponent(q.src[1].split('/wiki/')[1]||'').replace(/_/g,' ')];}
  if(!k){console.log('SAKNAR KROK',q.id,q.q,q.a);continue;}
  q.hw=k.w;q.h=k.b;q.t=k.t||t;if(!q.t)console.log('SAKNAR BERÄTTELSE',q.id,q.q,q.a);
  // Berättelsen bygger på Wikipedia. Är frågans egen källa en annan får den en egen länk.
  const om=['cap','rev','kap','fla'].includes(p)&&r?svn(CC.find(c=>c.cca2==r.slice(0,2))):p=='stl'&&r?Object.keys(tg.city).find(n=>id(n)==r):['kar','mar','lan','lam','sta'].includes(p)&&r?q.a:['blo','dju'].includes(p)&&r&&LN.find(n=>id(n)==r);
  const namn=p=='led'&&r?q.a:om,u=WT[q.id]||WT[namn]||(namn&&'sv:'+namn);
  if(u)q.s2=['Wikipedia: '+u.slice(3),'https://'+u.slice(0,2)+'.wikipedia.org/wiki/'+encodeURIComponent(u.slice(3).replace(/ /g,'_'))];
  if(!(/^(mus|kon|tra)/.test(p)&&r))delete q.f;}
for(const k in K)if(!used.has(k)&&!/^sta:/.test(k))console.log('OANVÄND',k);
const LJ=JSON.parse(fs.readFileSync(__dirname+'/verktyg/tal/ljudkallor.json'));
// 7. Språk: riktiga röster ur FLEURS och Wikitongues (tal/klipp.json, bank/sprak.txt)
const TAL=JSON.parse(fs.readFileSync(__dirname+'/tal/klipp.json')),ALT={mandarin:['kinesiska','rikskinesiska'],kantonesiska:['kinesiska kantonesiska'],persiska:['farsi','dari'],serbiska:['kroatiska','bosniska','serbokroatiska'],kroatiska:['serbiska','bosniska','serbokroatiska'],hindi:['urdu','hindustani'],urdu:['hindi','hindustani'],indonesiska:['malajiska'],kymriska:['walesiska'],iriska:['gaeliska','irländska','iriska gaeliska'],'skotsk gaeliska':['gaeliska','skotska'],kurmanji:['kurdiska'],sorani:['kurdiska'],filippinska:['tagalog'],yukatekiska:['maya','mayaspråk'],nordsamiska:['samiska'],'kapverdiska':['kapverdisk kreol','kreol'],katalanska:['katalan'],burmesiska:['myanmar']};
for(const l of rd('sprak.txt').filter(x=>x[0]!='#')){const[c,a,w,lv,ws,mw,b,k,t,lj]=l.split('|'),wt=TAL.wikitongues[c];
  const tal=(TAL.fleurs[c]||[1,2,3].map(i=>({f:c+'-'+i}))).filter(x=>fs.existsSync(S+'tal/'+x.f+'.mp3'));if(!tal.length){console.log('SAKNAR KLIPP',c);continue;}
  const u=x=>'https://'+x.slice(0,2)+'.wikipedia.org/wiki/'+encodeURIComponent(x.slice(3).replace(/ /g,'_')),q={id:'spr-'+c,c:'sprak',s:'Lyssna',q:'Vilket språk är det här?',a,w:ws.split(';').map(x=>x.trim()),tal,hw:mw,h:b,k,t,
    src:wt?['Wikitongues ('+wt.licens+')','https://commons.wikimedia.org/wiki/'+encodeURIComponent(wt.fil.replace(/ /g,'_'))]:['FLEURS, Google (CC BY 4.0)','https://huggingface.co/datasets/google/fleurs'],s2:['Wikipedia: '+w.slice(3),u(w)]};
  if(lj){const art=lj.split('; ')[1];q.s3=[];if(LJ.wals[c])q.s3.push(['WALS','https://wals.info/languoid/lect/wals_code_'+LJ.wals[c]]);if(LJ.phoible[c])q.s3.push(['PHOIBLE','https://phoible.org/languages/'+LJ.phoible[c]]);q.s3.push(['Wikipedia: '+art.slice(3),u(art)]);if(art==w)q.s3.pop();}else console.log('SAKNAR LJUDKÄLLA',c);
  const al=ALT[a.toLowerCase().split(' (')[0]];if(al)q.alt=al;if(lv=='2')q.l=2;if(q.w.length!=3||q.w.includes(a))throw Error('fel alternativ '+c);Q.push(q);}
geo.T=tg.T;fs.writeFileSync(S+'karta.json',JSON.stringify(geo));
fs.writeFileSync(S+'fragor.json','[\n'+Q.map(q=>JSON.stringify(q)).join(',\n')+'\n]\n');
const cnt={};Q.forEach(q=>{cnt[q.c]=cnt[q.c]||{};cnt[q.c][q.s]=(cnt[q.c][q.s]||0)+1;});console.log(Q.length,cnt);console.log('utan krok',Q.filter(q=>!q.h).length);
if(skipped.length)console.log('Ej kontrollerade källor, utelämnade frågor:',skipped.length,[...new Set(skipped)].join('\n'));
