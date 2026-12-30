const http=require('http'),fs=require('fs'),path=require('path'),{WebSocketServer,createWebSocketStream}=require('ws'),aedes=require('aedes')(),{chromium}=require('playwright-core');
const S=path.resolve('../docs');const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.mp3':'audio/mpeg','.png':'image/png'};
http.createServer((q,r)=>{let f=S+decodeURIComponent(q.url.split('?')[0]);if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':T[path.extname(f)]||'text/plain'});r.end(b||'');});}).listen(8099);
const ms=http.createServer();new WebSocketServer({server:ms,handleProtocols:()=>'mqtt'}).on('connection',w=>aedes.handle(createWebSocketStream(w)));ms.listen(9001);
const mode=process.argv[2]||'flerval';const errs=[];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const mk=async(n,w,h,m)=>{const c=await b.newContext({viewport:{width:w,height:h},hasTouch:!!m,isMobile:!!m});await c.route(/wikipedia\.org/,r=>r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({query:{pages:{1:{thumbnail:{source:'http://localhost:8099/ikon.png'}}}}})}));await c.route(/googleapis|gstatic/,r=>r.abort());const p=await c.newPage();p.on('pageerror',e=>errs.push(n+': '+e.message));p.on('console',m=>m.type()=='error'&&!/ERR_FAILED/.test(m.text())&&errs.push(n+' konsol: '+m.text()));return p;};
const U='http://localhost:8099/?broker=localhost:9001';
const tv=await mk('tv',1280,720);await tv.goto(U+'#tv');await tv.waitForSelector('.qr svg');const shot=(p,n)=>p.screenshot({path:`s-${mode}-${n}.png`});
const code=await tv.textContent('.kod b');const ph=[];for(const n of['Kim','Alex']){const p=await mk(n,390,844,1);await p.goto(U+'#'+code+'-0');await p.fill('#namn',n);await p.click('text=Gå med');await p.waitForSelector('text=Hej '+n);ph.push(p);}
await tv.waitForFunction(()=>document.querySelectorAll('.spelare span').length==2);await shot(tv,'lobby');await shot(ph[0],'m-lobby');
if(mode=='fritt')await ph[0].click('text=Fritt, som på quizet');await tv.waitForFunction(m=>JSON.parse(localStorage['qt.val']||'{"mode":"flerval"}').mode==m,mode);
// tvinga fram minst en av varje frågetyp
await tv.evaluate(()=>{const o=Q.choose;Q.choose=(a,n,c)=>{const g=f=>Q.shuffle(Q.bank.filter(f))[0];return [g(q=>q.id=='kap-SE'),g(q=>q.au),g(q=>q.id=='fla-NO'),g(q=>q.id.startsWith('kon')),g(q=>q.show&&q.show.s),g(q=>q.show&&q.show.t),g(q=>q.c=='religion'&&/fem grund/.test(q.q)),g(q=>q.m&&q.m.t),g(q=>q.id.startsWith('lan')),g(q=>q.s=='Samiskt')];};});
await ph[0].check('#ny');await tv.waitForSelector('text=Bara nya frågor');await shot(ph[0],'m-kryss');await ph[1].click('text=Starta omgången');
for(let i=0;i<10;i++){await tv.waitForFunction(i=>{const s=Q.debug.state();return s.ph=='q'&&s.i==i},i);const q=await tv.evaluate(i=>Q.debug.state().set[i],i);
 for(let k=0;k<2;k++){const p=ph[k];await p.waitForFunction(t=>document.querySelector('h1').textContent==t&&/Fråga/.test(document.body.textContent),q.q);if(i==0&&k==0||k==0&&(i==1||i==6))await shot(p,'m-q'+i);
  if(q.m){const bx=await p.locator('canvas').boundingBox();await p.touchscreen.tap(bx.x+bx.width*(k?.3:.5),bx.y+bx.height*(k?.5:.42));if(i==0&&k==0)await shot(p,'m-karta');await p.click('text=Lås nålen');}
  else if(mode=='fritt'&&!q.show){await p.fill('#svar',k?'fel svar':q.a.toLowerCase());await p.click('text=Skicka');}
  else await p.locator('button.alt',{hasText:k?q.w[0]:q.a}).first().click();
  if(k==0){await tv.waitForTimeout(150);await shot(tv,'q'+i);}}
 await tv.waitForFunction(()=>Q.debug.state().ph=='rev');await tv.waitForTimeout(200);await shot(tv,'r'+i);if(i==0||i==6)await shot(ph[0],'m-r'+i);
 const res=await tv.evaluate(()=>Q.debug.state().res);console.log(i,q.q.slice(0,50),'|',Object.values(res).map(r=>r.ok+(r.km!=null?' '+r.km+'km':'')).join(', '));
 if(i==1){await ph[1].locator('summary',{hasText:'egen'}).click();await ph[1].fill('#krok','En testkrok');await ph[1].click('text=Spara kroken');await tv.waitForSelector('text=En testkrok');}
 await ph[0].locator('button',{hasText:/^Nästa$/}).click();}
await tv.waitForFunction(()=>Q.debug.state().ph=='palace');await shot(tv,'palats');await ph[0].click('text=Testa minnet');
for(let g=0;g<40&&await tv.evaluate(()=>Q.debug.state().ph)=='recall';g++){if(g==1)await shot(tv,'recall');const s=await ph[0].evaluate(()=>document.querySelector('button.stor').textContent);await ph[0].click('button.stor');await ph[0].waitForTimeout(120);}
await tv.waitForFunction(()=>Q.debug.state().ph=='end');await shot(tv,'slut');
// historik och statistik, återanslutning, synk
await tv.evaluate(()=>{const ps=Object.keys(Q.log);ps.forEach((p,k)=>{const e=[];for(let w=1;w<9;w++)for(let j=0;j<24;j++)e.push([Date.now()-w*7*864e5+j*1e3,'x'+w+'_'+j,Math.random()<.85-w*.05-k*.08?1:0,j%6]);Q.addEvents(p,null,e)})});
await tv.reload();await tv.waitForSelector('.qr svg');await tv.waitForFunction(()=>document.querySelectorAll('.spelare span').length==2,null,{timeout:20000});
await ph[0].waitForSelector('text=Hej Kim',{timeout:20000});await ph[0].waitForFunction(()=>Object.values(Q.log).every(x=>x.e.length>=200),null,{timeout:15000});console.log('synk ok',await ph[0].evaluate(()=>JSON.stringify(Q.counts())));
await tv.click('text=Statistik');await tv.waitForTimeout(500);await shot(tv,'stat');await ph[0].waitForSelector('text=Statistiken visas');await ph[0].click('text=Visa den här också');await ph[0].waitForTimeout(500);await shot(ph[0],'m-stat');
console.log('bredd',await ph[0].evaluate(()=>document.documentElement.scrollWidth),'fel:',errs);await b.close();process.exit(0);})().catch(e=>{console.log('FAIL',e.message.slice(0,600),errs);process.exit(1);});
