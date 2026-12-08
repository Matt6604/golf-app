const KEY='golf-v1';
function normalize(d){d=d&&typeof d==='object'?d:{};
  d.courses=(Array.isArray(d.courses)?d.courses:[]).filter(c=>c&&c.id&&Array.isArray(c.pars)&&c.pars.length===18);
  d.rounds=(Array.isArray(d.rounds)?d.rounds:[]).filter(r=>r&&r.id&&Array.isArray(r.scores));
  d.seeded=Array.isArray(d.seeded)?d.seeded:[];d.greens=d.greens||{};d.osm=d.osm||{};d.shots=Array.isArray(d.shots)?d.shots:[];d.range=Array.isArray(d.range)?d.range:[];
  d.rounds.forEach(r=>{const n=r.scores.length;r.others=Array.isArray(r.others)?r.others:[];
    ['putts','fw','sand'].forEach(k=>{if(!Array.isArray(r[k]))r[k]=Array(n).fill(null)});
    if(!Array.isArray(r.pen))r.pen=Array(n).fill(0);r.mode=r.mode||'stroke';r.cur=Math.max(0,Math.min(r.cur||0,n-1))});
  d.opts=d.opts&&typeof d.opts==='object'?d.opts:{};d.v=2;return d}
let S=normalize({});
try{const r=localStorage.getItem(KEY);if(r)S=normalize(JSON.parse(r))}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const gk=c=>c.group||c.id;
const savedGreen=(c,h)=>((S.greens||{})[gk(c)]||{})[h];
const osmOf=c=>(S.osm||{})[gk(c)];
const getGreen=(c,h)=>{const s=savedGreen(c,h);if(s)return s;const o=osmOf(c);return o&&o.holes&&o.holes[h+1]?o.holes[h+1].green:undefined};
const setGreen=(c,h,v)=>{S.greens=S.greens||{};const k=gk(c);S.greens[k]=S.greens[k]||{};if(v)S.greens[k][h]=v;else delete S.greens[k][h]};
const course=id=>S.courses.find(c=>c.id===id);
const idxs=r=>r.holes===18?[...Array(18).keys()]:(r.nine==='back'?[9,10,11,12,13,14,15,16,17]:[0,1,2,3,4,5,6,7,8]);
const fmtD=d=>new Date(d+'T12:00').toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'});
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
function stats(r){const c=course(r.courseId);const ix=idxs(r);let sum=0,par=0,n=0;
  ix.forEach((h,i)=>{const s=r.scores[i];if(s!=null){sum+=s;par+=c.pars[h];n++}});return{sum,par,n,total:ix.length,diff:sum-par}}
const sgn=n=>n>0?'+'+n:n===0?'±0':String(n);
const roundTitle=r=>{const c=course(r.courseId);return esc(c?c.name:'?')+' · '+r.holes+' Loch'+(r.holes===9?(r.nine==='back'?' (hinten)':' (vorne)'):'')};

// Mitgelieferte Plätze: werden einmal angelegt, bestehende Daten bleiben unberührt, gelöschte kommen nicht zurück.
const SEED=[
 {id:'seed-renneshof-gelb',group:'renneshof',name:'Golfpark Renneshof, Willich (Gelb Herren)',cr:65.6,slope:108},
 {id:'seed-renneshof-rot',group:'renneshof',name:'Golfpark Renneshof, Willich (Rot Damen)',cr:67.0,slope:113},
 {id:'seed-renneshof-gelb-d',group:'renneshof',name:'Golfpark Renneshof, Willich (Gelb Damen)',cr:70.2,slope:117},
 {id:'seed-renneshof-rot-h',group:'renneshof',name:'Golfpark Renneshof, Willich (Rot Herren)',cr:62.4,slope:105}];
const SEED_RENAME={'Golfpark Renneshof, Willich (Gelb)':'Golfpark Renneshof, Willich (Gelb Herren)','Golfpark Renneshof, Willich (Rot)':'Golfpark Renneshof, Willich (Rot Damen)'};
function migrate(){S.seeded=S.seeded||[];
 SEED.forEach(s=>{if(S.seeded.includes(s.id))return;S.seeded.push(s.id);
  if(!S.courses.some(c=>c.id===s.id))S.courses.push({...s,pars:[4,4,3,5,3,4,4,4,4,4,4,4,4,3,4,4,3,5],si:[5,7,9,3,11,13,15,17,1,4,10,14,12,16,8,6,18,2]})});
 S.courses.forEach(c=>{if(/^seed-renneshof/.test(c.id))c.group='renneshof';if(SEED_RENAME[c.name])c.name=SEED_RENAME[c.name]});
 S.greens=S.greens||{};
 S.courses.forEach(c=>{if(c.greens){const k=gk(c);S.greens[k]=Object.assign({},c.greens,S.greens[k]);delete c.greens}});
 try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
migrate();
const $=document.getElementById('app');
let V={name:'home'};   // aktuelle Ansicht
const VIEWS_X={},XACT={};
const OPTS=[['sf','Stableford-Punkte live','Punkte im Kopf der Spielansicht'],['putts','Putts, Fairway, Grün in Regulation','Eingabe pro Loch und Statistik'],['pen','Strafschläge und Bunker','Eingabe pro Loch und Statistik'],['track','Schlag-Tracking und Schlägerstatistik','Schlagweiten per GPS messen'],['rec','Schlägerempfehlung','passend zur Entfernung zum Grün'],['wx','Wetter und Wind','Open-Meteo, gefühlte Entfernung'],['osm','OpenStreetMap-Overlay und Loch-Erkennung','Grünflächen, Bunker, Lochwechsel-Hinweis'],['flight','Mitspieler und Spielmodi','Flight-Scorekarte'],['range','Range-Training','Knopf auf dem Startbildschirm']];
const opt=k=>!(S.opts&&S.opts[k]===false);
function setPreset(kind){S.opts={};OPTS.forEach(([k])=>{S.opts[k]=kind==='all'})}
let WL=null;
async function wake(){try{if('wakeLock' in navigator&&!WL){WL=await navigator.wakeLock.request('screen');WL.addEventListener('release',()=>{WL=null})}}catch(e){}}
function unwake(){try{if(WL)WL.release()}catch(e){}WL=null}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&(V.name==='play'||V.name==='map'))wake()});
const go=(name,o={})=>{stopMap();if(name!=='play'&&name!=='map')unwake();V={name,...o};render();scrollTo(0,0)};
