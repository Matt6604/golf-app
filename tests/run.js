// Ausführen: node tests/run.js  (ohne Abhängigkeiten, lädt die App-Dateien in einen simulierten Browser)
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert');
const root=path.join(__dirname,'..');
const FILES=['core','calc','views','gps','extra','app'];
function boot(store){
  const els={},handlers={};
  const el=id=>els[id]||(els[id]={style:{},classList:{toggle(){}},dataset:{},innerHTML:'',textContent:'',value:''});
  const ctx={console,setTimeout,clearTimeout,Date,Math,JSON,Promise,
    localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)}},
    document:{addEventListener:(t,f)=>{handlers[t]=f},getElementById:el,createElement:()=>({style:{}}),body:{classList:{toggle(){}},appendChild(){}},visibilityState:'visible'},
    navigator:{onLine:true},location:{protocol:'http:'},scrollTo(){},fetch:async()=>{throw new TypeError('Failed to fetch')},
    AbortController:function(){this.signal={};this.abort=()=>{}},L:undefined};
  ctx.window=ctx;vm.createContext(ctx);
  for(const f of FILES)vm.runInContext(fs.readFileSync(path.join(root,'js',f+'.js'),'utf8'),ctx,{filename:f+'.js'});
  ctx.__els=els;ctx.__handlers=handlers;return ctx;
}
const run=(ctx,code)=>vm.runInContext(code,ctx);
let n=0;const ok=(name,fn)=>{try{fn();n++;console.log('✓',name)}catch(e){console.error('✗',name,'\n ',e.message);process.exitCode=1}};

// ---- 1. Vollständiger Datenbestand ----
const fullState=`
S.courses.push({id:'c1',name:'Eigener Platz',cr:71.2,slope:125,pars:[4,4,3,5,4,4,3,5,4,4,4,3,5,4,4,3,5,4],si:[1,3,5,7,9,11,13,15,17,2,4,6,8,10,12,14,16,18]});
S.rounds=[
 {id:'r1',courseId:'c1',date:'2026-05-01',holes:18,nine:null,hcp:true,finished:true,scores:[5,5,4,6,5,4,4,6,5,5,4,3,6,5,5,4,6,5],cur:17,others:[{name:'Anna',scores:Array(18).fill(5)}],putts:Array(18).fill(2),fw:Array(18).fill(true),pen:[0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],sand:[null,true,...Array(16).fill(null)],mode:'match'},
 {id:'r2',courseId:'c1',date:'2026-05-08',holes:18,nine:null,hcp:true,finished:true,scores:Array(18).fill(5),cur:0,others:[],putts:Array(18).fill(null),fw:Array(18).fill(null),pen:Array(18).fill(0),sand:Array(18).fill(null),mode:'stroke'},
 {id:'r3',courseId:'c1',date:'2026-05-15',holes:18,nine:null,hcp:true,finished:true,scores:Array(18).fill(6),cur:0,others:[],putts:Array(18).fill(null),fw:Array(18).fill(null),pen:Array(18).fill(0),sand:Array(18).fill(null),mode:'stroke'},
 {id:'r4',courseId:'c1',date:'2026-05-20',holes:9,nine:'back',hcp:false,finished:false,scores:[5,4,null,null,null,null,null,null,null],cur:2,others:[],putts:Array(9).fill(null),fw:Array(9).fill(null),pen:Array(9).fill(0),sand:Array(9).fill(null),mode:'stroke'}];
S.greens={c1:{0:{lat:51.1,lng:6.5}}};
S.osm={c1:{at:'2026-05-01',holes:{'1':{line:[[51.1,6.5],[51.1004,6.5]],par:4,hcp:1,gpoly:[[51.1004,6.4999],[51.1005,6.5001],[51.1003,6.5001]],green:{lat:51.1004,lng:6.5,src:'poly'}}},polys:[{k:'bunker',pts:[[1,1],[1,2],[2,2]]}]}};
S.shots=[{club:'Driver',m:210,d:'2026-05-01',r:'r1',h:0,a:[51,6],b:[51.002,6],acc:8},{club:'Eisen 7',m:140,d:'2026-05-01'}];
S.range=[{club:'Eisen 7',out:'gerade',m:140,d:'2026-05-02'}];
S.lastClub='Eisen 7';S.pend={lat:51,lng:6,acc:5,club:'Driver',r:'r1',h:2};
save();`;
const VIEWS=[['home',{}],['courses',{}],['courseEdit',{id:'c1'}],['courseEdit',{}],['newRound',{}],['play',{id:'r1'}],['play',{id:'r4'}],['card',{id:'r1'}],['card',{id:'r4'}],['stats',{}],['data',{}],['map',{id:'r1'}],['range',{}],['hcp',{}]];
function renderAll(ctx,extra=[]){for(const [v,o] of VIEWS.concat(extra)){run(ctx,`V=Object.assign({name:${JSON.stringify(v)}},${JSON.stringify(o)});render()`);}}

ok('alle Ansichten rendern mit vollem Datenbestand',()=>{const c=boot({});run(c,fullState);renderAll(c)});

ok('Backup-Roundtrip: Export → leeres Gerät → Import ergibt identische Daten',()=>{
  const a=boot({});run(a,fullState);const exportTxt=run(a,'JSON.stringify(S)');
  const b=boot({});run(b,`S=normalize(JSON.parse(${JSON.stringify(exportTxt)}));migrate();save()`);
  const pick=ctx=>JSON.parse(run(ctx,`JSON.stringify({rounds:S.rounds,greens:S.greens,osm:S.osm,shots:S.shots,range:S.range,lastClub:S.lastClub,pend:S.pend,courses:S.courses.filter(c=>c.id==='c1')})`));
  assert.deepStrictEqual(pick(b),pick(a));
  assert.strictEqual(run(a,'calcAll().idx'),run(b,'calcAll().idx'));
  renderAll(b);
  // zweiter Roundtrip über localStorage
  const store={};const c=boot(store);run(c,fullState);const d=boot(store);assert.deepStrictEqual(pick(d),pick(c))});

ok('Import einer alten Sicherung (ohne neue Felder) crasht nicht',()=>{
  const old={courses:[{id:'c1',name:'Alt',cr:72,slope:113,pars:Array(18).fill(4)}],rounds:[{id:'r1',courseId:'c1',date:'2025-01-01',holes:18,hcp:true,finished:true,scores:Array(18).fill(5),cur:3}]};
  const c=boot({});run(c,`S=normalize(${JSON.stringify(old)});migrate();save()`);
  for(const [v,o] of [['home',{}],['courses',{}],['stats',{}],['data',{}],['play',{id:'r1'}],['card',{id:'r1'}],['courseEdit',{id:'c1'}]])run(c,`V=Object.assign({name:${JSON.stringify(v)}},${JSON.stringify(o)});render()`);assert.ok(run(c,'S.rounds[0].putts.length')===18)});

ok('Import von Müll wird abgefangen',()=>{const c=boot({});run(c,`S=normalize({courses:'x',rounds:[1,null]});migrate()`);assert.strictEqual(run(c,'S.rounds.length'),0)});

ok('Alte Daten mit Platz-Grüns (c.greens) werden migriert',()=>{
  const st={'golf-v1':JSON.stringify({courses:[{id:'seed-renneshof-gelb',name:'Golfpark Renneshof, Willich (Gelb)',cr:65.6,slope:108,pars:Array(18).fill(4),greens:{2:{lat:1,lng:2}}},{id:'seed-renneshof-rot',name:'Golfpark Renneshof, Willich (Rot)',cr:67,slope:113,pars:Array(18).fill(4)}],rounds:[],seeded:['seed-renneshof-gelb','seed-renneshof-rot']})};
  const c=boot(st);assert.deepStrictEqual(JSON.parse(run(c,'JSON.stringify(getGreen(course("seed-renneshof-rot"),2)||null)')),{lat:1,lng:2});
  assert.ok(run(c,'course("seed-renneshof-gelb").name').includes('Gelb Herren'))});

// ---- 2. Handicap-Rechnung ----
ok('WHS-Tabelle: 3 Runden → bestes Differential minus 2,0; 20 → beste 8',()=>{const c=boot({});
  assert.strictEqual(run(c,'getIdx([{d:20},{d:21},{d:22}])'),18);
  assert.strictEqual(run(c,'getIdx(Array.from({length:20},(_, i)=>({d:10+i})))'),13.5);
  assert.strictEqual(run(c,'getIdx([{d:20},{d:21}])'),null)});
ok('Score Differential: 113/Slope × (AGS − CR)',()=>{const c=boot({});run(c,fullState);
  const d=run(c,'roundDiff(S.rounds[1],null).d');assert.ok(Math.abs(d-(113/125)*(90-71.2))<0.01)});
ok('Handicap-Index wird nie über 54 und rundet auf 0,1',()=>{const c=boot({});assert.strictEqual(run(c,'getIdx([{d:70},{d:71},{d:72}])'),54)});

ok('Range-Training: Schlag speichern, Statistik, Undo',()=>{const c=boot({});run(c,fullState);
  run(c,"V={name:'range'};XACT.rcClub({dataset:{v:'Driver'}});XACT.rcShot({dataset:{v:'links'}});XACT.rcShot({dataset:{v:'gerade'}})");
  assert.strictEqual(run(c,'S.range.length'),3);assert.ok(run(c,'$.innerHTML').includes('Treffbild'));
  run(c,'XACT.rcUndo()');assert.strictEqual(run(c,'S.range.length'),2)});
ok('Wind: Gegenwind verlängert, Rückenwind verkürzt die gefühlte Entfernung',()=>{const c=boot({});run(c,fullState);
  run(c,"S.rounds[0].cur=0;V={name:'play',id:'r1'};render();WX={t:Date.now(),lat:51.1,lng:6.5,temp:12,code:1,speed:20,dir:0,gust:25}"); // Wind aus Norden, Loch 1 zeigt nach Norden
  const adj=run(c,'wxAdj(150)');assert.ok(adj>150,'Gegenwind: '+adj);
  run(c,"WX.dir=180");assert.ok(run(c,'wxAdj(150)')<150);
  run(c,"WX.dir=90");assert.strictEqual(run(c,'wxAdj(150)'),150)});
ok('Handicap-Rechner: manuelle Runden und Spielvorgabe',()=>{const c=boot({});run(c,fullState);
  run(c,"S.hcm=[{ags:90,cr:72,slope:130},{ags:95,cr:72,slope:130},{ags:100,cr:72,slope:130}]");
  const idx=run(c,'manualIdx().idx');assert.ok(Math.abs(idx-(113/130*18-2))<0.06,String(idx));
  assert.strictEqual(run(c,'courseHcp(18.4,125,71.2,72)'),Math.round(18.4*125/113+(71.2-72)));
  run(c,"V={name:'hcp'};render()");assert.ok(run(c,'$.innerHTML').includes('Spielvorgabe'))});

ok('Einfach-Modus blendet Funktionen aus, Daten bleiben erhalten',()=>{const c=boot({});run(c,fullState);
  run(c,'S.rounds[0].cur=0');const before=run(c,'JSON.stringify([S.rounds,S.shots,S.greens,S.osm,S.range])');
  run(c,"setPreset('simple');save();S.rounds[0].cur=0;V={name:'play',id:'r1'};render()");const play=run(c,'$.innerHTML');
  for(const t of ['Putts','Fairway getroffen','Strafschläge','Schläge tracken','Flight','Stableford','id="wx"'])assert.ok(!play.includes(t),'sichtbar: '+t);
  assert.ok(play.includes('Birdie')&&play.includes('Weiter'));
  run(c,"V={name:'stats'};render()");const st=run(c,'$.innerHTML');
  for(const t of ['Ø Putts','Strafschläge pro','Up-and-down','Schläger<'])assert.ok(!st.includes(t),'sichtbar: '+t);
  run(c,"V={name:'home'};render()");assert.ok(!run(c,'$.innerHTML').includes('Range-Training'));
  run(c,"V={name:'newRound'};render()");assert.ok(!run(c,'$.innerHTML').includes('Mitspieler'));
  run(c,"V={name:'card',id:'r1'};render()");assert.ok(!run(c,'$.innerHTML').includes('Anna'));
  assert.strictEqual(run(c,'JSON.stringify([S.rounds,S.shots,S.greens,S.osm,S.range])'),before);
  // Roundtrip behält die Einstellung, Alles stellt alles wieder her
  const d=boot({});run(d,`S=normalize(JSON.parse(${JSON.stringify(run(c,'JSON.stringify(S)'))}));migrate()`);assert.strictEqual(run(d,"opt('putts')"),false);
  run(c,"setPreset('all');S.rounds[0].cur=0;V={name:'play',id:'r1'};render()");const all=run(c,'$.innerHTML');
  for(const t of ['Putts','Strafschläge','Schläge tracken','Flight'])assert.ok(all.includes(t),'fehlt: '+t);
  run(c,"V={name:'data'};render()");assert.ok(run(c,'$.innerHTML').includes('Funktionen'));
  run(c,"XACT.opt({dataset:{v:'wx'}})");assert.strictEqual(run(c,"opt('wx')"),false);run(c,"XACT.opt({dataset:{v:'wx'}})");assert.strictEqual(run(c,"opt('wx')"),true)});
ok('Standard (ohne Einstellungen) zeigt alle Funktionen',()=>{const c=boot({});run(c,fullState);assert.ok(['sf','putts','pen','track','rec','wx','osm','flight','range'].every(k=>run(c,`opt('${k}')`)))});
console.log(n+' Tests bestanden');
