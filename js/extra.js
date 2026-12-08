// Zusatzfunktionen: Range-Training, Wetter/Wind, Handicap-Rechner
// ---------- Range-Training ----------
const OUTS=[['gerade','🎯','Gerade','#16a34a'],['links','⬅️','Links','#2563eb'],['rechts','➡️','Rechts','#d97706'],['duenn','⤵️','Dünn','#7c3aed'],['fett','⏬','Fett','#92400e'],['top','⤴️','Getoppt','#dc2626']];
function rangeView(){
  const club=S.rangeClub||S.lastClub||'Eisen 7',rg=S.range||[],td=today(),ts=rg.filter(s=>s.d===td),tc=ts.filter(s=>s.club===club);
  const rows=CLUBS.map(k=>{const a=rg.filter(s=>s.club===k);if(!a.length)return null;const n=a.length,cnt=o=>a.filter(s=>s.out===o).length,ms=a.filter(s=>s.m).map(s=>s.m);
    return{k,n,cnt,avg:ms.length?Math.round(ms.reduce((x,y)=>x+y,0)/ms.length):null}}).filter(Boolean);
  $.innerHTML=`<button class="back" data-a="home">‹ Start</button><h1>Range-Training</h1>
  <div class="card"><div class="mut">Heute: <b>${ts.length}</b> Bälle · ${esc(club)}: <b>${tc.length}</b></div>
  <div class="pill" style="margin-top:10px">${CLUBS.map(k=>`<button class="${k===club?'on':''}" data-a="rcClub" data-v="${k}">${k}</button>`).join('')}</div>
  <label style="margin-top:4px">Weite in m (optional, z. B. vom Launch-Monitor)</label><input id="rm" type="number" inputmode="numeric" min="0" max="400" placeholder="–">
  <div class="outs">${OUTS.map(([k,i,l])=>`<button data-a="rcShot" data-v="${k}"><span>${i}</span>${l}</button>`).join('')}</div>
  <button class="full ghost" data-a="rcUndo">Letzten Schlag rückgängig</button></div>
  ${rows.length?'<h2>Treffbild pro Schläger</h2>'+rows.map(r=>`<div class="card"><div class="sp"><b>${r.k}</b><span class="mut">${r.n} Bälle${r.avg?' · Ø '+r.avg+' m':''}</span></div>
  <div class="stack">${OUTS.map(([k,i,l,c])=>r.cnt(k)?`<i style="width:${100*r.cnt(k)/r.n}%;background:${c}"></i>`:'').join('')}</div>
  <div class="legend">${OUTS.filter(o=>r.cnt(o[0])).map(([k,i,l])=>l+' '+Math.round(100*r.cnt(k)/r.n)+' %').join(' · ')}</div></div>`).join(''):'<p class="empty">Noch keine Range-Bälle. Wähle einen Schläger und tippe nach jedem Schlag, wie er geflogen ist.</p>'}`;
}
VIEWS_X.range=rangeView;
XACT.range=()=>go('range');
XACT.rcClub=(t,id,a)=>{S.rangeClub=t.dataset.v;save();render()};
XACT.rcShot=(t)=>{const m=parseInt((document.getElementById('rm')||{}).value);S.range=S.range||[];
  S.range.push({club:S.rangeClub||S.lastClub||'Eisen 7',out:t.dataset.v,m:m>0&&m<=400?m:null,d:today(),t:Date.now()});save();render()};
XACT.rcUndo=()=>{(S.range||[]).pop();save();render()};

// ---------- Wetter & Wind (Open-Meteo, ohne Schlüssel) ----------
let WX=null;
const WXC=c=>c===0?['☀️','klar']:c<=3?['⛅','wolkig']:c<=48?['🌫️','Nebel']:c<=57?['🌦️','Niesel']:c<=67?['🌧️','Regen']:c<=77?['🌨️','Schnee']:c<=82?['🌧️','Schauer']:['⛈️','Gewitter'];
const bearing=(a,b,c,d)=>{const t=x=>x*Math.PI/180,y=Math.sin(t(d-b))*Math.cos(t(c)),x=Math.cos(t(a))*Math.sin(t(c))-Math.sin(t(a))*Math.cos(t(c))*Math.cos(t(d-b));return(Math.atan2(y,x)*180/Math.PI+360)%360};
const DIRS=['N','NO','O','SO','S','SW','W','NW'],dirName=d=>DIRS[Math.round(d/45)%8];
function playHeading(){ // Spielrichtung des aktuellen Lochs
  const r=S.rounds.find(x=>x.id===V.id);if(!r)return null;const c=course(r.courseId),h=idxs(r)[r.cur],om=osmOf(c),o=om&&om.holes[h+1];
  if(o&&o.line&&o.line.length>1){const a=o.line[0],b=o.line[o.line.length-1];return bearing(a[0],a[1],b[0],b[1])}
  if(POS&&GREEN)return bearing(POS.latitude,POS.longitude,GREEN.lat,GREEN.lng);return null}
function wxPlace(){if(POS)return[POS.latitude,POS.longitude];if(GREEN)return[GREEN.lat,GREEN.lng];return null}
function wxComp(){if(!WX)return null;const hd=playHeading();if(hd==null)return{head:null};const a=(WX.dir-hd+360)%360*Math.PI/180;return{head:WX.speed*Math.cos(a),cross:WX.speed*Math.sin(a)}}
function wxAdj(d){if(!opt('wx'))return d;const c=wxComp();if(!c||c.head==null)return d;const f=c.head>0?c.head*0.0063:c.head*0.0031;return Math.round(d*(1+f))}
function wxShow(){const el=document.getElementById('wx');if(!el||!WX)return;const [ic,tx]=WXC(WX.code),c=wxComp();
  let w='Wind '+Math.round(WX.speed)+' km/h aus '+dirName(WX.dir)+(WX.gust>WX.speed+8?' (Böen '+Math.round(WX.gust)+')':'');
  let rel='';if(c&&c.head!=null){const hv=Math.round(Math.abs(c.head)),cv=Math.round(Math.abs(c.cross));rel=(hv>=3?(c.head>0?'Gegenwind ':'Rückenwind ')+hv+' km/h':'kaum Längswind')+(cv>=3?' · Seitenwind von '+(c.cross>0?'rechts':'links')+' '+cv+' km/h':'')}
  el.innerHTML=`<div class="card wxc"><span class="ic">${ic}</span><div><b>${Math.round(WX.temp)} °C · ${tx}</b><div class="mut">${w}${rel?'<br>'+rel:''}</div></div></div>`;
  if(typeof showGd==='function')showGd()}
async function wxUpdate(){if(!opt('wx'))return;const p=wxPlace();if(!p)return;
  if(WX&&Date.now()-WX.t<10*60e3&&Math.abs(WX.lat-p[0])<.02&&Math.abs(WX.lng-p[1])<.03){wxShow();return}
  if(WX&&WX.busy)return;const prev=WX;WX={...(prev||{}),busy:true};
  try{const la=p[0].toFixed(2),lo=p[1].toFixed(2); // gerundet: nur ca. 1 km genau an den Dienst
    const r=await fetch('https://api.open-meteo.com/v1/forecast?latitude='+la+'&longitude='+lo+'&current=temperature_2m,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m&wind_speed_unit=kmh&timezone=auto');
    if(!r.ok)throw new Error('HTTP '+r.status);const j=(await r.json()).current;
    WX={t:Date.now(),lat:p[0],lng:p[1],temp:j.temperature_2m,code:j.weather_code,speed:j.wind_speed_10m,dir:j.wind_direction_10m,gust:j.wind_gusts_10m};wxShow()}
  catch(e){WX=prev;const el=document.getElementById('wx');if(el&&!prev)el.innerHTML='';}}

// ---------- Handicap-Rechner ----------
function courseHcp(idx,slope,cr,par){return Math.round(idx*slope/113+(cr-par))}
function manualIdx(){const rows=(S.hcm||[]).filter(r=>r.ags>0&&r.cr>0&&r.slope>0).map(r=>({d:Math.round(113/r.slope*(r.ags-r.cr)*10)/10}));return{rows,idx:getIdx(rows)}}
function hcpView(){
  const A=calcAll(),last=A.diffs.slice(-20),t=tbl(last.length),used=new Set(last.map((x,i)=>[x.d,i]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).slice(0,t[0]).map(x=>x[1]));
  const m=S.hcm=S.hcm||[];if(!m.length)m.push({ags:'',cr:'',slope:''});
  const base=V.hi!=null?V.hi:(A.idx!=null?A.idx:'');
  $.innerHTML=`<button class="back" data-a="stats">‹ Statistik</button><h1>Handicap-Rechner</h1>
  <h2>Meine Score Differentials</h2><div class="card">${last.length?`<table><tr><th>Datum</th><th style="text-align:left">Runde</th><th>Diff.</th></tr>${last.map((x,i)=>`<tr><td>${fmtD(x.date).slice(0,6)}</td><td style="text-align:left;font-size:13px">${esc(x.info||'')}</td><td class="${used.has(i)&&A.idx!=null?'e':''}"><b>${x.d.toFixed(1)}</b></td></tr>`).join('')}</table><p class="mut">Grün = zählt für den Index (die besten ${t[0]} von ${last.length}${t[1]?', '+t[1].toFixed(1).replace('.',',')+' Anpassung':''}). Differential = 113 ÷ Slope × (AGS − Course Rating).</p>`:'<p class="mut">Noch keine handicap-relevante Runde.</p>'}</div>
  <h2>Andere Runden durchrechnen</h2><div class="card"><p class="mut" style="margin-top:0">AGS = bereinigter Bruttoscore (18 Loch). Mindestens 3 Runden für einen Index.</p>
  <div class="hc-row mut" style="font-size:13px"><span>AGS</span><span>Course Rating</span><span>Slope</span><span></span></div>
  ${m.map((r,i)=>`<div class="hc-row"><input data-hc="ags" data-i="${i}" type="number" inputmode="numeric" value="${r.ags}"><input data-hc="cr" data-i="${i}" type="number" inputmode="decimal" step="0.1" value="${r.cr}"><input data-hc="slope" data-i="${i}" type="number" inputmode="numeric" value="${r.slope}"><button class="del" data-a="hcDel" data-v="${i}">×</button></div>`).join('')}
  <button class="sec full" style="margin-top:6px" data-a="hcAdd" ${m.length>=20?'disabled':''}>+ Runde</button><div id="hcres" style="margin-top:12px">${hcRes()}</div></div>
  <h2>Spielvorgabe für meine Plätze</h2><div class="card"><label style="margin-top:0">Handicap-Index</label><input id="hci" type="number" inputmode="decimal" step="0.1" value="${base}" placeholder="z. B. 18.4"><div id="hct">${hcTable(base)}</div></div>`;
}
function hcRes(){const x=manualIdx();return x.idx==null?`<div class="mut">${x.rows.length}/3 Runden eingetragen.</div>`:`<div class="mut">Handicap-Index aus ${x.rows.length} Runden</div><div class="idx" style="font-size:52px">${x.idx.toFixed(1)}</div><div class="mut" style="text-align:center">Differentials: ${x.rows.map(r=>r.d.toFixed(1)).join(' · ')}</div>`}
function hcTable(idx){idx=parseFloat(idx);if(isNaN(idx))return'<p class="mut">Index eingeben, dann siehst du die Spielvorgabe je Platz.</p>';
  return`<table style="margin-top:10px"><tr><th style="text-align:left">Platz</th><th>18 Loch</th><th>9 Loch</th></tr>${S.courses.map(c=>{const par=c.pars.reduce((a,b)=>a+b,0),p1=c.pars.slice(0,9).reduce((a,b)=>a+b,0);return`<tr><td style="text-align:left;font-size:14px">${esc(c.name)}</td><td><b>${courseHcp(idx,c.slope,c.cr,par)}</b></td><td><b>${Math.round(idx/2*c.slope/113+(c.cr/2-p1))}</b></td></tr>`}).join('')}</table><p class="mut">Spielvorgabe = Index × Slope ÷ 113 + (Course Rating − Par). 9 Loch mit halbem Index und halbem Rating (vordere 9).</p>`}
VIEWS_X.hcp=hcpView;
XACT.hcp=()=>go('hcp');
XACT.hcAdd=()=>{S.hcm=S.hcm||[];if(S.hcm.length<20)S.hcm.push({ags:'',cr:S.hcm.length?S.hcm[S.hcm.length-1].cr:'',slope:S.hcm.length?S.hcm[S.hcm.length-1].slope:''});save();render()};
XACT.hcDel=(t)=>{S.hcm.splice(+t.dataset.v,1);save();render()};
document.addEventListener('input',e=>{const t=e.target;if(!t||!t.dataset)return;
  if(t.dataset.hc){const r=(S.hcm||[])[+t.dataset.i];if(!r)return;r[t.dataset.hc]=t.value===''?'':parseFloat(t.value);save();const el=document.getElementById('hcres');if(el)el.innerHTML=hcRes()}
  else if(t.id==='hci'){V.hi=t.value;const el=document.getElementById('hct');if(el)el.innerHTML=hcTable(t.value)}});

// ---------- Einstellungen: Funktionen ein-/ausblenden ----------
XACT.opt=t=>{S.opts=S.opts||{};const k=t.dataset.v;S.opts[k]=!opt(k);save();render()};
XACT.preset=t=>{setPreset(t.dataset.v);save();render()};
