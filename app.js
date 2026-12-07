(()=>{
const $=s=>document.querySelector(s),K='ecobalance_v2',PAGES=['overview','water','energy','expenses','insights','reports','settings'];
const fmt=(n,d=0)=>Number(n).toLocaleString('en-US',{maximumFractionDigits:d}),money=n=>Math.abs(n)>=1e6?fmt(n/1e6,2)+'M UZS':fmt(n)+' UZS';
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),iso=d=>d.toISOString().slice(0,10),pct=(a,b)=>b?(a-b)/b*100:null;
const lab=(k,m)=>new Date(m==='m'?k+'-01':k).toLocaleDateString('en',m==='m'?{month:'short',year:'2-digit',timeZone:'UTC'}:{month:'short',day:'numeric',timeZone:'UTC'});
const wk=d=>{const x=new Date(d);x.setUTCDate(x.getUTCDate()-((x.getUTCDay()+6)%7));return iso(x)};
/* ---------- state ---------- */
let db={mode:null,s:{school:'School No. 1',region:'Khorezm Region',admin:'Administrator',wt:160,et:1800},mine:[]};
try{const x=JSON.parse(localStorage.getItem(K)||'{}');db={...db,...x,s:{...db.s,...(x.s||{})}}}catch(e){}
if(!db.mode)db.mode=db.mine.length?'mine':'sample';
let page=PAGES.includes(location.hash.slice(1))?location.hash.slice(1):'overview',gran='m',from='',to='';
const save=()=>{try{localStorage.setItem(K,JSON.stringify(db))}catch(e){toast('Could not save: browser storage unavailable')}};
/* ---------- sample data (clearly separate from user data) ---------- */
function sample(){const W=[148,152,150,147,141,58,42,47,151,158,176],E=[2100,1950,1750,1500,1400,700,650,680,1500,1700,2050];let w=1200,e=8000;const o=[{id:'s0',date:'2025-12-31',water:w,elec:e,wp:10000,ep:900}];
W.forEach((v,m)=>{const end=new Date(Date.UTC(2026,m+2,0)).getUTCDate(),f=m%2?.47:.53;[[15,f],[end,1-f]].forEach(([d,s],j)=>{w+=v*s;e+=E[m]*s;o.push({id:'s'+m+j,date:`2026-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`,water:+w.toFixed(1),elec:Math.round(e),wp:10000,ep:900})})});return o}
const SAMPLE=sample(),isMine=()=>db.mode==='mine',rows=()=>isMine()?db.mine:SAMPLE;
/* ---------- calculations ---------- */
function derive(rs){rs=[...rs].sort((a,b)=>a.date<b.date?-1:1);return rs.slice(1).map((r,i)=>{const p=rs[i],w=r.water-p.water,e=r.elec-p.elec;return{date:r.date,w,e,wc:w*r.wp,ec:e*r.ep,c:w*r.wp+e*r.ep,wp:r.wp,ep:r.ep}})}
const F=['w','e','wc','ec','c'];
function group(ps,m){const M={};ps.forEach(p=>{const k=m==='m'?p.date.slice(0,7):m==='w'?wk(p.date):p.date,o=M[k]||(M[k]={k,w:0,e:0,wc:0,ec:0,c:0});F.forEach(f=>o[f]+=p[f])});return Object.values(M).sort((a,b)=>a.k<b.k?-1:1)}
function win(ps){const t=d=>new Date(d)/864e5,L=t(ps[ps.length-1].date),sum=a=>a.reduce((o,p)=>{F.forEach(f=>o[f]+=p[f]);return o},{w:0,e:0,wc:0,ec:0,c:0});
const cur=sum(ps.filter(p=>t(p.date)>L-30)),prev=sum(ps.filter(p=>t(p.date)<=L-30&&t(p.date)>L-60));return{cur,prev,hasPrev:prev.c>0,last:ps[ps.length-1]}}
const eco=(c,s)=>{const w=c.w>0?Math.min(100,s.wt/c.w*100):100,e=c.e>0?Math.min(100,s.et/c.e*100):100,sc=Math.round((w+e)/2);return{w,e,sc,g:sc>=85?'Excellent':sc>=70?'Good':sc>=50?'Fair':'Needs attention'}};
function analyze(P){const W=win(P),s=db.s,{cur,prev}=W,o={ins:[],al:[],rec:[]},h=W.hasPrev,dw=h?pct(cur.w,prev.w):null,de=h?pct(cur.e,prev.e):null;
const mv=(n,d,u)=>[d>0?'bad':'ok',`${n} consumption ${d>0?'increased':'decreased'} by ${fmt(Math.abs(d),1)}% compared with the previous 30 days.`];
if(dw!=null)o.ins.push(mv('Water',dw));if(de!=null)o.ins.push(mv('Electricity',de));
o.ins.push([cur.w>s.wt?'bad':'ok',`Water use in the last 30 days (${fmt(cur.w,1)} m³) is ${cur.w>s.wt?'above':'within'} the ${fmt(s.wt)} m³ target.`]);
o.ins.push([cur.e>s.et?'bad':'ok',`Electricity use in the last 30 days (${fmt(cur.e)} kWh) is ${cur.e>s.et?'above':'within'} the ${fmt(s.et)} kWh target.`]);
if(cur.c)o.ins.push(['',`Electricity makes up ${fmt(cur.ec/cur.c*100)}% of resource expenses in the last 30 days.`]);
const M=group(P,'m');if(M.length>2){const pk=M.reduce((a,b)=>b.e>a.e?b:a);o.ins.push(['',`Highest electricity month in the data: ${lab(pk.k,'m')} (${fmt(pk.e)} kWh).`])}
if(dw>10)o.al.push(`Water use is up ${fmt(dw,1)}% versus the previous 30 days.`);if(de>10)o.al.push(`Electricity use is up ${fmt(de,1)}% versus the previous 30 days.`);
if(cur.w>s.wt)o.al.push('Water consumption is above the selected target.');if(cur.e>s.et)o.al.push('Electricity consumption is above the selected target.');
if(cur.w>s.wt)o.rec.push('Check taps, cisterns and pipes for leaks. Comparing a reading before and after a closed period (weekend, holiday) reveals hidden losses.');
if(cur.e>s.et)o.rec.push('Switch off lights and devices in empty classrooms and replace remaining old lamps with LED.');
o.rec.push('Take readings at the same time each period so comparisons stay reliable.');return o}
/* ---------- charts (dependency-free SVG) ---------- */
function chart(el,lb,ss,o={}){if(!lb.length){el.innerHTML='<div class="empty">No data in this range</div>';return}
const W=640,H=240,L=50,B=26,T=10,R=8,n=lb.length,bw=(W-L-R)/n,mx=Math.max(...ss.flatMap(s=>s.v),o.target||0,1)*1.12,y=v=>T+(H-T-B)*(1-v/mx),cx=i=>L+bw*(i+.5);let g='';
for(let i=0;i<=4;i++){const v=mx*i/4;g+=`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" stroke="#e3e0d3"/><text x="${L-6}" y="${y(v)+4}" text-anchor="end">${v>=1e6?fmt(v/1e6,1)+'M':fmt(v,v>=100?0:1)}</text>`}
const st=Math.ceil(n/8);lb.forEach((l,i)=>{if(i%st===0)g+=`<text x="${cx(i)}" y="${H-7}" text-anchor="middle">${l}</text>`});
ss.forEach((s,k)=>{if(s.t==='bar'){const w=bw*.68/ss.length;s.v.forEach((v,i)=>{g+=`<rect x="${cx(i)-bw*.34+k*w}" y="${y(v)}" width="${Math.max(w-2,1)}" height="${Math.max(H-B-y(v),0)}" rx="3" fill="${s.c}"/>`})}
else{const p=s.v.map((v,i)=>`${i?'L':'M'}${cx(i)} ${y(v)}`).join('');g+=`<path d="${p}L${cx(n-1)} ${H-B}L${cx(0)} ${H-B}Z" fill="${s.c}" opacity=".12"/><path d="${p}" fill="none" stroke="${s.c}" stroke-width="2.5" stroke-linejoin="round"/>`+s.v.map((v,i)=>`<circle cx="${cx(i)}" cy="${y(v)}" r="3" fill="${s.c}"/>`).join('')}});
if(o.target)g+=`<line x1="${L}" x2="${W-R}" y1="${y(o.target)}" y2="${y(o.target)}" stroke="#c2410c" stroke-dasharray="5 4"/><text x="${W-R}" y="${y(o.target)-5}" text-anchor="end" style="fill:#c2410c">target</text>`;
lb.forEach((l,i)=>{g+=`<rect x="${L+bw*i}" y="${T}" width="${bw}" height="${H-T-B}" fill="transparent" data-t="${esc(l+'\n'+ss.map(s=>s.n+': '+(o.f?o.f(s.v[i]):fmt(s.v[i],1))).join('\n'))}"/>`});
el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.a||'chart')}">${g}</svg><div class="leg">${ss.map(s=>`<span><i style="background:${s.c}"></i>${s.n}</span>`).join('')}</div>`}
/* ---------- views ---------- */
const empty=()=>`<div class="card empty"><b>${isMine()?'No consumption data yet':'No data'}</b>Add at least two meter readings. The first one is the baseline; consumption is calculated from the second onward.<br><button class="btn" data-add>+ Add reading</button> <button class="btn ghost" data-sample>View sample data</button></div>`;
const kpi=(l,v,pv,c,pr,low=true)=>{const d=pct(c,pr);return `<div class="card kpi"><small>${l}</small><b>${v}</b><div class="cmp">${d==null?'<span class="pill">no previous period</span>':`<span class="pill ${(d<=0)===low?'ok':'bad'}">${d>0?'▲':'▼'} ${fmt(Math.abs(d),1)}%</span><span>${pv}</span>`}</div></div>`};
const ul=a=>a.length?`<ul class="list">${a.map(x=>`<li class="${x[0]||''}">${x[1]||x}</li>`).join('')}</ul>`:'<p class="sub">Nothing to report.</p>';
function ecoCard(c){const e=eco(c,db.s),R=44,C=2*Math.PI*R;return `<div class="card"><div class="hd"><h3>Eco Score</h3><span class="pill ${e.sc>=70?'ok':'bad'}">${e.g}</span></div><div class="ring"><svg viewBox="0 0 110 110"><circle cx="55" cy="55" r="${R}" fill="none" stroke="#ebe8da" stroke-width="10"/><circle cx="55" cy="55" r="${R}" fill="none" stroke="#0a5a3c" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C*e.sc/100} ${C}" transform="rotate(-90 55 55)"/><text x="55" y="62" text-anchor="middle" style="font:800 24px Manrope,Inter,sans-serif;fill:#0d1f16">${e.sc}</text></svg><p class="sub" style="margin:0">Score = average of water efficiency (${fmt(e.w)}) and energy efficiency (${fmt(e.e)}). Each is <b>target ÷ actual × 100</b>, capped at 100, using the last 30 days of data.</p></div></div>`}
function overview(P){if(!P.length)return empty();const W=win(P),{cur,prev,hasPrev,last}=W,s=db.s,sav=x=>Math.max(0,s.wt-x.w)*last.wp+Math.max(0,s.et-x.e)*last.ep,A=analyze(P),h=hasPrev;
const bar=(v,t)=>`<div style="display:flex;justify-content:space-between;font-size:13px"><span>${fmt(v,1)} / ${fmt(t)}</span><b>${fmt(v/t*100)}%</b></div><div class="prog"><i class="${v>t?'over':''}" style="width:${Math.min(100,v/t*100)}%"></i></div>`;
return `<p class="sub noprint" style="margin:-8px 0 16px;color:var(--mut);font-size:13px">KPIs cover the last 30 days of data (to ${lab(last.date,'d')}) compared with the 30 days before.</p>
<div class="row r4">${kpi('Total water consumption',fmt(cur.w,1)+' m³',`prev ${fmt(prev.w,1)} m³`,cur.w,h?prev.w:null)}${kpi('Total electricity consumption',fmt(cur.e)+' kWh',`prev ${fmt(prev.e)} kWh`,cur.e,h?prev.e:null)}${kpi('Total resource expenses',money(cur.c),`prev ${money(prev.c)}`,cur.c,h?prev.c:null)}${kpi('Estimated savings vs target',money(sav(cur)),`prev ${money(sav(prev))}`,sav(cur),h?sav(prev):null,false)}</div>
<div class="row r2"><div class="card"><div class="hd"><h3>Water consumption</h3><span class="sub">monthly, m³</span></div><div class="chart" id="c1"></div></div><div class="card"><div class="hd"><h3>Electricity consumption</h3><span class="sub">monthly, kWh</span></div><div class="chart" id="c2"></div></div>
<div class="card"><div class="hd"><h3>Monthly expenses</h3><span class="sub">UZS</span></div><div class="chart" id="c3"></div></div><div class="card"><div class="hd"><h3>Water vs electricity</h3><span class="sub">% of monthly target</span></div><div class="chart" id="c4"></div></div></div>
<div class="row r3">${ecoCard(cur)}<div class="card"><div class="hd"><h3>Smart alerts</h3></div>${A.al.length?ul(A.al.map(a=>['bad',a])):'<p class="sub">No unusual increases or target breaches in the latest period.</p>'}</div><div class="card"><div class="hd"><h3>School performance</h3></div><small>Water vs target</small>${bar(cur.w,s.wt)}<small>Electricity vs target</small>${bar(cur.e,s.et)}</div></div>
<div class="row r2"><div class="card"><div class="hd"><h3>Smart insights</h3><span class="pill">rule-based</span></div>${ul(A.ins.slice(0,4))}</div><div class="card"><div class="hd"><h3>Recommendations</h3><span class="pill">rule-based</span></div>${ul(A.rec)}</div></div>`}
const CFG={water:{t:'Water',f:'w',c:'wc',u:'m³',col:'#1d7f78',tg:'wt'},energy:{t:'Electricity',f:'e',c:'ec',u:'kWh',col:'#8fb81f',tg:'et'},expenses:{t:'Expenses',f:'c',c:'c',u:'UZS'}};
const gseg=()=>`<div class="seg">${[['r','Per reading'],['w','Weekly'],['m','Monthly']].map(([k,t])=>`<button data-g="${k}" class="${gran===k?'on':''}">${t}</button>`).join('')}</div>`;
function analytics(id,P){if(!P.length)return empty();const C=CFG[id],G=group(P,gran),ex=id==='expenses',pk=G.reduce((a,b)=>b[C.f]>a[C.f]?b:a),av=G.reduce((a,b)=>a+b[C.f],0)/G.length,v=x=>ex?money(x):fmt(x,1)+' '+C.u;
const ss=ex?[{n:'Water',v:G.map(x=>x.wc),c:'#1d7f78',t:'bar'},{n:'Electricity',v:G.map(x=>x.ec),c:'#8fb81f',t:'bar'}]:[{n:C.u,v:G.map(x=>x[C.f]),c:C.col,t:'line'}];
const tr=G.map((x,i)=>{const d=i?pct(x[C.f],G[i-1][C.f]):null;return `<tr><td>${lab(x.k,gran)}</td><td>${v(x[C.f])}</td><td>${ex?money(x.wc)+' / '+money(x.ec):money(x[C.c])}</td><td>${d==null?'—':(d>0?'▲ ':'▼ ')+fmt(Math.abs(d),1)+'%'}</td></tr>`}).reverse().join('');
setTimeout(()=>chart($('#ch-'+id),G.map(x=>lab(x.k,gran)),ss,{target:gran==='m'&&C.tg?db.s[C.tg]:0,f:ex?money:null,a:C.t+' chart'}),0);
return `<div class="card" style="margin-bottom:16px"><div class="hd"><div><h3>${C.t} ${ex?'by period':'consumption'}</h3><div class="sub">Peak: ${lab(pk.k,gran)} (${v(pk[C.f])}) · Average: ${v(av)} per period</div></div>${gseg()}</div><div class="chart" id="ch-${id}"></div></div>
<div class="card"><div class="hd"><h3>Period breakdown</h3></div><div class="tw"><table><thead><tr><th>Period</th><th>${ex?'Total':'Consumption'}</th><th>${ex?'Water / Electricity':'Cost'}</th><th>Change</th></tr></thead><tbody>${tr}</tbody></table></div></div>`}
function insights(P){if(!P.length)return empty();const A=analyze(P),W=win(P);return `<div class="row r2"><div class="card"><div class="hd"><h3>Smart insights</h3><span class="pill">rule-based, no AI</span></div>${ul(A.ins)}</div><div>${ecoCard(W.cur)}<div class="card" style="margin-top:16px"><div class="hd"><h3>Smart alerts</h3></div>${A.al.length?ul(A.al.map(a=>['bad',a])):'<p class="sub">No alerts in the latest period.</p>'}</div></div></div><div class="card"><div class="hd"><h3>Recommendations to reduce waste</h3></div>${ul(A.rec)}</div>`}
const inRange=P=>P.filter(p=>(!from||p.date>=from)&&(!to||p.date<=to));
function reports(P){const R=P.length?inRange(P):[],M=group(R,'m'),t=R.reduce((o,p)=>{F.forEach(f=>o[f]+=p[f]);return o},{w:0,e:0,wc:0,ec:0,c:0}),s=db.s;
const mine=db.mine.length?[...db.mine].sort((a,b)=>a.date<b.date?1:-1).map(r=>`<tr><td>${r.date}</td><td>${fmt(r.water,2)}</td><td>${fmt(r.elec,2)}</td><td>${fmt(r.wp)} / ${fmt(r.ep)}</td><td class="noprint"><button class="btn ghost sm" data-del="${r.id}">Delete</button></td></tr>`).join(''):'';
return `<div class="card" style="margin-bottom:16px"><div class="hd"><div><h3>Monthly sustainability report</h3><div class="sub">${esc(s.school)} · ${esc(s.region)} · ${isMine()?'User-entered data':'SAMPLE DATA (not real)'}</div></div><div class="acts noprint"><label class="sub">From <input type="date" id="from" value="${from}" style="width:auto"></label><label class="sub">To <input type="date" id="to" value="${to}" style="width:auto"></label><button class="btn ghost sm" id="csv">Export CSV</button><button class="btn sm" id="print">Print</button></div></div>
${R.length?`<div class="row r4" style="margin:0 0 16px"><div><small class="sub">Water</small><b style="display:block;font:800 22px Manrope,Inter,sans-serif">${fmt(t.w,1)} m³</b></div><div><small class="sub">Electricity</small><b style="display:block;font:800 22px Manrope,Inter,sans-serif">${fmt(t.e)} kWh</b></div><div><small class="sub">Expenses</small><b style="display:block;font:800 22px Manrope,Inter,sans-serif">${money(t.c)}</b></div><div><small class="sub">Eco Score (latest 30 days)</small><b style="display:block;font:800 22px Manrope,Inter,sans-serif">${eco(win(P).cur,s).sc}/100</b></div></div>
<div class="tw"><table><thead><tr><th>Month</th><th>Water (m³)</th><th>Electricity (kWh)</th><th>Water cost</th><th>Electricity cost</th><th>Total</th></tr></thead><tbody>${M.map(m=>`<tr><td>${lab(m.k,'m')}</td><td>${fmt(m.w,1)}</td><td>${fmt(m.e)}</td><td>${money(m.wc)}</td><td>${money(m.ec)}</td><td><b>${money(m.c)}</b></td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">No consumption data in this date range.</div>'}</div>
${isMine()&&mine?`<div class="card noprint"><div class="hd"><h3>Your meter readings</h3></div><div class="tw"><table><thead><tr><th>Date</th><th>Water m³</th><th>Elec. kWh</th><th>Prices (W / E)</th><th></th></tr></thead><tbody>${mine}</tbody></table></div></div>`:''}`}
function settings(){const s=db.s;return `<div class="row r2"><div class="card"><div class="hd"><h3>School and targets</h3></div><form id="sf" novalidate><div class="fg"><label class="full">School name<input name="school" value="${esc(s.school)}" required></label><label>Region<input name="region" value="${esc(s.region)}"></label><label>Administrator<input name="admin" value="${esc(s.admin)}"></label><label>Water target (m³ / month)<input type="number" name="wt" min="1" value="${s.wt}" required></label><label>Electricity target (kWh / month)<input type="number" name="et" min="1" value="${s.et}" required></label></div><div class="err" id="serr"></div><button class="btn">Save settings</button></form></div>
<div class="card"><div class="hd"><h3>Data</h3></div><p class="sub">Your readings are stored only in this browser (localStorage). Sample data is generated separately and never mixed with them.</p><button class="btn ghost" id="reset">Delete all my readings</button><h3 style="margin:26px 0 10px">Future integrations</h3><p class="sub">Not implemented in this prototype:</p><div class="fut"><span class="pill">Smart meter / IoT sensors</span><span class="pill">Real-time data</span><span class="pill">Accounts and roles</span><span class="pill">Multi-school comparison</span><span class="pill">Cloud backend</span></div></div></div>`}
/* ---------- render ---------- */
function render(){const s=db.s,h=new Date().getHours(),P=derive(rows());
$('#hi').textContent=`${h<12?'Good morning':h<18?'Good afternoon':'Good evening'}, ${s.admin||'Administrator'}`;
$('#meta').textContent=`${new Date().toLocaleDateString('en',{weekday:'long',year:'numeric',month:'long',day:'numeric'})} · ${s.school}${s.region?' · '+s.region:''}`;
document.querySelectorAll('#mode button').forEach(b=>b.classList.toggle('on',b.dataset.m===db.mode));
$('#banner').innerHTML=isMine()?'':'<div class="note" style="margin:0 0 16px">You are viewing <b>sample data</b>. It is illustrative and not a real school. Add your own readings to switch to My data.</div>';
const V={overview,water:()=>analytics('water',P),energy:()=>analytics('energy',P),expenses:()=>analytics('expenses',P),insights,reports,settings};
PAGES.forEach(p=>{const el=$('#'+p),on=p===page;el.classList.toggle('on',on);if(on)el.innerHTML=V[p](P)});
document.querySelectorAll('.side [data-p]').forEach(b=>b.classList.toggle('on',b.dataset.p===page));
if(page==='overview'&&P.length){const M=group(P,'m'),l=M.map(m=>lab(m.k,'m')),s=db.s;
chart($('#c1'),l,[{n:'m³',v:M.map(m=>m.w),c:'#1d7f78',t:'line'}],{target:s.wt,a:'Water by month'});chart($('#c2'),l,[{n:'kWh',v:M.map(m=>m.e),c:'#8fb81f',t:'line'}],{target:s.et,a:'Electricity by month'});
chart($('#c3'),l,[{n:'Water',v:M.map(m=>m.wc),c:'#1d7f78',t:'bar'},{n:'Electricity',v:M.map(m=>m.ec),c:'#8fb81f',t:'bar'}],{f:money,a:'Expenses by month'});
chart($('#c4'),l,[{n:'Water %',v:M.map(m=>m.w/s.wt*100),c:'#1d7f78',t:'line'},{n:'Electricity %',v:M.map(m=>m.e/s.et*100),c:'#8fb81f',t:'line'}],{target:100,a:'Water vs electricity'})}}
function go(p){page=p;if(location.hash!=='#'+p)history.replaceState(null,'','#'+p);$('#side').classList.remove('open');load();window.scrollTo(0,0)}
function load(){const m=document.querySelector('.main');m.classList.add('load');render();setTimeout(()=>m.classList.remove('load'),320)}
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('show');setTimeout(()=>e.classList.remove('show'),2400)}
/* ---------- add reading ---------- */
const dlg=$('#dlg'),form=$('#form');
function openAdd(){const last=[...db.mine].sort((a,b)=>a.date<b.date?-1:1).pop();form.reset();form.date.value=iso(new Date());form.wp.value=last?last.wp:10000;form.ep.value=last?last.ep:900;form.water.placeholder=last?'last: '+last.water:'e.g. 1250';form.elec.placeholder=last?'last: '+last.elec:'e.g. 8400';$('#err').textContent='';form.querySelectorAll('input').forEach(i=>i.classList.remove('bad'));dlg.showModal()}
form.onsubmit=e=>{e.preventDefault();const f=Object.fromEntries(new FormData(form)),n=k=>f[k]===''?NaN:+f[k],bad=[],er=[];
if(!f.date||isNaN(new Date(f.date)))bad.push('date'),er.push('Enter a valid date.');
['water','elec'].forEach(k=>{if(!isFinite(n(k))||n(k)<0)bad.push(k),er.push(`Enter a valid ${k==='water'?'water':'electricity'} meter reading (0 or more).`)});
['wp','ep'].forEach(k=>{if(!isFinite(n(k))||n(k)<=0)bad.push(k),er.push(`Enter a ${k==='wp'?'water':'electricity'} price greater than 0.`)});
if(!er.length){const rs=db.mine;if(rs.some(r=>r.date===f.date))bad.push('date'),er.push('A reading for this date already exists. Delete it first to replace it.');
else{const pv=rs.filter(r=>r.date<f.date).sort((a,b)=>a.date<b.date?1:-1)[0],nx=rs.filter(r=>r.date>f.date).sort((a,b)=>a.date<b.date?-1:1)[0];
if(pv&&(n('water')<pv.water||n('elec')<pv.elec))bad.push('water','elec'),er.push(`Meter values cannot be lower than the reading on ${pv.date} (${pv.water} m³ / ${pv.elec} kWh).`);
if(nx&&(n('water')>nx.water||n('elec')>nx.elec))bad.push('water','elec'),er.push(`Meter values cannot be higher than the reading on ${nx.date} (${nx.water} m³ / ${nx.elec} kWh).`)}}
form.querySelectorAll('input').forEach(i=>i.classList.toggle('bad',bad.includes(i.name)));$('#err').textContent=er[0]||'';if(er.length)return;
const b=$('#save');b.textContent='Saving…';b.disabled=true;setTimeout(()=>{db.mine.push({id:'u'+Date.now(),date:f.date,water:n('water'),elec:n('elec'),wp:n('wp'),ep:n('ep')});db.mine.sort((a,c)=>a.date<c.date?-1:1);db.mode='mine';save();dlg.close();b.textContent='Save reading';b.disabled=false;
toast(db.mine.length<2?'Baseline reading saved. Add one more to see consumption.':'Reading saved');load()},350)};
/* ---------- events ---------- */
document.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;
if(t.dataset.p)go(t.dataset.p);else if(t.dataset.g){gran=t.dataset.g;render()}else if(t.dataset.m){db.mode=t.dataset.m;save();load()}
else if('add' in t.dataset)openAdd();else if('sample' in t.dataset){db.mode='sample';save();load()}
else if(t.dataset.del){db.mine=db.mine.filter(r=>r.id!==t.dataset.del);save();toast('Reading deleted');render()}
else if(t.id==='csv')csv();else if(t.id==='print')window.print();
else if(t.id==='reset'&&confirm('Delete all your readings? Sample data is not affected.')){db.mine=[];db.mode='sample';save();toast('Your readings were deleted');load()}});
$('#add').onclick=openAdd;$('#cancel').onclick=()=>dlg.close();$('#menu').onclick=()=>$('#side').classList.toggle('open');
document.addEventListener('change',e=>{if(e.target.id==='from'||e.target.id==='to'){from=$('#from').value;to=$('#to').value;render()}});
document.addEventListener('submit',e=>{if(e.target.id!=='sf')return;e.preventDefault();const f=Object.fromEntries(new FormData(e.target));
if(!f.school.trim()||!(+f.wt>0)||!(+f.et>0)){$('#serr').textContent='School name is required and targets must be greater than 0.';return}
db.s={school:f.school.trim(),region:f.region.trim(),admin:f.admin.trim()||'Administrator',wt:+f.wt,et:+f.et};save();toast('Settings saved');render()});
window.addEventListener('hashchange',()=>{const p=location.hash.slice(1);if(PAGES.includes(p)&&p!==page){page=p;render()}});
document.addEventListener('mousemove',e=>{const t=e.target.dataset&&e.target.dataset.t,tip=$('#tip');tip.style.opacity=t?1:0;if(t){tip.textContent=t;tip.style.left=Math.min(e.clientX+14,innerWidth-170)+'px';tip.style.top=e.clientY+14+'px'}});
function csv(){const P=inRange(derive(rows()));if(!P.length){toast('Nothing to export in this range');return}const src=isMine()?'user':'sample',q=v=>`"${String(v).replace(/"/g,'""')}"`;
const out=['\uFEFFPeriod end,Water (m3),Electricity (kWh),Water cost (UZS),Electricity cost (UZS),Total cost (UZS),Data source',...P.map(p=>[p.date,+p.w.toFixed(2),+p.e.toFixed(2),Math.round(p.wc),Math.round(p.ec),Math.round(p.c),src].map(q).join(','))].join('\n');
const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([out],{type:'text/csv;charset=utf-8'}));a.download=`ecobalance_${src}_report.csv`;a.click();URL.revokeObjectURL(a.href);toast('CSV exported')}
load();
})();
