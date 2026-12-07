(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches,FINE=matchMedia('(hover:hover) and (pointer:fine)').matches;
const B=document.body,root=document.documentElement;
$('#year').textContent=new Date().getFullYear();
const clk=$('#clock'),tick=()=>clk.textContent=new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'})+' Chennai';tick();setInterval(tick,3e4);

// split hero lines into letters
let n=0;$$('[data-split]').forEach(el=>{const t=el.textContent;el.textContent='';t.split(' ').forEach((w,k,a)=>{const wd=document.createElement('span');wd.className='wd';wd.setAttribute('aria-hidden','true');[...w].forEach(c=>{const s=document.createElement('span');s.className='ch';s.style.setProperty('--i',n++);s.textContent=c;wd.append(s)});el.append(wd);if(k<a.length-1)el.append(' ')})});
const chs=$$('.ch'),mags=$$('[data-magnet]');let heroIn=false;

// pointer: spotlight, cursor, letter repel, magnetic buttons
let px=innerWidth/2,py=innerHeight/2,rx=px,ry=py;
addEventListener('pointermove',e=>{px=e.clientX;py=e.clientY;root.style.setProperty('--mx',px+'px');root.style.setProperty('--my',py+'px');
 if(!FINE||RM)return;
 if(heroIn)chs.forEach(c=>{const r=c.getBoundingClientRect(),dx=r.left+r.width/2-px,dy=r.top+r.height/2-py,d=Math.hypot(dx,dy)||1,f=Math.max(0,1-d/170);c.style.setProperty('--dx',dx/d*f*20+'px');c.style.setProperty('--dy',dy/d*f*20+'px')});
 mags.forEach(m=>{const r=m.getBoundingClientRect(),dx=px-(r.left+r.width/2),dy=py-(r.top+r.height/2);m.style.translate=Math.hypot(dx,dy)<110?`${dx*.3}px ${dy*.3}px`:''})},{passive:true});
if(FINE){B.classList.add('fine');const dot=$('.dot'),ring=$('.ring'),lab=$('.ring b');
 (function f(){rx+=(px-rx)*.17;ry+=(py-ry)*.17;dot.style.transform=`translate(${px}px,${py}px)`;ring.style.transform=`translate(${rx}px,${ry}px)`;requestAnimationFrame(f)})();
 document.addEventListener('pointerover',e=>{const t=e.target.closest('a,button,[data-cursor]');B.classList.toggle('hov',!!t);const l=t?.dataset.cursor||'';lab.textContent=l;B.classList.toggle('lab',!!l)});
 addEventListener('pointerdown',()=>B.classList.add('dn'));addEventListener('pointerup',()=>B.classList.remove('dn'))}

// scroll progress
const bar=$('.bar i');addEventListener('scroll',()=>{bar.style.transform=`scaleX(${scrollY/(root.scrollHeight-innerHeight||1)})`},{passive:true});

// reveal on scroll
const rv=$$('.reveal');
if(RM||!('IntersectionObserver'in window))rv.forEach(e=>e.classList.add('in'));
else{const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}}),{threshold:.12});rv.forEach(e=>io.observe(e))}

// project filters (counts are computed, so they can't drift)
const rows=$$('.row'),fb=$$('.filters button');
fb.forEach(b=>{const f=b.dataset.f;b.querySelector('i').textContent=String(f==='all'?rows.length:rows.filter(r=>r.dataset.cat===f).length).padStart(2,'0');
 b.addEventListener('click',()=>{fb.forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',x===b)});rows.forEach(r=>{r.hidden=!(f==='all'||r.dataset.cat===f);if(!r.hidden)r.classList.add('in')})})});

// scramble text (anime.js style) for the sky readout
const GL='░▒▓█';
const scramble=(el,txt)=>{if(RM){el.textContent=txt;return}clearInterval(el._t);let i=0;el._t=setInterval(()=>{el.textContent=[...txt].map((c,k)=>k<i||c===' '?c:GL[Math.random()*4|0]).join('');if((i+=2)>txt.length+2){clearInterval(el._t);el.textContent=txt}},22)};

// the commit sky: 53 weeks around a circle, one ring per weekday
const cv=$('#orrery'),g=cv.getContext('2d'),big=$('#o-big'),sub=$('#o-sub');
const S=Date.UTC(2025,11,7),D=864e5,now=Date.now(),TAU=Math.PI*2;
const days=[];for(let w=0;w<53;w++)for(let r=0;r<7;r++){const t=S+(w*7+r)*D;days.push({w,r,c:0,t,f:t>now,iso:new Date(t).toISOString().slice(0,10),fr:(w+r/7)/53})}
// snapshot read from the GitHub graph screenshot: [week, weekday, count]. Replaced by live data when the API answers.
[[32,4,1],[36,3,4],[37,3,4],[38,2,1],[38,6,12],[40,4,1],[41,0,5],[45,1,1],[48,1,1],[48,4,1]].forEach(([w,r,c])=>days[w*7+r].c=c);
const fmt=d=>new Date(d.t).toLocaleDateString('en-GB',{timeZone:'UTC',weekday:'short',day:'numeric',month:'short',year:'numeric'});
const mon=days.filter(d=>new Date(d.t).getUTCDate()===1).map(d=>({d,l:new Date(d.t).toLocaleString('en-GB',{timeZone:'UTC',month:'short'})}));
let A=[],tot=0,W,H,R0,R1,mx=-999,my=-999,hov=null,prog=1,play=0,rip=null,vis=0,raf=0,T0=0,first=1;
const home=()=>{big.textContent=tot;scramble(sub,'contributions in the last 12 months')};
function stats(){const a=days.filter(d=>!d.f);A=a.filter(d=>d.c);tot=a.reduce((s,d)=>s+d.c,0);let s=0,l=0;a.forEach(d=>{s=d.c?s+1:0;l=Math.max(l,s)});
 $('#s-act').textContent=A.length;$('#s-best').textContent=Math.max(0,...a.map(d=>d.c));$('#s-str').textContent=l;if(!play)home()}
function size(){const dp=Math.min(devicePixelRatio||1,2),b=cv.getBoundingClientRect();W=b.width;H=b.height;cv.width=W*dp;cv.height=H*dp;g.setTransform(dp,0,0,dp,0,0);R1=Math.min(W,H)/2-30;R0=R1*.36;
 days.forEach(d=>{const a=d.fr*TAU-Math.PI/2,q=R0+(R1-R0)*d.r/6;d.a=a;d.x=W/2+Math.cos(a)*q;d.y=H/2+Math.sin(a)*q})}
const A2='255,182,39',DU='190,200,255';
function draw(ts){const dt=Math.min((ts-T0)/1e3||0,.05);T0=ts;const cx=W/2,cy=H/2,tm=ts/1e3;
 if(play){prog+=dt/7;if(prog>=1){prog=1;play=0;home()}}
 if(rip){rip.r+=dt*540;if(rip.r>W*1.2)rip=null}
 g.clearRect(0,0,W,H);g.lineWidth=1;g.strokeStyle='rgba(160,175,255,.1)';
 for(let r=0;r<7;r++){g.beginPath();g.arc(cx,cy,R0+(R1-R0)*r/6,0,TAU);g.stroke()}
 g.font='500 10px "DM Mono",monospace';g.textAlign='center';g.textBaseline='middle';g.fillStyle='rgba(190,200,255,.6)';
 mon.forEach(m=>{const a=m.d.a,c=Math.cos(a),s=Math.sin(a);g.fillText(m.l.toUpperCase(),cx+c*(R1+22),cy+s*(R1+22));g.beginPath();g.moveTo(cx+c*(R1+6),cy+s*(R1+6));g.lineTo(cx+c*(R1+12),cy+s*(R1+12));g.stroke()});
 let lit=0,cur=null;
 days.forEach(d=>{if(d.f)return;const on=d.fr<=prog;if(on&&d.c)lit+=d.c;if(on)cur=d;
  let x=d.x,y=d.y,s=1.3,al=on?.3:.1;const dx=x-mx,dy=y-my,m=Math.hypot(dx,dy);
  if(m<120){const k=1-m/120;x+=dx/(m||1)*k*16;y+=dy/(m||1)*k*16;s+=k*2.2;al+=k*.5}
  if(rip){const w=Math.abs(Math.hypot(d.x-rip.x,d.y-rip.y)-rip.r);if(w<46){const k=1-w/46;s+=k*3;al+=k*.7}}
  d.px=x;d.py=y;if(!d.c){g.fillStyle=`rgba(${DU},${Math.min(al,1)})`;g.beginPath();g.arc(x,y,s,0,TAU);g.fill()}});
 g.beginPath();let st=0;A.forEach(d=>{if(d.fr>prog)return;st?g.lineTo(d.px,d.py):g.moveTo(d.px,d.py);st=1});g.strokeStyle='rgba(160,175,255,.4)';g.stroke();
 A.forEach(d=>{if(d.fr>prog)return;const fl=play?Math.max(0,1-(prog-d.fr)*9):0,r=3+Math.sqrt(d.c)*2.6+Math.sin(tm*2+d.w)*.5+fl*5+(hov===d?3:0);
  const gr=g.createRadialGradient(d.px,d.py,0,d.px,d.py,r*4);gr.addColorStop(0,`rgba(${A2},.6)`);gr.addColorStop(1,`rgba(${A2},0)`);
  g.fillStyle=gr;g.beginPath();g.arc(d.px,d.py,r*4,0,TAU);g.fill();g.fillStyle='#ffb627';g.beginPath();g.arc(d.px,d.py,r,0,TAU);g.fill();
  if(fl>0){g.strokeStyle=`rgba(${A2},${fl})`;g.beginPath();g.arc(d.px,d.py,r+(1-fl)*40,0,TAU);g.stroke()}});
 if(play){const a=prog*TAU-Math.PI/2;
  if(g.createConicGradient){const cg=g.createConicGradient(a-.9,cx,cy);cg.addColorStop(0,`rgba(${A2},0)`);cg.addColorStop(.14,`rgba(${A2},.16)`);cg.addColorStop(.1401,`rgba(${A2},0)`);g.fillStyle=cg;g.beginPath();g.arc(cx,cy,R1+10,0,TAU);g.fill()}
  g.strokeStyle=`rgba(${A2},.85)`;g.lineWidth=1.5;g.beginPath();g.moveTo(cx+Math.cos(a)*R0*.7,cy+Math.sin(a)*R0*.7);g.lineTo(cx+Math.cos(a)*(R1+10),cy+Math.sin(a)*(R1+10));g.stroke();
  big.textContent=lit;if(cur&&cur!==play.last){play.last=cur;sub.textContent=fmt(cur)}}
 raf=vis?requestAnimationFrame(draw):0}
function replay(){if(RM){prog=1;return}prog=0;play=1;rip=null}
function show(d){hov=d;if(play)return;if(d){big.textContent=d.c;scramble(sub,fmt(d))}else home()}
function aim(e){const b=cv.getBoundingClientRect();mx=e.clientX-b.left;my=e.clientY-b.top;let best=null,bd=16;days.forEach(d=>{if(d.f||d.px==null)return;const q=Math.hypot(d.px-mx,d.py-my);if(q<bd){bd=q;best=d}});if(best!==hov)show(best)}
cv.addEventListener('pointermove',aim);cv.addEventListener('pointerleave',()=>{mx=my=-999;show(null)});
cv.addEventListener('pointerdown',e=>{aim(e);rip={x:mx,y:my,r:0}});
$('#o-replay').addEventListener('click',replay);
addEventListener('keydown',e=>{if(!vis||/^(A|BUTTON|INPUT)$/.test(e.target.tagName)&&e.key===' ')return;
 if(e.key===' '){e.preventDefault();replay()}
 else if((e.key==='ArrowRight'||e.key==='ArrowLeft')&&A.length){const i=A.indexOf(hov),k=e.key==='ArrowRight'?1:-1;show(A[(i<0?(k>0?0:A.length-1):i+k+A.length)%A.length])}});
new ResizeObserver(size).observe(cv);size();stats();
new IntersectionObserver(([x])=>{vis=x.isIntersecting;if(vis&&!raf)raf=requestAnimationFrame(draw);if(vis&&first){first=0;setTimeout(replay,500)}},{threshold:.3}).observe(cv);
fetch('https://github-contributions-api.jogruber.de/v4/rtsamthomas-ux?y=last',{signal:AbortSignal.timeout(5000)}).then(r=>r.json()).then(j=>{
 const m=new Map((j.contributions||[]).map(x=>[x.date,x.count]));if(![...m.values()].some(v=>v>0))return;
 days.forEach(d=>d.c=m.get(d.iso)||0);stats();$('#o-src').textContent='Live from GitHub'}).catch(()=>{});

// hero letters wait until the hero is on screen
new IntersectionObserver(([x])=>{heroIn=x.isIntersecting;if(heroIn)x.target.classList.add('go')},{threshold:.35}).observe($('.hero'));

// leetcode wall: 89 tiles, one per solved problem (81 easy, 7 medium, 1 hard)
const wall=$('#wall'),tiles=[];
for(let i=0;i<89;i++){const t=document.createElement('i');t.className='t '+(i<81?'e':i<88?'m':'h');t.style.setProperty('--i',i);wall.append(t);tiles.push(t)}
wall.addEventListener('pointermove',e=>{if(RM)return;tiles.forEach(t=>{const r=t.getBoundingClientRect(),d=Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);t.style.scale=1+Math.max(0,1-d/130)*.6})});
wall.addEventListener('pointerleave',()=>tiles.forEach(t=>t.style.scale=''));
wall.addEventListener('pointerdown',e=>{const j=tiles.indexOf(e.target);if(j<0||RM)return;tiles.forEach((t,i)=>setTimeout(()=>{t.classList.add('pop');setTimeout(()=>t.classList.remove('pop'),320)},Math.hypot(i%10-j%10,(i/10|0)-(j/10|0))*70))});
new IntersectionObserver((es,o)=>es.forEach(x=>{if(!x.isIntersecting)return;o.unobserve(x.target);$$('dd[data-n]',x.target).forEach(d=>{const T=+d.dataset.n;if(RM){d.textContent=T;return}let s;requestAnimationFrame(function f(ts){s=s??ts;const k=Math.min((ts-s)/1200,1);d.textContent=Math.round(T*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(f)})})}),{threshold:.4}).observe($('.lstats'));

// scroll-driven intro: scattered points fall into rings, 31 of them light up, then you zoom through
const intro=$('#intro');
if(RM)intro.remove();
else{
 const ic=$('#intro-c'),ig=ic.getContext('2d'),inn=$('#in-n'),msg=$('#in-msg'),pts=[];
 let iw,ih,ip=0,sm=0,iraf=0,stage=-1;
 for(let i=0;i<371;i++){const r=i%7,w=i/7|0;pts.push({r,a:(w+r/7)/53*TAU-Math.PI/2,sx:Math.random(),sy:Math.random(),dl:i/371*.35,z:.4+Math.random()*.6,lit:i%12===0})}
 const isz=()=>{const dp=Math.min(devicePixelRatio||1,2),b=ic.getBoundingClientRect();iw=b.width;ih=b.height;ic.width=iw*dp;ic.height=ih*dp;ig.setTransform(dp,0,0,dp,0,0)};
 const upd=()=>{ip=Math.min(1,Math.max(0,scrollY/(intro.offsetHeight-innerHeight)))};
 const TXT=['Scroll to enter','Scattered ideas fall into place','Every commit lights a star','Entering'];
 function frame(ts){const p=sm,cx=iw/2,cy=ih/2,R=Math.min(iw,ih)*.42,zp=Math.max(0,(p-.78)/.22),zoom=1+zp*zp*14,fade=1-zp,rot=Math.max(0,p-.45)*1.6,lp=Math.min(1,Math.max(0,(p-.45)/.3)),ox=(px-cx)/iw*28,oy=(py-cy)/ih*28,L=[];
  ig.clearRect(0,0,iw,ih);ig.save();ig.globalAlpha=Math.max(0,fade);ig.translate(cx,cy);ig.scale(zoom,zoom);ig.translate(-cx,-cy);
  pts.forEach(o=>{const t=Math.min(1,Math.max(0,(p/.5-o.dl)/.65)),k=1-Math.pow(1-t,3),q=R*(.36+.64*o.r/6),a=o.a+rot,
   x=(o.sx*iw+Math.sin(ts/900*o.z+o.a)*14)*(1-k)+(cx+Math.cos(a)*q)*k+ox*o.z,y=(o.sy*ih+Math.cos(ts/900*o.z+o.a)*14)*(1-k)+(cy+Math.sin(a)*q)*k+oy*o.z;
   if(o.lit&&lp>0){L.push([x,y]);const r=2+lp*5,gr=ig.createRadialGradient(x,y,0,x,y,r*4);gr.addColorStop(0,'rgba(255,182,39,.6)');gr.addColorStop(1,'rgba(255,182,39,0)');ig.fillStyle=gr;ig.beginPath();ig.arc(x,y,r*4,0,TAU);ig.fill();ig.fillStyle='#ffb627';ig.beginPath();ig.arc(x,y,r,0,TAU);ig.fill()}
   else{ig.fillStyle=`rgba(190,200,255,${.2+.45*t})`;ig.beginPath();ig.arc(x,y,1.3,0,TAU);ig.fill()}});
  if(lp>.5){ig.strokeStyle=`rgba(160,175,255,${(lp-.5)*.7})`;ig.beginPath();L.forEach((c,i)=>i?ig.lineTo(c[0],c[1]):ig.moveTo(c[0],c[1]));ig.stroke()}
  ig.restore();inn.parentElement.style.opacity=msg.style.opacity=Math.max(0,fade);inn.textContent=String(Math.round(p*100)).padStart(3,'0');
  const s=p<.08?0:p<.5?1:p<.8?2:3;if(s!==stage){stage=s;scramble(msg,TXT[s])}}
 const loop=ts=>{sm+=(ip-sm)*.12;frame(ts);iraf=scrollY<intro.offsetHeight?requestAnimationFrame(loop):0};
 addEventListener('scroll',()=>{upd();if(!iraf&&scrollY<intro.offsetHeight)iraf=requestAnimationFrame(loop)},{passive:true});
 new ResizeObserver(isz).observe(ic);isz();upd();sm=ip;iraf=requestAnimationFrame(loop)}

// email links: the address is put together here, so it never appears as page text
$$('[data-u]').forEach(a=>a.href='mailto:'+a.dataset.u+'@'+a.dataset.d);

// cursor comet: a star trail, two orbiting satellites (a tiny orrery) and a star burst on click
if(FINE&&!RM){
 const tc=$('.trail'),tg=tc.getContext('2d'),ps=[];let tw,th,ang=0,lx=px,ly=py,sp=0;
 const tsz=()=>{const dp=Math.min(devicePixelRatio||1,2);tw=innerWidth;th=innerHeight;tc.width=tw*dp;tc.height=th*dp;tg.setTransform(dp,0,0,dp,0,0)};tsz();addEventListener('resize',tsz);
 const emit=(n,v,life)=>{for(let i=0;i<n;i++){const a=Math.random()*TAU,s=Math.random()*v;ps.push({x:px,y:py,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:life,m:life,r:1+Math.random()*2.2})}};
 addEventListener('pointerdown',()=>emit(20,6,54));
 (function f(){tg.clearRect(0,0,tw,th);const v=Math.hypot(px-lx,py-ly);lx=px;ly=py;sp+=(Math.min(v,40)-sp)*.15;if(v>1.5)emit(1,.6,28);
  for(let i=ps.length-1;i>=0;i--){const p=ps[i];p.x+=p.vx;p.y+=p.vy;p.vx*=.96;p.vy*=.96;if(--p.l<=0){ps.splice(i,1);continue}const k=p.l/p.m;tg.fillStyle=`rgba(255,182,39,${k})`;tg.beginPath();tg.arc(p.x,p.y,p.r*k+.3,0,TAU);tg.fill()}
  ang+=.04+sp*.012;
  if(!B.classList.contains('lab')){const m=B.classList.contains('hov')?1.7:1;
   [[16,1],[27,-1.4]].forEach(([r,d],i)=>{r*=m;const a=ang*d+i*2;tg.strokeStyle='rgba(160,175,255,.16)';tg.beginPath();tg.arc(px,py,r,0,TAU);tg.stroke();tg.fillStyle=i?'#7b61ff':'#eef0ff';tg.beginPath();tg.arc(px+Math.cos(a)*r,py+Math.sin(a)*r,i?2.4:2,0,TAU);tg.fill()})}
  requestAnimationFrame(f)})()}
})();
