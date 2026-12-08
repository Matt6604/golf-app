// ---------- GPS & Satellitenkarte ----------
let MAP=null,WID=null,MT=null,POS=null,GREEN=null;
function getFix(done,prog){
  if(!navigator.geolocation){done(null,'Dieser Browser bietet keine Standortabfrage.');return}
  const fx=[];let fin=false,id,to;
  const finish=()=>{if(fin)return;fin=true;navigator.geolocation.clearWatch(id);clearTimeout(to);
    if(!fx.length){done(null,'Kein Standortsignal.');return}
    const best=Math.min(...fx.map(f=>f.a)),use=fx.filter(f=>f.a<=best*1.5+2);let w=0,la=0,ln=0;
    use.forEach(f=>{const k=1/(f.a*f.a);w+=k;la+=f.la*k;ln+=f.ln*k});done({lat:la/w,lng:ln/w,acc:best,n:use.length})};
  id=navigator.geolocation.watchPosition(p=>{fx.push({la:p.coords.latitude,ln:p.coords.longitude,a:Math.max(p.coords.accuracy,1)});
    const best=Math.min(...fx.map(f=>f.a));if(prog)prog(best);if(best<=8&&fx.length>=3)finish()},
    err=>{if(!fx.length){fin=true;clearTimeout(to);navigator.geolocation.clearWatch(id);done(null,err.message)}},
    {enableHighAccuracy:true,maximumAge:0,timeout:20000});
  to=setTimeout(finish,15000)}
function showGd(){const e=document.getElementById('gd');if(!e||!GREEN)return;const a=document.getElementById('ga');
  if(!POS){if(a)a.textContent='Suche Standort …';return}
  const d=(la,ln)=>Math.round(hav(POS.latitude,POS.longitude,la,ln)),mid=d(GREEN.lat,GREEN.lng),set=(id,v)=>{const x=document.getElementById(id);if(x)x.textContent=v};
  e.textContent=mid+' m';
  if(GREEN.poly&&GREEN.poly.length){const ds=GREEN.poly.map(q=>d(q[0],q[1]));set('gf',Math.min(...ds)+' m');set('gb',Math.max(...ds)+' m')}else{set('gf','–');set('gb','–')}
  if(a)a.textContent='GPS ±'+Math.round(POS.accuracy)+' m'+(POS.accuracy>25?' · ungenau':'');
  const gc=document.getElementById('gc');
  if(gc&&!opt('rec'))gc.innerHTML='';else if(gc){const eff=typeof wxAdj==='function'?wxAdj(mid):mid,rc=clubFor(eff);gc.innerHTML=rc?`<div class="rec">${eff!==mid?'Gefühlt '+eff+' m (Wind) · ':''}Empfehlung: ${rc.k} (typisch ${rc.avg} m)${rc.short?' – reicht nicht ganz':''}</div>`:'<div class="mut" style="margin-top:8px">Miss Schlagweiten („Schlagweite messen“), dann bekommst du hier eine Schlägerempfehlung.</div>'}}
function autoHole(){if(V.name!=='play'||!POS||!opt('osm'))return;const el=document.getElementById('auto');if(!el)return;const r=S.rounds.find(x=>x.id===V.id);if(!r)return;
  const c=course(r.courseId),om=osmOf(c);if(!om){el.innerHTML='';return}
  const ix=idxs(r);let best=null,bd=40;
  ix.forEach((hh,k)=>{const o=om.holes[hh+1];if(!o||!o.line.length||k===r.cur)return;const d=hav(POS.latitude,POS.longitude,o.line[0][0],o.line[0][1]);if(d<bd){bd=d;best=k}});
  el.innerHTML=best==null?'':`<div class="card sp" style="background:#fff7dd;color:#6b5200"><b>Du stehst am Abschlag von Loch ${ix[best]+1}</b><button style="min-height:44px;flex:none" data-a="jump" data-v="${best}">Wechseln</button></div>`}
function greenWatch(){if(WID!=null||!navigator.geolocation)return;
  try{WID=navigator.geolocation.watchPosition(p=>{const c=p.coords;if(c.accuracy>80&&POS)return;
      if(POS&&c.accuracy<=POS.accuracy*2+10){const k=Math.min(.7,Math.max(.25,POS.accuracy/(POS.accuracy+c.accuracy)));POS={latitude:POS.latitude+(c.latitude-POS.latitude)*k,longitude:POS.longitude+(c.longitude-POS.longitude)*k,accuracy:Math.min(c.accuracy,POS.accuracy*.9+c.accuracy*.1)}}
      else POS={latitude:c.latitude,longitude:c.longitude,accuracy:c.accuracy};showGd();autoHole()},
    err=>{const e=document.getElementById('gd');if(e)e.textContent='Standort nicht verfügbar'},{enableHighAccuracy:true,maximumAge:0,timeout:20000})}catch(e){}}
function stopMap(){try{if(WID!=null&&navigator.geolocation)navigator.geolocation.clearWatch(WID)}catch(e){}WID=null;if(MAP){MAP.remove();MAP=null}MT=null}
const osmName=c=>(c.osmName||c.name.split(/[,(]/)[0]).replace(/golf(park|club|platz|anlage)?/ig,'').trim();
const OVP=['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://overpass.private.coffee/api/interpreter'];
async function runQ(q,errs){
  for(const u of OVP){const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),35000);
    try{const r=await fetch(u,{method:'POST',signal:ctl.signal,headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'data='+encodeURIComponent(q)});
      if(!r.ok){errs.push(new URL(u).host+': HTTP '+r.status);continue}
      const j=await r.json();if(j.remark&&!(j.elements||[]).length){errs.push(new URL(u).host+': '+j.remark);continue}
      return j.elements||[]}
    catch(e){errs.push(new URL(u).host+': '+(e.name==='AbortError'?'Zeitüberschreitung':(e.message==='Failed to fetch'||e.message==='Load failed'?'keine Verbindung / blockiert':e.message)))}
    finally{clearTimeout(to)}}
  return null}
async function loadOsm(c,ctr){
  const n=osmName(c).replace(/["\\]/g,''),errs=[];
  let els=await runQ('[out:json][timeout:30];(way["leisure"="golf_course"]["name"~"'+n+'",i];relation["leisure"="golf_course"]["name"~"'+n+'",i];)->.c;.c map_to_area->.a;(way(area.a)["golf"];node(area.a)["golf"];);out geom tags;',errs);
  if((!els||!els.some(e=>e.tags&&e.tags.golf==='hole'))&&ctr){
    const e2=await runQ('[out:json][timeout:30];(way(around:1200,'+ctr.lat.toFixed(5)+','+ctr.lng.toFixed(5)+')["golf"];node(around:1200,'+ctr.lat.toFixed(5)+','+ctr.lng.toFixed(5)+')["golf"];);out geom tags;',errs);
    if(e2)els=e2}
  if(!els)throw new Error(errs.join(' | ')||'unbekannt');
  const res=parseOsm(els);S.osm=S.osm||{};S.osm[gk(c)]={at:today(),holes:res.holes,polys:res.polys};save();return Object.keys(res.holes).length}
function parseOsm(els){
  const pts=e=>(e.geometry||[]).map(g=>[+g.lat.toFixed(6),+g.lon.toFixed(6)]);
  const cen=a=>[a.reduce((s,x)=>s+x[0],0)/a.length,a.reduce((s,x)=>s+x[1],0)/a.length];
  const lines={},polys=[],greens=[],pins={};
  els.forEach(e=>{const t=e.tags||{},k=t.golf;
    if(e.type==='node'&&k==='pin'&&t.ref)pins[t.ref]=[e.lat,e.lon];
    else if(e.type==='way'&&k==='hole'&&t.ref&&!lines[t.ref])lines[t.ref]={line:pts(e),par:+t.par||null,hcp:+t.handicap||null};
    else if(e.type==='way'&&['green','tee','fairway','bunker','water_hazard','lateral_water_hazard'].includes(k)&&e.geometry&&e.geometry.length>2){const a=pts(e);polys.push({k:k.replace('lateral_',''),pts:a});if(k==='green')greens.push({c:cen(a),pts:a})}});
  const hv=(a,b)=>hav(a[0],a[1],b[0],b[1]),holes={};
  Object.keys(lines).forEach(ref=>{const L0=lines[ref],end=L0.line[L0.line.length-1];if(!end)return;let g,src,gp=null;
    if(pins[ref]){g=pins[ref];src='pin'}else{let b=null,bd=80;greens.forEach(x=>{const d=hv(x.c,end);if(d<bd){bd=d;b=x}});if(b){g=b.c;src='poly';gp=b.pts}else{g=end;src='line'}}
    holes[ref]={line:L0.line,par:L0.par,hcp:L0.hcp,gpoly:gp,green:{lat:g[0],lng:g[1],src}}});
  if(!Object.keys(holes).length)throw new Error(els.length?'Der Platz ist in OpenStreetMap ohne Lochlinien erfasst.':'Platz nicht in OpenStreetMap gefunden.');
  return{holes,polys}}
async function osmSearch(name){const errs=[],n=name.replace(/["\\]/g,'');
  const els=await runQ('[out:json][timeout:30];(way["leisure"="golf_course"]["name"~"'+n+'",i];relation["leisure"="golf_course"]["name"~"'+n+'",i];);out tags center;',errs);
  if(!els)throw new Error(errs.join(' | ')||'unbekannt');
  return els.map(e=>({type:e.type,id:e.id,name:(e.tags&&e.tags.name)||'(ohne Namen)'}))}
async function osmImport(sel){const errs=[],aid=(sel.type==='relation'?3600000000:2400000000)+sel.id;
  const els=await runQ('[out:json][timeout:40];(way(area:'+aid+')["golf"];node(area:'+aid+')["golf"];);out geom tags;',errs);
  if(!els)throw new Error(errs.join(' | ')||'unbekannt');
  const res=parseOsm(els),pars=[],si=[];
  for(let k=1;k<=18;k++){const o=res.holes[k];pars.push(o&&o.par>=3&&o.par<=6?o.par:4);si.push(o&&o.hcp>=1&&o.hcp<=18?o.hcp:null)}
  const okSi=si.every(Boolean)&&new Set(si).size===18;
  const c={id:uid(),name:sel.name,cr:72,slope:113,pars,si:okSi?si:pars.map((_,i)=>i+1),osmName:sel.name};
  S.courses.push(c);S.osm=S.osm||{};S.osm[gk(c)]={at:today(),holes:res.holes,polys:res.polys};save();return{c,n:Object.keys(res.holes).length}}
const tx=(lon,z)=>Math.floor((lon+180)/360*2**z),ty=(lat,z)=>{const r=lat*Math.PI/180;return Math.floor((1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*2**z)};
async function cacheTiles(b,onp){const urls=[];
  for(let z=15;z<=18;z++)for(let x=tx(b.w,z);x<=tx(b.e,z);x++)for(let y=ty(b.n,z);y<=ty(b.s,z);y++)urls.push('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/'+z+'/'+y+'/'+x);
  if(urls.length>900)throw new Error('Zu viele Kacheln ('+urls.length+'). Zoome näher an den Platz heran.');
  let done=0;const q=urls.slice();
  await Promise.all(Array.from({length:6},async()=>{while(q.length){const u=q.pop();try{await fetch(u,{mode:'cors'})}catch(e){try{await fetch(u,{mode:'no-cors'})}catch(e2){}}done++;onp(done,urls.length)}}));
  return urls.length}

function mapView(){
  const r=S.rounds.find(x=>x.id===V.id),c=course(r.courseId),h=idxs(r)[r.cur],g=getGreen(c,h),sg=savedGreen(c,h),om=opt('osm')?osmOf(c):null;
  $.innerHTML=`<div class="sp"><button class="back" data-a="resume" data-id="${r.id}">‹ Zurück zum Loch</button><b>Loch ${h+1} · Par ${c.pars[h]}</b></div>
  <div id="map"></div><div class="card"><div id="md"></div><div id="mi" class="mut">Standort wird gesucht …</div></div>
  <div class="row"><button data-a="saveGreen">Punkt als Grün speichern</button><button class="sec" data-a="clearPt">Punkt entfernen</button></div>
  ${sg?'<button class="full del" style="margin-top:8px" data-a="delGreen">Gespeichertes Grün löschen</button>':''}
  <button class="full sec" style="margin-top:8px" data-a="offlineMap">Karte offline speichern</button>
  ${opt('osm')?`<button class="full sec" style="margin-top:8px" data-a="loadOsm">${om?'Lochdaten aus OpenStreetMap aktualisieren':'Lochdaten aus OpenStreetMap laden'}</button>`:''}
  ${om&&om.holes[h+1]&&!sg?'<p class="mut">Das Grün stammt aus OpenStreetMap'+({pin:' (Fahnenposition)',poly:' (Mitte der Grünfläche)',line:' (Endpunkt der Lochlinie, grob)'}[om.holes[h+1].green.src]||'')+'. Du kannst es mit „Punkt als Grün speichern“ überschreiben.</p>':''}
  <p class="mut" id="mm">${g?'Tippe auf die Karte, um einen Zwischenpunkt zu setzen. Du siehst dann die Entfernung bis dorthin und von dort zum Grün.':'Für dieses Loch ist noch kein Grün gespeichert: Tippe auf das Grün und wähle „Punkt als Grün speichern". Es bleibt für diesen Platz bei allen Runden erhalten.'}</p>`;
  const mm=document.getElementById('mm');
  if(typeof L==='undefined'){mm.textContent='Die Karte konnte nicht geladen werden (offline oder blockiert).';return}
  const G=g?L.latLng(g.lat,g.lng):null;
  MAP=L.map('map',{maxZoom:19}).setView(G||[51.16,10.45],G?17:6);
  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'Tiles © Esri'+(om?' · Platzdaten © OpenStreetMap-Mitwirkende (ODbL)':'')}).addTo(MAP);
  if(om){const col={green:'#ffffff',tee:'#cbd5e1',fairway:'#86efac',bunker:'#fde68a',water_hazard:'#60a5fa'};
    om.polys.forEach(q=>L.polygon(q.pts,{color:col[q.k]||'#fff',weight:q.k==='green'?3:1.5,fillOpacity:q.k==='green'?.12:0,interactive:false}).addTo(MAP));
    const hl=om.holes[h+1];if(hl){L.polyline(hl.line,{color:'#22d3ee',weight:3,dashArray:'2 8',interactive:false}).addTo(MAP);if(!G)MAP.fitBounds(hl.line,{padding:[30,30]})}}
  (S.shots||[]).filter(s=>s.r===r.id&&s.h===h&&s.a&&s.b).forEach(s=>{L.polyline([s.a,s.b],{color:'#f472b6',weight:4,interactive:false}).addTo(MAP).bindTooltip(s.club+' '+s.m+' m',{permanent:true,direction:'center',className:'lt'})});
  if(S.pend&&S.pend.r===r.id&&S.pend.h===h)L.circleMarker([S.pend.lat,S.pend.lng],{radius:8,color:'#fff',weight:2,fillColor:'#f472b6',fillOpacity:1}).addTo(MAP);
  let me=null,meM=null,tM=null,first=true,lines=[];
  if(G)L.circleMarker(G,{radius:11,color:'#fff',weight:3,fillColor:'#16a34a',fillOpacity:1}).addTo(MAP);
  const line=(a,b,col,dash,m)=>{const l=L.polyline([a,b],{color:col,weight:4,dashArray:dash}).addTo(MAP);
    if(m!=null)l.bindTooltip(m+' m',{permanent:true,direction:'center',className:'lt'});lines.push(l)};
  const d=(a,b)=>Math.round(MAP.distance(a,b));
  const draw=()=>{lines.forEach(l=>MAP.removeLayer(l));lines=[];const md=document.getElementById('md');if(!md)return;
    const W=MT?L.latLng(MT.lat,MT.lng):null;let html;
    if(W&&me&&G){line(me,W,'#fbbf24',null,d(me,W));line(W,G,'#ffffff',null,d(W,G));line(me,G,'#ffffff','6 8');
      html=`<div class="dist">${d(me,W)} m <span class="mut" style="font-size:16px">bis Punkt</span></div><div class="dist" style="font-size:32px">${d(W,G)} m <span class="mut" style="font-size:16px">Punkt → Grün</span></div><div class="mut">direkt zum Grün: ${d(me,G)} m</div>`}
    else if(me&&G){line(me,G,'#ffffff',null,d(me,G));html=`<div class="dist">${d(me,G)} m</div><div class="mut">bis zum Grün</div>`}
    else if(W&&me){line(me,W,'#fbbf24',null,d(me,W));html=`<div class="dist">${d(me,W)} m</div><div class="mut">bis zum Punkt</div>`}
    else if(W&&G){line(W,G,'#ffffff',null,d(W,G));html=`<div class="dist">${d(W,G)} m</div><div class="mut">Punkt → Grün (Standort fehlt noch)</div>`}
    else html=`<div class="dist">–</div><div class="mut">${G?'Warte auf Standort …':'Punkt auf der Karte antippen'}</div>`;
    md.innerHTML=html};
  const setT=ll=>{MT={lat:ll.lat,lng:ll.lng};if(tM)tM.setLatLng(ll);else tM=L.circleMarker(ll,{radius:9,color:'#fff',weight:3,fillColor:'#f59e0b',fillOpacity:1}).addTo(MAP);draw()};
  MAP.on('click',e=>setT(e.latlng));draw();
  const mi=document.getElementById('mi');
  if(!navigator.geolocation){mi.textContent='Dieser Browser bietet keine Standortabfrage.';return}
  WID=navigator.geolocation.watchPosition(p=>{me=L.latLng(p.coords.latitude,p.coords.longitude);
    if(meM)meM.setLatLng(me);else meM=L.circleMarker(me,{radius:9,color:'#fff',weight:3,fillColor:'#1a73e8',fillOpacity:1}).addTo(MAP);
    if(first&&!G){MAP.setView(me,18)}first=false;
    const el=document.getElementById('mi');if(el)el.textContent='Standort aktiv · Genauigkeit ±'+Math.round(p.coords.accuracy)+' m'+(p.coords.accuracy>25?' (ungenau: draußen mit freier Sicht besser)':'');draw()},
    err=>{const el=document.getElementById('mi');if(el)el.textContent='Standort nicht verfügbar ('+err.message+'). Erlaube in Safari den Standortzugriff für diese Seite.'},
    {enableHighAccuracy:true,maximumAge:0,timeout:20000});
}
