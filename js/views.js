const ICON={home:'<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',stats:'<path d="M5 20V11M12 20V4M19 20v-6"/>',courses:'<path d="M7 21V3M7 4h11l-2.5 4L18 12H7"/>',data:'<path d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v3h16v-3"/>'};
const TABS=[['home','Start'],['stats','Statistik'],['courses','Plätze'],['data','Mehr']];
function tabs(){const el=document.getElementById('tabs');if(!el)return;const show=['home','stats','courses','data'].includes(V.name);
  el.style.display=show?'flex':'none';document.body.classList.toggle('hastabs',show);
  el.innerHTML=TABS.map(([k,l])=>`<button class="tab ${V.name===k?'on':''}" data-a="${k}"><svg viewBox="0 0 24 24">${ICON[k]}</svg><span>${l}</span></button>`).join('')}
function render(){(({home,courses,courseEdit,newRound,play,card,stats:statsView,map:mapView,data:dataView})[V.name]||VIEWS_X[V.name])();tabs()}

function home(){
  const A0=calcAll(),open=S.rounds.filter(r=>!r.finished),done=S.rounds.filter(r=>r.finished&&course(r.courseId)).sort((a,b)=>b.date.localeCompare(a.date));
  $.innerHTML=`<div class="top"><div><div class="top-s">Golf-Scorekarte</div><div class="top-t">${A0.idx==null?'Willkommen':'Handicap-Index'}</div></div>${A0.idx==null?'<div class="top-n">⛳</div>':'<div class="top-n">'+A0.idx.toFixed(1)+'</div>'}</div>
  ${open.map(r=>{const s=stats(r);return`<div class="card"><div class="sp"><div><div class="mut">Laufende Runde</div><div style="font-weight:800;font-size:20px">${roundTitle(r)}</div><div class="mut">${fmtD(r.date)} · ${s.n}/${s.total} Löcher</div></div><div class="pbig">${s.n?sgn(s.diff):'–'}</div></div><div class="progress"><i style="width:${100*s.n/s.total}%"></i></div><div class="row" style="margin-top:14px"><button data-a="resume" data-id="${r.id}">Fortführen</button><button class="del" style="flex:none;min-width:110px" data-a="delRound" data-id="${r.id}">Löschen</button></div></div>`}).join('')}
  <button class="full cta" data-a="newRound" ${S.courses.length?'':'disabled'}>⛳ Neue Runde starten</button>
  ${opt('range')?'<button class="full sec" style="margin-top:10px" data-a="range">🎯 Range-Training</button>':''}
  ${S.courses.length?'':'<p class="empty">Lege zuerst unter „Plätze“ einen Golfplatz an.</p>'}
  ${done.length?'<h2>Letzte Runden</h2>'+done.slice(0,10).map(r=>{const s=stats(r);return`<div class="card sp" data-a="card" data-id="${r.id}"><div><div style="font-weight:700">${roundTitle(r)}</div><div class="mut">${fmtD(r.date)}${r.others&&r.others.length?' · mit '+r.others.map(o=>esc(o.name)).join(', '):''}</div><span class="tag">${r.hcp?'Handicap':'ohne HCP'}</span></div><div><div class="pbig">${sgn(s.diff)}</div><div class="mut" style="text-align:right">${s.sum} Schläge</div></div></div>`}).join(''):(open.length?'':'<p class="empty">Noch keine Runde gespielt.<br>Starte oben deine erste Runde.</p>')}`;
}

function courses(){
  $.innerHTML=`<button class="back" data-a="home">‹ Zurück</button><h1>Golfplätze</h1>
  ${S.courses.map(c=>`<div class="card sp" data-a="editCourse" data-id="${c.id}"><div><b>${esc(c.name)}</b><div class="mut">Par ${c.pars.reduce((a,b)=>a+b,0)} · CR ${c.cr} · Slope ${c.slope}</div></div><span class="mut">Bearbeiten ›</span></div>`).join('')||'<p class="mut">Noch kein Platz angelegt.</p>'}
  <button class="full sec" style="margin-bottom:8px" data-a="osmSearchUi">🔎 Platz aus OpenStreetMap suchen</button>
  ${V.osm?`<div class="card"><label style="margin-top:0">Name des Golfplatzes</label><input id="osq" value="${esc(V.osq||'')}" placeholder="z. B. Renneshof"><button class="full" style="margin-top:8px" data-a="osSearch">Suchen</button>${(V.osr||[]).map((x,i)=>`<div class="sp" style="padding:10px 0;border-bottom:1px solid var(--line)"><span>${esc(x.name)}</span><button class="sec" style="min-height:44px;flex:none" data-a="osPick" data-v="${i}">Anlegen</button></div>`).join('')}<p class="mut">Pars und Löcher kommen aus OpenStreetMap, Rating und Slope musst du danach selbst eintragen.</p></div>`:''}
  <button class="full" data-a="editCourse">+ Platz manuell hinzufügen</button>`;
}

function courseEdit(){
  const c=V.id?course(V.id):{name:'',cr:72,slope:113,pars:Array(18).fill(4)};
  $.innerHTML=`<button class="back" data-a="courses">‹ Zurück</button><h1>${V.id?'Platz bearbeiten':'Neuer Platz'}</h1>
  <label>Name</label><input id="cn" value="${esc(c.name)}" placeholder="z. B. GC Musterstadt">
  <div class="row"><div><label>Course Rating (18 Loch)</label><input id="cr" type="number" step="0.1" value="${c.cr}"></div>
  <div><label>Slope Rating</label><input id="sl" type="number" min="55" max="155" value="${c.slope}"></div></div>
  <label>Par pro Loch</label><div class="pars">${c.pars.map((p,i)=>`<div><div class="mut" style="text-align:center;font-size:11px">${i+1}</div><input class="par" type="number" min="3" max="6" value="${p}"></div>`).join('')}</div>
  <label>Vorgabe-Index (Stroke Index 1–18) pro Loch, für die Handicap-Berechnung</label><div class="pars">${(c.si||c.pars.map((_,i)=>i+1)).map((p,i)=>`<div><div class="mut" style="text-align:center;font-size:11px">${i+1}</div><input class="si" type="number" min="1" max="18" value="${p}"></div>`).join('')}</div>
  <p class="mut">Für 9-Loch-Runden wird das halbe Course Rating verwendet, bei gleichem Slope. Echte 9-Loch-Werte kommen mit der Handicap-Berechnung.</p>
  <button class="full" data-a="saveCourse">Speichern</button>
  ${V.id?'<button class="full del" style="margin-top:8px" data-a="delCourse">Platz löschen</button>':''}`;
}

function newRound(){
  const o=V.o||(V.o={courseId:S.courses[0].id,holes:18,nine:'front',hcp:true,date:today()});
  $.innerHTML=`<button class="back" data-a="home">‹ Zurück</button><h1>Neue Runde</h1>
  <label>Platz</label><select id="rc">${S.courses.map(c=>`<option value="${c.id}" ${c.id===o.courseId?'selected':''}>${esc(c.name)}</option>`).join('')}</select>
  <label>Datum</label><input id="rd" type="date" value="${o.date}">
  <label>Löcher</label><div class="seg"><button data-a="holes" data-v="9" class="${o.holes===9?'on':''}">9 Loch</button><button data-a="holes" data-v="18" class="${o.holes===18?'on':''}">18 Loch</button></div>
  ${o.holes===9?`<label>Welche 9?</label><div class="seg"><button data-a="nine" data-v="front" class="${o.nine==='front'?'on':''}">Vordere (1–9)</button><button data-a="nine" data-v="back" class="${o.nine==='back'?'on':''}">Hintere (10–18)</button></div>`:''}
  ${opt('flight')?`<label>Mitspieler (optional, mit Komma getrennt, max. 3)</label><input id="rp" value="${esc(o.pl||'')}" placeholder="z. B. Anna, Ben">
  <label>Spielmodus im Flight (bei Mitspielern)</label><div class="seg">${[['stroke','Zählspiel'],['stableford','Stableford'],['match','Lochspiel']].map(([k,l])=>`<button data-a="mode" data-v="${k}" class="${(o.mode||'stroke')===k?'on':''}">${l}</button>`).join('')}</div>`:''}
  <label class="chk"><input id="rh" type="checkbox" ${o.hcp?'checked':''}><span style="color:var(--ink);font-size:16px">Runde ist handicap-relevant</span></label>
  <button class="full" style="margin-top:20px" data-a="startRound">Runde starten</button>`;
}

function shareText(r){const c=course(r.courseId),ix=idxs(r),st=stats(r),idx=calcAll().idx,sf=stableford(r,r.scores,idx),pp=ix.reduce((s,hh)=>s+c.pars[hh],0);
  let t='⛳ '+c.name+'\n'+fmtD(r.date)+' · '+r.holes+' Loch'+(r.hcp?' · Handicap-Runde':'')+'\nIch: '+st.sum+' Schläge ('+sgn(st.diff)+') · Stableford '+(sf.hasNet?sf.net+' netto':sf.gross+' brutto')+'\n';
  (r.others||[]).forEach(o=>{const a=o.scores.reduce((x,y)=>x+(y||0),0);t+=o.name+': '+a+' Schläge ('+sgn(a-pp)+')\n'});
  return t+'\n'+ix.map((hh,i)=>(hh+1)+': '+r.scores[i]).join(' · ')}
function flightHtml(r,ix,c,idx){const all=[0,...r.others.map((_,k)=>k+1)],mode=r.mode||'stroke';
  const rows=all.map(k=>{const a=plScores(r,k);let sm=0,pr=0,nn=0;ix.forEach((hh,q)=>{if(a[q]!=null){sm+=a[q];pr+=c.pars[hh];nn++}});const f=stableford(r,a,k===0?idx:null);let ex;
    if(mode==='match'){if(k===0)ex='–';else{let w=0,l=0;ix.forEach((hh,q)=>{const m=r.scores[q],o=a[q];if(m==null||o==null)return;if(m<o)w++;else if(m>o)l++});const d=w-l;ex=d===0?'gleich':d>0?'Ich '+d+' auf':'Ich '+(-d)+' ab'}}
    else if(mode==='stableford')ex=(k===0&&f.hasNet?f.net:f.gross)+' Pkt';
    else ex=nn?sm+' ('+sgn(sm-pr)+')':'–';
    return`<tr><td style="text-align:left">${esc(plName(r,k))}</td><td>${nn}/${ix.length}</td><td><b>${ex}</b></td></tr>`}).join('');
  return`<div class="card"><b>Flight · ${({match:'Lochspiel',stableford:'Stableford',stroke:'Zählspiel'})[mode]}</b><table style="margin-top:6px"><tr><th style="text-align:left">Spieler</th><th>Löcher</th><th>Stand</th></tr>${rows}</table></div>`}
function play(){
  const r=S.rounds.find(x=>x.id===V.id),c=course(r.courseId),ix=idxs(r),i=r.cur,h=ix[i],par=c.pars[h],p=(opt('flight')&&V.p)||0,arr=plScores(r,p),s=arr[i];
  r.others=r.others||[];r.pen=r.pen||Array(ix.length).fill(0);r.sand=r.sand||Array(ix.length).fill(null);r.putts=r.putts||Array(ix.length).fill(null);r.fw=r.fw||Array(ix.length).fill(null);
  const idx=calcAll().idx,sk=(p===0&&idx!=null)?strokesFor(r,idx):null,si=(c.si||[])[h];
  let sum=0,pp=0,n=0;ix.forEach((hh,k)=>{if(arr[k]!=null){sum+=arr[k];pp+=c.pars[hh];n++}});
  const sf=stableford(r,arr,p===0?idx:null),pts=sc=>sc==null?null:Math.max(0,2+par+(sk?sk[i]:0)-sc);
  const pt=r.putts[i],fw=r.fw[i],g=getGreen(c,h),sg=savedGreen(c,h),om=osmOf(c);
  GREEN=g?{lat:g.lat,lng:g.lng,poly:(!sg&&om&&om.holes[h+1]&&om.holes[h+1].gpoly)||null}:null;
  const all=[0,...r.others.map((_,k)=>k+1)],fl=opt('flight')&&r.others.length>0,hs=(S.shots||[]).filter(s=>s.r===r.id&&s.h===h);
  $.innerHTML=`<div class="sp"><button class="back" data-a="home">‹ Start</button><span class="mut">${roundTitle(r)}</span></div>
  <div id="auto"></div>${opt('wx')?'<div id="wx"></div>':''}
  <div class="chips">${ix.map((hh,k)=>`<button class="chip ${k===i?'on':arr[k]!=null?'done':''}" data-a="jump" data-v="${k}">${hh+1}</button>`).join('')}</div>
  ${fl?`<div class="seg" style="margin-bottom:10px">${all.map(k=>`<button data-a="pl" data-v="${k}" class="${k===p?'on':''}">${esc(plName(r,k))}</button>`).join('')}</div>`:''}
  <div class="hdr"><div class="hdr-top"><div><div class="hdr-s">${esc(plName(r,p))} · Loch</div><div class="hdr-h">${h+1}</div></div><div class="hdr-r">Par ${par}<small>${si?'Stroke Index '+si:''}${sk&&sk[i]?' · '+sk[i]+' Vorgabe'+(sk[i]>1?'schläge':'schlag'):''}</small></div></div>
  <div class="hdr-f"><div>Runde<b>${n?sgn(sum-pp):'–'}</b></div>${opt('sf')?`<div>Stableford ${sf.hasNet?'netto':'brutto'}<b>${sf.hasNet?sf.net:sf.gross} Pkt</b></div><div>Dieses Loch<b>${s==null?'–':(pts(s)+' Pkt')}</b></div>`:''}</div></div>
  ${g?`<div class="card"><div class="sp"><b>Entfernung zum Grün</b><span id="ga" class="mut"></span></div><div class="grid3"><div><div class="k">Vorne</div><div id="gf" class="v">–</div></div><div class="mid"><div class="k">Mitte</div><div id="gd" class="v" data-lat="${g.lat}" data-lng="${g.lng}">…</div></div><div><div class="k">Hinten</div><div id="gb" class="v">–</div></div></div><div id="gc"></div></div>`:''}
  <div class="card"><div class="step"><button class="sec" data-a="dec" aria-label="Weniger">−</button><div class="big ${s==null?'':s<par?'u':s>par+1?'o':''}">${s==null?'–':s}</div><button data-a="inc" aria-label="Mehr">+</button></div>
  <div class="mut" style="text-align:center;font-weight:700;min-height:24px">${s==null?'Tippe +/− oder unten eine Schnellwahl':scoreName(s,par)}</div>
  <div class="quickrow">${[['Birdie',-1],['Par',0],['Bogey',1],['Doppel',2]].map(([l,d])=>`<button class="quick ${s===par+d?'on':''}" data-a="q" data-v="${d}"><b>${Math.max(1,par+d)}</b><span>${l}</span></button>`).join('')}</div></div>
  ${p===0&&(opt('putts')||opt('pen'))?`<div class="card">${opt('putts')?`<div class="sp"><b>Putts</b><div class="row sm"><button class="sec" data-a="pdec">−</button><b style="min-width:34px;text-align:center;font-size:26px">${pt==null?'–':pt}</b><button class="sec" data-a="pinc">+</button></div></div>
  ${par>=4?`<div class="sp" style="margin-top:12px"><b>Fairway getroffen</b><div class="seg" style="min-width:160px"><button data-a="fw" data-v="1" class="${fw===true?'on':''}">Ja</button><button data-a="fw" data-v="0" class="${fw===false?'on':''}">Nein</button></div></div>`:''}`:''}${opt('pen')?`
  <div class="sp" style="margin-top:12px"><b>Strafschläge</b><div class="row sm"><button class="sec" data-a="xdec">−</button><b style="min-width:34px;text-align:center;font-size:26px">${r.pen[i]||0}</b><button class="sec" data-a="xinc">+</button></div></div>
  <div class="sp" style="margin-top:12px"><b>Im Bunker gewesen</b><div class="seg" style="min-width:160px"><button data-a="sand" data-v="1" class="${r.sand[i]===true?'on':''}">Ja</button><button data-a="sand" data-v="0" class="${r.sand[i]===false?'on':''}">Nein</button></div></div>`:''}</div>`:''}
  ${fl?flightHtml(r,ix,c,idx):''}
  ${p===0&&opt('track')?`<details class="card" ${(S.pend||V.trk)?'open':''}><summary>📍 Schläge tracken${hs.length?' · '+hs.length+' auf diesem Loch':''}</summary>
  <div class="pill">${CLUBS.map(k=>`<button class="${k===(S.lastClub||'Driver')?'on':''}" data-a="club" data-v="${k}">${k}</button>`).join('')}</div>
  <div class="mut" style="margin-bottom:10px">${S.pend?'Läuft: <b>'+esc(S.pend.club)+'</b> von Loch '+(S.pend.h+1)+'. Geh zum Ball und tippe unten.':'Stell dich an den Ball, wähle den Schläger und tippe „Schlag starten“.'}</div>
  ${S.pend?`<button class="full" data-a="shot" data-v="next">Nächster Schlag von hier (${esc(S.lastClub||'Driver')})</button><div class="row" style="margin-top:8px"><button class="sec" data-a="shot" data-v="end">Ball liegt hier: beenden</button><button class="del" style="flex:none;min-width:110px" data-a="shotCancel">Verwerfen</button></div>`:`<button class="full" data-a="shot" data-v="start">Schlag starten (${esc(S.lastClub||'Driver')})</button>`}
  ${hs.length?'<div class="mut" style="margin-top:10px">'+hs.map(s=>s.club+' '+s.m+' m').join(' · ')+'</div>':''}</details>`:''}
  <div class="row"><button class="sec" data-a="map">🛰 Karte</button><button class="sec" data-a="card" data-id="${r.id}">Scorekarte</button></div>
  <button class="full ghost" style="margin-top:6px;color:var(--red)" data-a="delRound" data-id="${r.id}">Runde abbrechen &amp; löschen</button>
  <div class="bar"><div class="row"><button class="sec" data-a="prev" ${i===0?'disabled':''}>‹ Zurück</button>${i<ix.length-1?'<button data-a="next">Weiter ›</button>':'<button data-a="finish">Runde beenden</button>'}</div></div>`;
  const dt=document.getElementById('club');
  wake();if(g||om){greenWatch();showGd();autoHole()}
  if(typeof wxUpdate==='function')wxUpdate();
}
function scoreName(s,p){if(s===1)return'Hole-in-one!';const d=s-p;return d<=-3?'Albatros':d===-2?'Eagle':d===-1?'Birdie':d===0?'Par':d===1?'Bogey':d===2?'Doppelbogey':'+'+d}

function card(){
  const r=S.rounds.find(x=>x.id===(V.id)),c=course(r.courseId),ix=idxs(r),st=stats(r),oth=opt('flight')?(r.others||[]):[],idx=calcAll().idx;
  const cls=(s,p)=>s===1||s-p<=-1?'e':s-p===1?'b':s-p>=2?'d':'';
  const all=[{n:'Ich',sc:r.scores},...oth.map(o=>({n:o.name,sc:o.scores}))];
  const rows=ix.map((h,i)=>`<tr><td>${h+1}</td><td>${c.pars[h]}</td>${all.map(a=>a.sc[i]==null?'<td></td>':`<td class="${cls(a.sc[i],c.pars[h])}">${a.sc[i]}</td>`).join('')}</tr>`).join('');
  const sums=all.map(a=>a.sc.reduce((x,y)=>x+(y||0),0));
  const sf=all.map((a,k)=>stableford(r,a.sc,k===0?idx:null));
  $.innerHTML=`<button class="back" data-a="${r.finished?'home':'resume'}" data-id="${r.id}">‹ Zurück</button><h1>${roundTitle(r)}</h1>
  <p class="mut">${fmtD(r.date)} · <span class="tag">${r.hcp?'handicap-relevant':'nicht handicap-relevant'}</span></p>
  <div class="card"><table><tr><th>Loch</th><th>Par</th>${all.map(a=>`<th>${esc(a.n)}</th>`).join('')}</tr>${rows}
  <tr><th>Σ</th><th>${st.par}</th>${sums.map(x=>`<th>${x}</th>`).join('')}</tr></table></div>
  ${oth.length?flightHtml(r,ix,c,idx):''}
  <div class="card"><div class="sp"><span>Ich: Abstand zu Par</span><b>${st.n?sgn(st.diff):'–'}</b></div>
  <div class="sp"><span>Stableford ${sf[0].hasNet?'netto':'brutto'}</span><b>${sf[0].hasNet?sf[0].net:sf[0].gross} Punkte</b></div>
  ${sf[0].hasNet?`<div class="sp"><span>Stableford brutto</span><b>${sf[0].gross} Punkte</b></div>`:''}
  ${oth.map((o,k)=>`<div class="sp"><span>${esc(o.name)}: Stableford brutto</span><b>${sf[k+1].gross} Punkte</b></div>`).join('')}
  ${idx==null?'<p class="mut">Netto-Stableford gibt es, sobald du einen Handicap-Index hast (aktueller Index, ohne Mitspieler).</p>':'<p class="mut">Netto mit deinem aktuellen Index '+idx.toFixed(1)+'.</p>'}</div>
  <button class="full sec" style="margin-bottom:8px" data-a="share" data-id="${r.id}">Runde teilen</button>
  ${r.finished?`<button class="full" data-a="reopen" data-id="${r.id}">Runde wieder öffnen</button>`:''}
  <button class="full del" style="margin-top:8px" data-a="delRound" data-id="${r.id}">Runde ${r.finished?'löschen':'abbrechen &amp; löschen'}</button>`;
}

function chart(hist){if(hist.length<2)return'';const W=320,H=110,v=hist.map(x=>x.idx),mn=Math.min(...v)-1,mx=Math.max(...v)+1;
  const pts=v.map((y,i)=>[10+i*(W-20)/(v.length-1),H-10-(y-mn)/(mx-mn)*(H-20)]);
  return`<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Verlauf des Handicap-Index"><polyline fill="none" stroke="#1f6b3a" stroke-width="2.5" points="${pts.map(p=>p.join(',')).join(' ')}"/>${pts.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="#1f6b3a"/>`).join('')}<text x="4" y="12" font-size="11" fill="#66756b">${mx.toFixed(1)}</text><text x="4" y="${H-2}" font-size="11" fill="#66756b">${mn.toFixed(1)}</text></svg>`}

function roundsChart(fin){const L0=fin.filter(r=>r.holes===18||r.holes===9).sort((a,b)=>a.date.localeCompare(b.date)).slice(-20);if(L0.length<2)return'';
  const v=L0.map(r=>{const s=stats(r);return s.diff*18/r.holes}),mx=Math.max(...v,1),mn=Math.min(...v,0),W=320,H=130,top=14,bot=H-14,y=x=>top+(mx-x)/(mx-mn||1)*(bot-top),bw=(W-20)/v.length;
  return`<h2>Rundenverlauf (± Par, auf 18 Loch)</h2><div class="card"><svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Verlauf der Runden"><line x1="6" x2="${W-6}" y1="${y(0)}" y2="${y(0)}" stroke="#9aa9a0" stroke-dasharray="3 4"/>${v.map((x,i)=>{const yy=y(x),y0=y(0);return`<rect x="${10+i*bw+2}" y="${Math.min(yy,y0)}" width="${Math.max(bw-4,3)}" height="${Math.max(Math.abs(yy-y0),2)}" rx="3" fill="${x<=0?'#16a34a':'#d97706'}"/>`}).join('')}</svg><div class="mut" style="text-align:center">Grün = Par oder besser · Orange = über Par · letzte ${v.length} Runden</div></div>`}
function holeTable(fin){const groups={};fin.forEach(r=>{const c=course(r.courseId);(groups[gk(c)]=groups[gk(c)]||{id:c.id,n:0,name:c.name.replace(/\s*\((Gelb|Rot|Weiß|Blau)[^)]*\)/,'')}).n++});
  const ids=Object.values(groups);if(!ids.length)return'';
  const cur=(V.sc&&ids.find(x=>gk(course(x.id))===gk(course(V.sc))))||ids.sort((a,b)=>b.n-a.n)[0],c0=course(cur.id),g=gk(c0);
  const rows=Array.from({length:18},()=>({n:0,sum:0,pd:0,pu:0,pn:0,fw:0,fn:0,gir:0,gn:0}));
  fin.filter(r=>gk(course(r.courseId))===g).forEach(r=>{const cc=course(r.courseId);idxs(r).forEach((hh,i)=>{const sc=r.scores[i];if(sc==null)return;const R=rows[hh],par=cc.pars[hh];R.n++;R.sum+=sc;R.pd+=sc-par;const q=r.putts&&r.putts[i];if(q!=null){R.pn++;R.pu+=q;R.gn++;if(sc-q<=par-2)R.gir++}if(r.fw&&r.fw[i]!=null&&par>=4){R.fn++;if(r.fw[i])R.fw++}})});
  const worst=Math.max(...rows.map(R=>R.n?R.pd/R.n:-9));
  return`<h2>Löcher im Vergleich</h2>${ids.length>1?`<div class="pill">${ids.map(x=>`<button class="${x===cur?'on':''}" data-a="scSel" data-id="${x.id}">${esc(x.name)}</button>`).join('')}</div>`:`<p class="mut" style="margin:0 4px 8px">${esc(cur.name)}</p>`}
  <div class="card"><table class="${opt('putts')?'':'nopx'}"><tr><th>Loch</th><th>Par</th><th>Ø</th><th>± Par</th><th>Putts</th><th>FW</th><th>GIR</th></tr>${rows.map((R,i)=>R.n?`<tr><td>${i+1}</td><td>${c0.pars[i]}</td><td>${(R.sum/R.n).toFixed(1)}</td><td class="${R.pd/R.n>=worst-.01&&worst>0.3?'d':R.pd/R.n<=0?'e':''}">${sgn(Math.round(R.pd/R.n*10)/10)}</td><td>${R.pn?(R.pu/R.pn).toFixed(1):'–'}</td><td>${R.fn?Math.round(100*R.fw/R.fn)+'%':'–'}</td><td>${R.gn?Math.round(100*R.gir/R.gn)+'%':'–'}</td></tr>`:`<tr><td>${i+1}</td><td>${c0.pars[i]}</td><td colspan="5" class="mut">–</td></tr>`).join('')}</table><p class="mut">Rot markiert dein schwierigstes Loch. Putts, FW und GIR erscheinen, sobald du sie eingetragen hast.</p></div>`}
function shotStats(){const sh=S.shots||[];if(!sh.length)return'';
  const rows=CLUBS.map(k=>{const a=sh.filter(s=>s.club===k).map(s=>s.m).sort((x,y)=>x-y);if(!a.length)return null;const n=a.length,avg=a.reduce((x,y)=>x+y,0)/n,med=n%2?a[(n-1)/2]:(a[n/2-1]+a[n/2])/2,sd=Math.sqrt(a.reduce((x,y)=>x+(y-avg)**2,0)/n);return{k,n,avg,med,mx:a[n-1],mn:a[0],sd}}).filter(Boolean);
  const top=Math.max(...rows.map(r=>r.mx));
  return`<h2>Schläger</h2><div class="card">${rows.map(r=>`<div style="margin-bottom:14px"><div class="sp"><b>${r.k}</b><span class="mut">${r.n} Schläge</span></div><div class="progress" style="margin:6px 0"><i style="width:${Math.round(100*r.avg/top)}%"></i></div><div class="mut">Ø <b>${Math.round(r.avg)} m</b> · Median ${Math.round(r.med)} · ${r.mn}–${r.mx} m${r.n>=3?' · Streuung ±'+Math.round(r.sd):''}</div></div>`).join('')}</div>
  <h2>Letzte Messungen</h2><div class="card">${sh.map((s,i)=>[s,i]).slice(-12).reverse().map(([s,i])=>`<div class="sp" style="padding:6px 0;border-bottom:1px solid var(--line)"><span>${s.club} · <b>${s.m} m</b> <span class="mut">${s.h!=null?'Loch '+(s.h+1)+' · ':''}${s.d||''}</span></span><button class="del" style="min-height:40px;padding:0 14px;flex:none" data-a="delShot" data-v="${i}" aria-label="Messung löschen">×</button></div>`).join('')}</div>`}
function statsView(){
  const A=calcAll(),fin=S.rounds.filter(r=>r.finished&&course(r.courseId));
  const last=A.diffs.slice(-20),t=tbl(last.length),usedIdx=new Set(last.map((x,i)=>[x.d,i]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).slice(0,t[0]).map(x=>x[1]));
  const cnt={e:0,b:0,p:0,bo:0,d:0};let n18=[],per={};
  fin.forEach(r=>{const c=course(r.courseId),ix=idxs(r),s=stats(r);
    ix.forEach((h,i)=>{const d=r.scores[i]-c.pars[h];if(d<=-2||r.scores[i]===1)cnt.e++;else if(d===-1)cnt.b++;else if(d===0)cnt.p++;else if(d===1)cnt.bo++;else cnt.d++});
    if(r.holes===18)n18.push(s.sum);(per[c.id]=per[c.id]||{n:0,tot:0,m:0,best:null}).n++;
    if(r.holes===18){per[c.id].m++;per[c.id].tot+=s.sum;per[c.id].best=per[c.id].best==null?s.sum:Math.min(per[c.id].best,s.sum)}});
  let pu=[],gi=0,gn=0,fh=0,fn=0;
  fin.forEach(r=>{const c=course(r.courseId),ix=idxs(r);if(!r.putts)return;let rp=0,k=0;
    ix.forEach((hh,i)=>{const q=r.putts[i];if(q!=null){rp+=q;k++;gn++;if(r.scores[i]-q<=c.pars[hh]-2)gi++}
      if(r.fw&&r.fw[i]!=null&&c.pars[hh]>=4){fn++;if(r.fw[i])fh++}});
    if(k===ix.length)pu.push(rp*(18/ix.length))});
  let pnT=0,pnR=0,sn=0,sy=0,sv=0,sg=0,su=0;
  fin.forEach(r=>{const c=course(r.courseId),ix=idxs(r);if(r.pen){pnR++;pnT+=r.pen.reduce((a,b)=>a+(b||0),0)*18/ix.length}
    ix.forEach((hh,i)=>{const sc=r.scores[i],par=c.pars[hh];if(r.sand&&r.sand[i]!=null){sn++;if(r.sand[i]){sy++;if(sc<=par)sv++}}
      const q=r.putts&&r.putts[i];if(q!=null&&sc-q>par-2){sg++;if(sc<=par)su++}})});
  const tot=cnt.e+cnt.b+cnt.p+cnt.bo+cnt.d,pc=x=>tot?Math.round(100*x/tot)+' %':'–';
  $.innerHTML=`<button class="back" data-a="home">‹ Zurück</button><h1>Handicap &amp; Statistik</h1>
  <button class="full sec" style="margin-bottom:12px" data-a="hcp">🧮 Handicap-Rechner &amp; Spielvorgabe</button>
  <div class="card"><div class="mut" style="text-align:center">Handicap-Index</div>
  ${A.idx==null?`<div class="idx">–</div><p class="mut" style="text-align:center">Noch kein Index: Es braucht mindestens 3 beendete, handicap-relevante Runden (54 Löcher). Bisher gezählt: ${A.diffs.length} von 3${A.pend?' · eine einzelne 9-Loch-Runde wartet auf ihre Partnerrunde':''}.</p>`:`<div class="idx">${A.idx.toFixed(1)}</div><div class="mut" style="text-align:center">aus ${last.length} Score Differentials · ${A.rounds} Runden gewertet</div>${chart(A.hist)}`}</div>
  ${last.length?`<h2>Score Differentials (letzte ${last.length})</h2><div class="card"><div style="display:flex;flex-wrap:wrap;gap:8px">${last.map((x,i)=>`<span class="tag ${usedIdx.has(i)&&A.idx!=null?'used':''}" title="${fmtD(x.date)}">${usedIdx.has(i)&&A.idx!=null?'✓ ':''}${x.d.toFixed(1)}</span>`).join('')}</div><p class="mut">✓ = fließt in den Index ein (die besten ${t[0]}).</p></div>`:''}
  <h2>Alle Runden</h2><div class="card">
  ${fin.length?`<div class="sp"><span>Beendete Runden</span><b>${fin.length}</b></div>
  <div class="sp"><span>Ø Schläge (18 Loch)</span><b>${n18.length?(n18.reduce((a,b)=>a+b,0)/n18.length).toFixed(1):'–'}</b></div>
  <div class="sp"><span>Bester Score (18 Loch)</span><b>${n18.length?Math.min(...n18):'–'}</b></div>
  <div class="sp"><span>Eagle oder besser / Birdie</span><b>${pc(cnt.e)} / ${pc(cnt.b)}</b></div>
  <div class="sp"><span>Par</span><b>${pc(cnt.p)}</b></div>
  <div class="sp"><span>Bogey / Doppelbogey+</span><b>${pc(cnt.bo)} / ${pc(cnt.d)}</b></div>
  ${opt('putts')?`<div class="sp"><span>Ø Putts pro 18 Loch</span><b>${pu.length?(pu.reduce((a,b)=>a+b,0)/pu.length).toFixed(1):'–'}</b></div>`:''}
  ${opt('putts')?`<div class="sp"><span>Grün in Regulation</span><b>${gn?Math.round(100*gi/gn)+' %':'–'}</b></div>`:''}
  ${opt('putts')?`<div class="sp"><span>Fairways getroffen</span><b>${fn?Math.round(100*fh/fn)+' %':'–'}</b></div>`:''}
  ${opt('pen')?`<div class="sp"><span>Strafschläge pro 18 Loch</span><b>${pnR?(pnT/pnR).toFixed(1):'–'}</b></div>`:''}
  ${opt('putts')?`<div class="sp"><span>Up-and-down (Scrambling)</span><b>${sg?Math.round(100*su/sg)+' %':'–'}</b></div>`:''}
  ${opt('pen')?`<div class="sp"><span>Bunker getroffen / Sand-Saves</span><b>${sn?Math.round(100*sy/sn)+' %':'–'} / ${sy?Math.round(100*sv/sy)+' %':'–'}</b></div>`:''}`:'<p class="mut">Noch keine beendete Runde.</p>'}</div>
  ${Object.keys(per).length?`<h2>Pro Platz</h2><div class="card"><table><tr><th style="text-align:left">Platz</th><th>Runden</th><th>Ø (18)</th><th>Best</th></tr>${Object.entries(per).map(([id,p])=>`<tr><td style="text-align:left">${esc(course(id).name)}</td><td>${p.n}</td><td>${p.m?(p.tot/p.m).toFixed(1):'–'}</td><td>${p.best??'–'}</td></tr>`).join('')}</table></div>`:''}
  ${roundsChart(fin)}
  ${holeTable(fin)}
  ${opt('track')?shotStats():''}
  <p class="mut">Berechnung nach WHS, vereinfacht: Course Handicap mit Index und Slope, Netto-Doppelbogey je Loch (ohne Index: Par + 5), Differential = 113/Slope × (AGS − Course Rating). Ohne Playing Conditions Calculation, ohne Soft- und Hard-Cap. 9-Loch-Runden: Rating halbiert; zwei 9-Loch-Runden ergeben zusammen ein 18-Loch-Differential, mit vorhandenem Index wird der Erwartungswert (0,52 × Index + 1,2) addiert. Das ist keine offizielle Handicap-Führung.</p>`;
}

function dataView(){
  const allOn=OPTS.every(([k])=>opt(k)),allOff=OPTS.every(([k])=>!opt(k));
  $.innerHTML=`<h1>Mehr</h1>
  <h2>Funktionen</h2><div class="card"><div class="seg"><button data-a="preset" data-v="simple" class="${allOff?'on':''}">Einfach</button><button data-a="preset" data-v="all" class="${allOn?'on':''}">Alles</button></div>
  ${OPTS.map(([k,l,d])=>`<div class="opt"><div><b>${l}</b><div class="mut" style="font-size:14px">${d}</div></div><button class="sw ${opt(k)?'on':''}" data-a="opt" data-v="${k}" aria-pressed="${opt(k)}" aria-label="${l}"></button></div>`).join('')}
  <p class="mut">„Einfach“ zeigt nur Scorekarte, Handicap, Statistik und Karte. Ausgeblendetes bleibt in deinen Daten erhalten und erscheint wieder, sobald du es einschaltest.</p></div>
  <h2>Daten sichern</h2><p class="mut">Alle Plätze, Grüns, Lochdaten und Runden liegen nur in diesem Browser. Lochdaten © OpenStreetMap-Mitwirkende (ODbL). Sichere sie ab und zu: Kopiere den Text und speichere ihn in Notizen.</p>
  <label>Sicherung (Export)</label><textarea id="exp" readonly>${esc(JSON.stringify(S))}</textarea>
  <button class="full" style="margin-top:10px" data-a="copyData">Text kopieren</button>
  <h2>Wiederherstellen</h2><textarea id="imp" placeholder="Gesicherten Text hier einfügen"></textarea>
  <button class="full del" style="margin-top:10px" data-a="importData">Importieren (ersetzt alles)</button>`;
}
