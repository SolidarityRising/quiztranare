// Simulerar 60 omgångar och kontrollerar att det alla kan inte kommer tillbaka. Kör: node test/urval.js
const fs=require('fs'),vm=require('vm'),D=__dirname+'/../docs/';const el={style:{},appendChild(){},setAttribute(){},addEventListener(){}};
const g={console,Math,Date,JSON,setTimeout,setInterval(){},localStorage:{getItem:()=>null,setItem(){}},document:{createElement:()=>el,getElementById:()=>el,body:el,addEventListener(){}},navigator:{},location:{hash:'',href:'',search:''},addEventListener(){}};g.window=g;vm.createContext(g);vm.runInContext(fs.readFileSync(D+'gemensamt.js','utf8'),g);const Q=g.Q;
Q.bank=JSON.parse(fs.readFileSync(D+'fragor.json'));Q.by={};Q.bank.forEach(q=>Q.by[q.id]=q);
for(const ny of [false,true]){Q.log={aaaaaaaa:{n:'A',e:[]},bbbbbbbb:{n:'B',e:[]}};let t=Date.now(),known={},had={},rep=0,back=0,bad=0,tot=0,first=0,dup=0;
 for(let s=0;s<60;s++){t+=2.3*864e5;const set=Q.choose(Object.keys(Q.log),12,Q.CK,t,ny);if(set.length!=12)bad++;const tp=new Set();set.forEach(q=>{const k=q.id.startsWith('ton-')&&set.some(x=>x.n==q.id)?'f'+q.id:Q.topic(q);if(tp.has(k))dup++;tp.add(k);tot++;if(known[q.id])back++;if(had[q.id])rep++;had[q.id]=1;let all=true;for(const p in Q.log){const ok=Math.random()<.65;Q.log[p].e.push([t+tot,q.id,ok?1:0,0]);}
  known[q.id]=Object.keys(Q.log).every(p=>Q.memory(p)[q.id].ok);});if(s<1)first=rep;}
 console.log(ny?'bara nya':'vanligt','| frågor',tot,'| kända tillbaka',back,'| repetition',rep,'| samma ämne i en omgång',dup,'| korta omgångar',bad);if(back||ny&&rep||bad||dup)process.exitCode=1;}
Q.log={aaaaaaaa:{n:'A',e:Q.bank.map(q=>[1,q.id,1,0])}};console.log('allt sett:',Q.choose(['aaaaaaaa'],12,Q.CK,0,false).length,'och bara nya:',Q.choose(['aaaaaaaa'],12,Q.CK,0,true).length);
Q.log={aaaaaaaa:{n:'Kim',e:[[1,Q.bank[0].id,1,0]]},cccccccc:{n:'kim ',e:[]}};console.log('ny mobil minns:',!!Q.memory('cccccccc')[Q.bank[0].id].ok);
