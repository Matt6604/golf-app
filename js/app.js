document.addEventListener('click',e=>{
  const t=e.target.closest('[data-a]');if(!t)return;const a=t.dataset.a,id=t.dataset.id;
  const r=()=>S.rounds.find(x=>x.id===(V.id));
  switch(a){
    case'home':go('home');break;
    case'courses':go('courses');break;
    case'editCourse':go('courseEdit',{id});break;
    case'saveCourse':{const name=document.getElementById('cn').value.trim(),cr=parseFloat(document.getElementById('cr').value),slope=parseInt(document.getElementById('sl').value),
      pars=[...document.querySelectorAll('.par')].map(i=>parseInt(i.value)),si=[...document.querySelectorAll('.si')].map(i=>parseInt(i.value));
      if(!name||!(cr>0)||!(slope>=55&&slope<=155)||pars.some(p=>!(p>=3&&p<=6))||new Set(si).size!==18||si.some(p=>!(p>=1&&p<=18))){alert_('Bitte Name, Rating (>0), Slope (55–155), Par 3–6 und Stroke Index (1–18, jeweils einmal) prüfen.');break}
      if(V.id){Object.assign(course(V.id),{name,cr,slope,pars,si})}else S.courses.push({id:uid(),name,cr,slope,pars,si});
      save();go('courses');break}
    case'delCourse':if(S.rounds.some(x=>x.courseId===V.id)){alert_('Der Platz wird noch von Runden verwendet und kann nicht gelöscht werden.');break}
      S.courses=S.courses.filter(c=>c.id!==V.id);save();go('courses');break;
    case'newRound':go('newRound');break;
    case'holes':syncNew();V.o.holes=+t.dataset.v;render();break;
    case'nine':syncNew();V.o.nine=t.dataset.v;render();break;
    case'startRound':{syncNew();const o=V.o,n=o.holes;const nr={id:uid(),courseId:o.courseId,date:o.date||today(),holes:n,nine:n===9?o.nine:null,hcp:o.hcp,scores:Array(n).fill(null),cur:0,finished:false,others:(o.pl||'').split(',').map(x=>x.trim()).filter(Boolean).slice(0,3).map(name=>({name,scores:Array(n).fill(null)})),putts:Array(n).fill(null),fw:Array(n).fill(null),pen:Array(n).fill(0),sand:Array(n).fill(null),mode:o.mode||'stroke'};
      S.rounds.push(nr);save();go('play',{id:nr.id});break}
    case'resume':go('play',{id});break;
    case'inc':case'dec':{const x=r(),c=course(x.courseId),par=c.pars[idxs(x)[x.cur]];const arr=plScores(x,V.p||0);let s=arr[x.cur];
      if(a==='inc')s=s==null?par:Math.min(s+1,20);else s=s==null?par:Math.max(s-1,1);arr[x.cur]=s;save();render();break}
    case'club':S.lastClub=t.dataset.v;V.trk=1;save();render();break;
    case'delShot':(S.shots||[]).splice(+t.dataset.v,1);save();render();break;
    case'shot':{if(t.dataset.busy)break;t.dataset.busy=1;const mode=t.dataset.v,x=r(),hi=idxs(x)[x.cur];V.trk=1;
      getFix((f,err)=>{delete t.dataset.busy;
        if(!f){alert_('Standort nicht verfügbar ('+err+').',6000);render();return}
        if(f.acc>25){alert_('GPS zu ungenau (±'+Math.round(f.acc)+' m), nichts gespeichert. Draußen mit freier Sicht nochmal versuchen.',6000);render();return}
        let msg='';
        if(S.pend&&mode!=='start'){const pe=S.pend,m=Math.round(hav(pe.lat,pe.lng,f.lat,f.lng));
          if(pe.r!==x.id||pe.h!==hi)msg='Der gemerkte Schlag gehörte zu einem anderen Loch und wurde verworfen. ';
          else if(m>420)msg='Unplausible Weite ('+m+' m), Schlag verworfen. ';
          else{S.shots=S.shots||[];S.shots.push({club:pe.club,m,d:today(),r:x.id,h:hi,a:[pe.lat,pe.lng],b:[f.lat,f.lng],acc:Math.round(pe.acc+f.acc)});msg=pe.club+': '+m+' m (±'+Math.round(pe.acc+f.acc)+' m). '}
          S.pend=null}
        if(mode==='start'||mode==='next'){S.pend={lat:f.lat,lng:f.lng,acc:f.acc,club:S.lastClub||'Driver',r:x.id,h:hi};msg+='Schlag mit '+S.pend.club+' gestartet.'}
        save();alert_(msg.trim()||'Gespeichert.',5000);if(V.name==='play')render()},
        b=>{t.textContent='Messe … ±'+Math.round(b)+' m'});
      t.textContent='Messe … (kurz stillhalten)';break}
    case'shotCancel':S.pend=null;save();render();break;
    case'undoShot':(S.shots||[]).pop();save();render();break;
    case'xinc':case'xdec':{const x=r();x.pen=x.pen||[];x.pen[x.cur]=Math.max(0,(x.pen[x.cur]||0)+(a==='xinc'?1:-1));save();render();break}
    case'sand':{const x=r(),v=t.dataset.v==='1';x.sand=x.sand||[];x.sand[x.cur]=x.sand[x.cur]===v?null:v;save();render();break}
    case'mode':syncNew();V.o.mode=t.dataset.v;render();break;
    case'share':{const x=S.rounds.find(q=>q.id===id),txt=shareText(x);
      try{if(navigator.share){navigator.share({title:'Golfrunde',text:txt}).catch(()=>{});break}}catch(e){}
      try{navigator.clipboard.writeText(txt).then(()=>alert_('Text kopiert.'),()=>alert_('Kopieren nicht erlaubt.'))}catch(e){alert_('Teilen nicht möglich.')}break}
    case'jump':r().cur=+t.dataset.v;save();render();scrollTo(0,0);break;
    case'q':{const x=r(),c=course(x.courseId),par=c.pars[idxs(x)[x.cur]];plScores(x,V.p||0)[x.cur]=Math.max(1,par+(+t.dataset.v));save();render();break}
    case'scSel':V.sc=id;render();break;
    case'pl':V.p=+t.dataset.v;render();break;
    case'pinc':case'pdec':{const x=r();let q=x.putts[x.cur];q=a==='pinc'?(q==null?2:Math.min(q+1,9)):(q==null?2:Math.max(q-1,0));x.putts[x.cur]=q;save();render();break}
    case'fw':{const x=r(),v=t.dataset.v==='1';x.fw[x.cur]=x.fw[x.cur]===v?null:v;save();render();break}
    case'next':r().cur++;save();render();break;
    case'prev':r().cur--;save();render();break;
    case'finish':{const x=r();if([x.scores,...(x.others||[]).map(o=>o.scores)].some(a=>a.some(s=>s==null))){alert_('Es fehlen noch Schläge bei einigen Löchern.');break}x.finished=true;save();go('card',{id:x.id});break}
    case'card':go('card',{id});break;
    case'stats':go('stats');break;
    case'data':go('data');break;
    case'copyData':{const ta=document.getElementById('exp');ta.select();let ok=false;try{navigator.clipboard.writeText(ta.value).then(()=>alert_('Kopiert. Füge den Text in Notizen oder eine Nachricht an dich selbst ein.'),()=>alert_('Kopieren nicht erlaubt: Text markieren und manuell kopieren.'));ok=true}catch(e){}if(!ok)alert_('Kopieren nicht erlaubt: Text markieren und manuell kopieren.');break}
    case'importData':{const txt=document.getElementById('imp').value.trim();let d;try{d=JSON.parse(txt)}catch(e){}
      if(!d||!Array.isArray(d.courses)||!Array.isArray(d.rounds)){alert_('Das sieht nicht nach einer gültigen Sicherung aus.');break}
      if(!t.dataset.sure){t.dataset.sure=1;t.textContent='Alle aktuellen Daten ersetzen? Nochmal tippen';break}
      S=normalize(d);migrate();save();alert_('Daten wiederhergestellt.');go('home');break}
    case'map':go('map',{id:V.id});break;
    case'saveGreen':{const x=r(),c=course(x.courseId),h=idxs(x)[x.cur];if(!MT){alert_('Tippe zuerst auf die Karte, um das Grün zu markieren.');break}setGreen(c,h,{lat:MT.lat,lng:MT.lng});save();alert_('Grün für Loch '+(h+1)+' gespeichert (für alle Runden auf diesem Platz).');go('map',{id:V.id});break}
    case'loadOsm':{const x=r(),c=course(x.courseId);if(t.dataset.busy)break;t.dataset.busy=1;t.textContent='Lade Lochdaten … (bis zu 30 s)';
      const ctr=(MAP&&MAP.getZoom()>=14)?MAP.getCenter():(POS?{lat:POS.latitude,lng:POS.longitude}:null);
      loadOsm(c,ctr).then(n=>{alert_(n+' Löcher aus OpenStreetMap geladen.');if(V.name==='map')go('map',{id:V.id})}).catch(e=>{delete t.dataset.busy;t.textContent='Lochdaten aus OpenStreetMap laden';alert_('Laden fehlgeschlagen: '+e.message+(navigator.onLine===false?' (offline)':'')+(/blockiert/.test(e.message)?' · In der Vorschau gesperrt: öffne die GitHub-Seite.':''),12000)});break}
    case'osmSearchUi':V.osm=!V.osm;render();break;
    case'osSearch':{const q=(document.getElementById('osq').value||'').trim();if(q.length<3){alert_('Bitte mindestens 3 Buchstaben eingeben.');break}if(t.dataset.busy)break;t.dataset.busy=1;t.textContent='Suche …';
      osmSearch(q).then(res=>{V.osr=res;V.osq=q;render();if(!res.length)alert_('Nichts gefunden. Versuche einen kürzeren Namen.',6000)}).catch(e=>{delete t.dataset.busy;t.textContent='Suchen';alert_('Suche fehlgeschlagen: '+e.message,12000)});break}
    case'osPick':{const sel=(V.osr||[])[+t.dataset.v];if(!sel||t.dataset.busy)break;t.dataset.busy=1;t.textContent='Lade …';
      osmImport(sel).then(o=>{alert_(o.n+' Löcher übernommen. Bitte Rating und Slope prüfen.',9000);go('courseEdit',{id:o.c.id})}).catch(e=>{delete t.dataset.busy;t.textContent='Anlegen';alert_('Import fehlgeschlagen: '+e.message,12000)});break}
    case'offlineMap':{if(!MAP){alert_('Karte ist nicht geladen.');break}
      if(!(navigator.serviceWorker&&navigator.serviceWorker.controller)){alert_('Der Offline-Speicher ist nur auf der GitHub-Seite aktiv, nach dem zweiten Öffnen der App.',8000);break}
      if(t.dataset.busy)break;t.dataset.busy=1;const c=course(r().courseId),om=osmOf(c);let b;
      if(om&&Object.keys(om.holes).length){let n=-90,s=90,e=-180,w=180;Object.values(om.holes).forEach(o=>o.line.forEach(q=>{n=Math.max(n,q[0]);s=Math.min(s,q[0]);e=Math.max(e,q[1]);w=Math.min(w,q[1])}));b={n:n+.002,s:s-.002,e:e+.003,w:w-.003}}
      else{const g=MAP.getBounds();b={n:g.getNorth(),s:g.getSouth(),e:g.getEast(),w:g.getWest()}}
      cacheTiles(b,(d,tt)=>{t.textContent='Speichere … '+d+'/'+tt}).then(n=>{delete t.dataset.busy;t.textContent='✓ Karte offline gespeichert ('+n+' Kacheln)'}).catch(e=>{delete t.dataset.busy;t.textContent='Karte offline speichern';alert_(e.message,8000)});break}
    case'clearPt':go('map',{id:V.id});break;
    case'delGreen':{const x=r(),c=course(x.courseId),h=idxs(x)[x.cur];setGreen(c,h,null);save();go('map',{id:V.id});break}
    case'reopen':{const x=S.rounds.find(q=>q.id===id);x.finished=false;x.cur=0;save();go('play',{id});break}
    case'delRound':if(t.dataset.sure){S.rounds=S.rounds.filter(x=>x.id!==id);save();go('home')}else{t.dataset.sure=1;t.textContent='Wirklich löschen? Nochmal tippen'}break;
    default:if(XACT[a])XACT[a](t,id,a);
  }
});
function syncNew(){const o=V.o;if(!o)return;const g=i=>document.getElementById(i);if(g('rc')){o.courseId=g('rc').value;o.date=g('rd').value;o.hcp=g('rh').checked;if(g('rp'))o.pl=g('rp').value}}
let toastT;function alert_(m,ms){let d=document.getElementById('toast');if(!d){d=document.createElement('div');d.id='toast';d.style.cssText='position:fixed;left:16px;right:16px;bottom:calc(16px + env(safe-area-inset-bottom));background:#17231b;color:#fff;padding:12px 14px;border-radius:12px;text-align:center';document.body.appendChild(d)}
  d.textContent=m;d.style.display='block';clearTimeout(toastT);toastT=setTimeout(()=>d.style.display='none',ms||3500)}

try{if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}
render();
