'use strict';
const $=q=>document.querySelector(q), N=15;
const store={get(k,d){try{return JSON.parse(localStorage.getItem('xw.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('xw.'+k,JSON.stringify(v))}catch{}}};
let P=[],p,st,cells=[],cur=0,dir='A',tick=null,flags=store.get('flags',{}),opt={night:false,red:true,...store.get('opt',{})};
const night=()=>document.documentElement.classList.toggle('night',opt.night);night();
const fmt=s=>{const h=s/3600|0,m=(s/60|0)%60,x=String(s%60).padStart(2,'0');return h?`${h}:${String(m).padStart(2,'0')}:${x}`:`${m}:${x}`};
const blank=()=>({f:Array(N*N).fill(''),bad:[],shown:[],t:0,done:false,helped:false});
const load=id=>store.get('p.'+id,null)||blank();
const save=()=>store.set('p.'+p.id,st);

/* ---------- library ---------- */
function library(){
  stop();p=null;$('#play').hidden=true;$('#library').hidden=false;
  $('#cards').replaceChildren(...P.map(z=>{
    const s=load(z.id),sol=z.grid.join(''),tot=[...sol].filter(c=>c!=='#').length,n=s.f.filter(Boolean).length;
    const b=document.createElement('button');b.className='card'+(s.done?' done':'');
    const c=document.createElement('canvas');c.width=c.height=N*12;const g=c.getContext('2d');
    for(let i=0;i<N*N;i++){g.fillStyle=sol[i]==='#'?(opt.night?'#0a0c0f':'#1b1e24'):s.done?(opt.night?'#b98a2e':'#f2c86f'):s.f[i]?(opt.night?'#4f7ea8':'#9cc3ea'):opt.night?'#3a4350':'#fbf8f1';g.fillRect(i%N*12,(i/N|0)*12,11.5,11.5)}
    const t=document.createElement('strong');t.textContent=z.title;const m=document.createElement('small');
    m.textContent=s.done?`Solved ${fmt(s.t)}`:n?`${Math.round(n/tot*100)}% filled, ${fmt(s.t)}`:z.level;
    b.append(c,t,m);b.onclick=()=>open(z.id);return b}));
  $('#copyNotes').disabled=!Object.keys(flags).length;
}

/* ---------- play ---------- */
function open(id){
  p=P.find(z=>z.id===id);st=load(id);index();
  $('#library').hidden=true;$('#play').hidden=false;$('#play').classList.remove('showlist');$('#title').textContent=p.title;
  const B=$('#board');B.replaceChildren();cells=[];
  p.sol.forEach((c,i)=>{const d=document.createElement('div');d.className='c'+(c==='#'?' k':'');d.dataset.i=i;if(p.num[i]){const n=document.createElement('i');n.textContent=p.num[i];d.append(n)}if(c!=='#')d.append(document.createTextNode(''));B.append(d);cells.push(d)});
  for(const d of 'AD')$('#list'+d).replaceChildren(...p.words[d].map(w=>{const l=document.createElement('li'),b=document.createElement('b'),s=document.createElement('span');b.textContent=w.n;s.textContent=w.clue;l.append(b,s);l.onclick=()=>{go(w);$('#play').classList.remove('showlist')};w.li=l;return l}));
  dir='A';const w=p.words.A.find(w=>w.c.some(i=>!st.f[i]))||p.words.A[0];cur=w.c.find(i=>!st.f[i])??w.c[0];
  draw();showTime();start();
}
function index(){
  if(p.sol)return;p.sol=[...p.grid.join('')];p.num={};p.at={A:{},D:{}};p.words={A:[],D:[]};
  const b=(y,x)=>y<0||x<0||y>=N||x>=N||p.sol[y*N+x]==='#';let n=0;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){if(b(y,x))continue;const a=b(y,x-1)&&!b(y,x+1),d=b(y-1,x)&&!b(y+1,x);if(a||d)p.num[y*N+x]=++n;
    if(a){const c=[];for(let k=x;!b(y,k);k++)c.push(y*N+k);p.words.A.push({n,d:'A',c})}
    if(d){const c=[];for(let k=y;!b(k,x);k++)c.push(k*N+x);p.words.D.push({n,d:'D',c})}}
  for(const d of 'AD')p.words[d].forEach((w,k)=>{w.k=k;w.clue=p.clues[d][w.n];w.c.forEach(i=>p.at[d][i]=w)});
}
const word=()=>p.at[dir][cur];
function draw(){
  const w=word(),inw=new Set(w.c);
  cells.forEach((d,i)=>{if(p.sol[i]==='#')return;d.lastChild.data=st.f[i];d.className='c'+(i===cur?' on':inw.has(i)?' w':'')+(st.bad.includes(i)||opt.red&&st.f[i]&&st.f[i]!==p.sol[i]?' bad':'')+(st.shown.includes(i)?' shown':'')});
  $('#clue b').textContent=w.n+w.d;$('#clue span').textContent=w.clue;$('#clue').classList.toggle('long',w.clue.length>58);
  $('#flag').classList.toggle('set',!!flags[key(w)]);
  for(const d of 'AD')for(const v of p.words[d]){v.li.classList.toggle('full',v.c.every(i=>st.f[i]));const s=v===w;if(s&&!v.li.classList.contains('sel')){const box=v.li.closest('div');box.scrollTop=v.li.offsetTop-box.offsetTop-box.clientHeight/2}v.li.classList.toggle('sel',s)}
}
const key=w=>`${p.id}/${w.n}${w.d}`;
function go(w){dir=w.d;cur=w.c.find(i=>!st.f[i])??w.c[0];draw()}
function step(by,open){
  const all=[...p.words.A,...p.words.D],at=all.indexOf(word());
  for(let k=1;k<=all.length;k++){const w=all[(at+by*k+all.length*k)%all.length];if(!open||w.c.some(i=>!st.f[i]))return go(w)}
}
function type(ch){
  if(st.done||!tick)return;const w=word(),was=st.f[cur];
  if(!st.shown.includes(cur)){st.f[cur]=ch;st.bad=st.bad.filter(i=>i!==cur)}
  const at=w.c.indexOf(cur),empty=w.c.findIndex((i,k)=>k>at&&!st.f[i]);
  if(was&&at<w.c.length-1)cur=w.c[at+1];           // correcting: move one square
  else if(empty>=0)cur=w.c[empty];                  // skip squares already filled
  else if(w.c.some(i=>!st.f[i]))cur=w.c.find(i=>!st.f[i]);
  else if(st.f.some((v,i)=>!v&&p.sol[i]!=='#'))step(1,true);
  draw();save();finish(true);
}
function erase(){
  if(st.done||!tick)return;const w=word(),clear=()=>{if(!st.shown.includes(cur)){st.f[cur]='';st.bad=st.bad.filter(i=>i!==cur)}};
  if(st.f[cur]&&!st.shown.includes(cur))clear();else{const at=w.c.indexOf(cur);if(at>0){cur=w.c[at-1];clear()}}
  draw();save();
}
function finish(typed){
  if(st.done||p.sol.some((c,i)=>c!=='#'&&!st.f[i]))return;
  if(p.sol.some((c,i)=>c!=='#'&&st.f[i]!==c)){if(typed)toast('All filled in, but something isn’t right yet');return}
  st.done=true;stop();save();draw();
  sheet('Solved!',`${fmt(st.t)}${st.helped?', with a little help':''}. ${p.note}`,[['Back to puzzles',library,'main'],['Look at the grid',()=>{}]]);
}
function scope(s){return s==='Letter'?[cur]:s==='Word'?word().c:p.sol.map((c,i)=>i).filter(i=>p.sol[i]!=='#')}
function check(s){const l=scope(s);st.helped=true;const bad=l.filter(i=>st.f[i]&&st.f[i]!==p.sol[i]);st.bad=[...new Set([...st.bad.filter(i=>!l.includes(i)),...bad])];draw();save();toast(bad.length?`${bad.length} wrong`:'No mistakes')}
function reveal(s){st.helped=true;for(const i of scope(s)){if(st.f[i]!==p.sol[i])st.shown.push(i);st.f[i]=p.sol[i];st.bad=st.bad.filter(b=>b!==i)}draw();save();finish()}

/* ---------- timer ---------- */
function showTime(){$('#timer').textContent=fmt(st.t)}
function start(){stop();$('#play').classList.remove('paused');if(!st.done)tick=setInterval(()=>{st.t++;showTime();if(st.t%5===0)save()},1000)}
function stop(){clearInterval(tick);tick=null;if(p)save()}
function pause(){if(!p||st.done||!tick)return;stop();$('#play').classList.add('paused');sheet('Paused',fmt(st.t),[['Resume',start,'main']],start)}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
addEventListener('pagehide',()=>{if(p)save()});

/* ---------- sheets ---------- */
let onClose=null;
function sheet(title,text,btns,close){
  const s=$('#sheet');s.replaceChildren();const h=document.createElement('h3');h.textContent=title;s.append(h);if(text){const t=document.createElement('p');t.textContent=text;s.append(t)}
  const mk=([l,f,c])=>{const b=document.createElement('button');b.className='btn '+(c||'');b.textContent=l;b.onclick=()=>{hide();f()};return b};
  for(const b of btns){if(Array.isArray(b[0])){const r=document.createElement('div');r.className='pair';r.append(...b.map(mk));s.append(r)}else if(typeof b==='string'){const t=document.createElement('p');t.textContent=b;t.style.margin='4px 0 -4px';s.append(t)}else s.append(mk(b))}
  onClose=close||null;$('#toast').classList.remove('on');$('#veil').hidden=false;
}
function hide(){$('#veil').hidden=true;onClose=null}
$('#veil').onclick=e=>{if(e.target.id==='veil'){const f=onClose;hide();f&&f()}};
let tt;function toast(m){$('#toast').textContent=m;$('#toast').classList.add('on');clearTimeout(tt);tt=setTimeout(()=>$('#toast').classList.remove('on'),2200)}
const S=['Letter','Word','Puzzle'];
const settings=()=>{const row=(k,l)=>[`${l}: ${opt[k]?'On':'Off'}`,()=>{opt[k]=!opt[k];store.set('opt',opt);night();p?draw():library();settings()}];
  sheet('Settings','',[row('night','Night mode'),row('red','Wrong letters in red'),['Close',()=>{},'main']])};
$('#setBtn').onclick=settings;
$('#helpBtn').onclick=()=>{
  const over=['Start over',()=>sheet('Start over?','This clears every letter and resets the timer.',[['Clear the puzzle',()=>{const id=p.id;store.set('p.'+id,blank());stop0();open(id)}],['Keep going',()=>{},'main']])];
  if(st.done)return sheet('Solved',p.note,[over,['Settings',settings],['Close',()=>{},'main']]);
  sheet('Help','',['Check for mistakes',S.map(s=>[s,()=>check(s)]),'Reveal the answer',S.map(s=>[s,()=>s==='Puzzle'?sheet('Reveal everything?','This finishes the puzzle for you.',[['Reveal the puzzle',()=>reveal(s)],['Not yet',()=>{},'main']]):reveal(s)]),over,['Settings',settings],['Close',()=>{},'main']])};
function stop0(){clearInterval(tick);tick=null;p=null}
$('#flag').onclick=()=>{const w=word(),k=key(w),set=v=>()=>{if(v)flags[k]={v,clue:w.clue};else delete flags[k];store.set('flags',flags);draw();toast(v?'Flagged':'Flag removed')};
  sheet('Flag this clue',`${w.n}${w.d}: ${w.clue}`,[...['Too hard or obscure','Too easy','Wrong or confusing','Love this one'].map(v=>[v,set(v)]),...(flags[k]?[['Remove flag',set(null)]]:[]),['Cancel',()=>{},'main']])};
$('#copyNotes').onclick=async()=>{const t=Object.entries(flags).map(([k,f])=>`${k}: ${f.v} (${f.clue})`).join('\n');try{await navigator.clipboard.writeText(t);toast('Copied. Paste it to Claude.')}catch{sheet('Clue flags',t,[['Close',()=>{},'main']])}};

/* ---------- input ---------- */
$('#back').onclick=library;$('#timer').onclick=pause;$('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1);
$('#clue').onclick=()=>{const o=dir==='A'?'D':'A';if(p.at[o][cur]){dir=o;draw()}};
$('#listBtn').onclick=()=>{$('#play').classList.toggle('showlist');draw()};
$('#board').onclick=e=>{const d=e.target.closest('.c');if(!d||d.classList.contains('k'))return;const i=+d.dataset.i,o=dir==='A'?'D':'A';if(i===cur){if(p.at[o][i])dir=o}else{cur=i;if(!p.at[dir][i])dir=o}draw()};
['QWERTYUIOP','ASDFGHJKL','ZXCVBNM<'].forEach(r=>{const d=document.createElement('div');d.className='row';for(const ch of r){const b=document.createElement('button');b.className='key'+(ch==='<'?' wide':'');b.textContent=ch==='<'?'⌫':ch;if(ch==='<')b.setAttribute('aria-label','Delete');b.tabIndex=-1;b.addEventListener('pointerdown',e=>{e.preventDefault();ch==='<'?erase():type(ch)});d.append(b)}$('#keys').append(d)});
addEventListener('keydown',e=>{
  if(!$('#veil').hidden){if(e.key==='Escape'){const f=onClose;hide();f&&f()}return}
  if(!p||e.metaKey||e.ctrlKey||e.altKey)return;
  const mv={ArrowLeft:['A',-1],ArrowRight:['A',1],ArrowUp:['D',-N],ArrowDown:['D',N]}[e.key];
  if(/^[a-z]$/i.test(e.key))type(e.key.toUpperCase());else if(e.key==='Backspace')erase();
  else if(e.key==='Tab'||e.key==='Enter')step(e.shiftKey?-1:1);
  else if(e.key===' ')$('#clue').onclick();
  else if(mv){if(dir!==mv[0]&&p.at[mv[0]][cur])dir=mv[0];else{let i=cur;for(;;){const j=i+mv[1];if(j<0||j>=N*N||(mv[0]==='A'&&(j/N|0)!==(i/N|0)))break;i=j;if(p.sol[i]!=='#'){cur=i;break}}}draw()}
  else return;e.preventDefault()});

fetch('puzzles.json').then(r=>r.json()).then(j=>{P=j.puzzles;library()}).catch(()=>{$('#cards').textContent='Couldn’t load the puzzles. Check your connection and reopen.'});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
