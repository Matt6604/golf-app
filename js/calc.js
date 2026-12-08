function strokesFor(r,idx){const c=course(r.courseId),ix=idxs(r),n=ix.length,cr=n===9?c.cr/2:c.cr,si=c.si||c.pars.map((_,i)=>i+1);
  const par=ix.reduce((a,h)=>a+c.pars[h],0),ch=Math.max(0,Math.round((n===9?idx/2:idx)*c.slope/113+(cr-par))),order=[...ix].sort((a,b)=>si[a]-si[b]);
  return ix.map(h=>Math.floor(ch/n)+(order.indexOf(h)+1<=ch%n?1:0))}
function stableford(r,scores,idx){const c=course(r.courseId),ix=idxs(r),sk=idx==null?null:strokesFor(r,idx);let net=0,gross=0;
  ix.forEach((h,i)=>{if(scores[i]==null)return;const par=c.pars[h];gross+=Math.max(0,2+par-scores[i]);net+=Math.max(0,2+par+(sk?sk[i]:0)-scores[i])});return{net,gross,hasNet:sk!=null}}
const plName=(r,p)=>p===0?'Ich':r.others[p-1].name;
const plScores=(r,p)=>p===0?r.scores:r.others[p-1].scores;
function clubAvg(){const m={};(S.shots||[]).forEach(s=>{(m[s.club]=m[s.club]||[]).push(s.m)});
  return CLUBS.filter(k=>m[k]).map(k=>{const a=m[k].slice().sort((x,y)=>x-y),n=a.length,avg=a.reduce((x,y)=>x+y,0)/n,med=n%2?a[(n-1)/2]:(a[n/2-1]+a[n/2])/2;return{k,n,avg:Math.round(n>=3?med:avg)}})}
function clubFor(d){const a=clubAvg();if(!a.length)return null;const ok=a.filter(x=>x.avg>=d-3).sort((x,y)=>x.avg-y.avg);return ok.length?{...ok[0],short:false}:{...a.sort((x,y)=>y.avg-x.avg)[0],short:true}}
// ---------- Handicap (WHS, vereinfacht) ----------
function getIdx(all){const L=all.slice(-20).map(x=>x.d),n=L.length;if(n<3)return null;
  const t=tbl(n),best=[...L].sort((a,b)=>a-b).slice(0,t[0]);
  return Math.min(54,Math.round((best.reduce((a,b)=>a+b,0)/best.length+t[1])*10)/10)}
function tbl(n){return n<=3?[1,-2]:n===4?[1,-1]:n===5?[1,0]:n===6?[2,-1]:n<=8?[2,0]:n<=11?[3,0]:n<=14?[4,0]:n<=16?[5,0]:n<=18?[6,0]:n===19?[7,0]:[8,0]}
function roundDiff(r,idx){const c=course(r.courseId),ix=idxs(r),n=ix.length;
  const cr=n===9?c.cr/2:c.cr,slope=c.slope,si=c.si||c.pars.map((_,i)=>i+1);
  const par=ix.reduce((a,h)=>a+c.pars[h],0);let ch=null;
  if(idx!=null)ch=Math.max(0,Math.round((n===9?idx/2:idx)*slope/113+(cr-par)));
  const order=[...ix].sort((a,b)=>si[a]-si[b]);let ags=0;
  ix.forEach((h,i)=>{const rank=order.indexOf(h)+1;const st=ch==null?null:Math.floor(ch/n)+(rank<=ch%n?1:0);
    const cap=st==null?c.pars[h]+5:c.pars[h]+2+st;ags+=Math.min(r.scores[i],cap)});
  return{ags,d:113/slope*(ags-cr),ch,cr,slope}}
function calcAll(){
  const rs=S.rounds.filter(r=>r.finished&&r.hcp&&course(r.courseId)).sort((a,b)=>a.date.localeCompare(b.date));
  let diffs=[],idx=null,pend=null,hist=[];const ex=i=>0.52*i+1.2;
  const push=(d,date,info)=>{diffs.push({d:Math.round(d*10)/10,date,info:info||''});const n=getIdx(diffs);if(n!=null){idx=n;hist.push({date,idx})}};
  for(const r of rs){
    if(idx!=null&&pend){push(pend.d+ex(idx),pend.date,'9 Loch + Erwartung');pend=null}
    const e=roundDiff(r,idx);
    const inf=r.holes+' L · AGS '+e.ags+' · CR '+e.cr+' / Slope '+e.slope;
    if(r.holes===18)push(e.d,r.date,inf);
    else if(idx!=null)push(e.d+ex(idx),r.date,inf+' + Erwartung');
    else if(pend){push(pend.d+e.d,r.date,'9 + 9 Loch');pend=null}else pend={d:e.d,date:r.date};
  }
  if(idx!=null&&pend){push(pend.d+ex(idx),pend.date,'9 Loch + Erwartung');pend=null}
  return{idx,diffs,hist,pend:!!pend,rounds:rs.length}}
const CLUBS=['Driver','Holz 3','Holz 5','Hybrid','Eisen 4','Eisen 5','Eisen 6','Eisen 7','Eisen 8','Eisen 9','Pitching Wedge','Sand Wedge','Lob Wedge'];
function hav(a,b,c,d){const R=6371000,t=x=>x*Math.PI/180,q=Math.sin(t(c-a)/2)**2+Math.cos(t(a))*Math.cos(t(c))*Math.sin(t(d-b)/2)**2;return 2*R*Math.asin(Math.sqrt(q))}
