(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches,FINE=matchMedia('(hover:hover) and (pointer:fine)').matches;
const B=document.body,root=document.documentElement,TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
$('#year').textContent=new Date().getFullYear();
const clk=$('#clock'),tick=()=>clk.textContent=new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'})+' Chennai';tick();setInterval(tick,3e4);
// email links: the address is put together here, so it never appears as page text
$$('[data-u]').forEach(a=>a.href='mailto:'+a.dataset.u+'@'+a.dataset.d);

// pointer position, shared by every effect
let px=innerWidth/2,py=innerHeight/2,aimed=false,lensOn=1,overText=false;
// over a paragraph or heading the code glow turns down, so it never fights the words you are reading.
// Checked a few times a second from the render loop, so it also updates while the page scrolls under a still mouse.
const textUnder=()=>{const el=document.elementFromPoint(px,py);if(!el||el===document.documentElement||el===B)return false;
 return !!el.closest('p,h1,h2,h3,dl,li,figcaption,aside')||[...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())};
addEventListener('pointermove',e=>{px=e.clientX;py=e.clientY;if(e.pointerType!=='touch')aimed=true},{passive:true});

/* =========================================================
   0. Sound. Every sound is synthesized live with the Web Audio API: there are no audio files to download.
      All pitched sounds come from one scale (A minor pentatonic), so anything that plays at the same time
      still sounds in tune. Sound is ON by default, but the browser only allows it to start after your
      first click, tap or key press. The header toggle turns it off (remembered), and it pauses in hidden tabs.
      Sounds:
        - a very quiet low drone that opens up while you scroll (and rises through the intro),
        - soft ticks on hover, a wooden "tock" on click,
        - glassy tinkles from the cursor's sparkle tail, a chime when a click bursts sparkles,
        - typing clicks, whooshes and a chord in the intro,
        - a soft swish when the route camera reaches a new panel,
        - marimba notes on the LeetCode wall, sonar pings and star plinks in the commit sky,
        - a bell and a whoosh when you fly to a planet, and a reverse whoosh when you leave.
   ========================================================= */
const SFX=(()=>{
 const AC=window.AudioContext||window.webkitAudioContext,btn=$('.snd'),noop=()=>{};
 const api={pt:'',boot:noop,off:noop,hover:noop,click:noop,sparkle:noop,key:noop,whoosh:noop,chord:noop,swell:noop,pass:noop,tile:noop,wave:noop,ping:noop,star:noop,fly:noop,back:noop,drive:noop};
 if(!AC){btn&&btn.remove();return api}
 // storage can be blocked (private modes, sandboxed frames), so every access is guarded
 const store={get(){try{return localStorage.getItem('sound')}catch(_){return null}},set(v){try{localStorage.setItem('sound',v)}catch(_){}}};
 // sound is ON by default; only an explicit 'off' from the toggle is remembered
 const saved=store.get();let want=saved!=='0';
 let ctx=null,out,verb,dly,noise,drF,drG,live=false,last={};
 const VOL=5,   // master volume, raised for a fuller mix; the soft-clipper below keeps peaks safe
 PENT=[0,3,5,7,10],note=(i,oct)=>{const o=Math.floor(i/5);return 440*Math.pow(2,(PENT[((i%5)+5)%5]+12*(o+oct-4))/12)};
 const gate=(k,ms)=>{const t=performance.now();if(t-(last[k]||0)<ms)return false;last[k]=t;return true};
 function init(){
  ctx=new AC();// a gentle tanh soft-clipper instead of a compressor: quiet sounds pass unchanged, and the rare loud peak is
  // rounded off instead of clipping (a compressor here would add its own automatic make-up gain)
  const comp=ctx.createWaveShaper(),cv=new Float32Array(2049);for(let i=0;i<2049;i++){const x=i/1024-1;cv[i]=Math.tanh(x*1.4)/Math.tanh(1.4)}comp.curve=cv;comp.connect(ctx.destination);
  out=ctx.createGain();out.gain.value=0;out.connect(comp);
  // a little room: a generated stereo impulse that decays over 2.4s
  verb=ctx.createConvolver();const L=ctx.sampleRate*2.4|0,ir=ctx.createBuffer(2,L,ctx.sampleRate);
  for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<L;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/L,3.2)}
  verb.buffer=ir;const vg=ctx.createGain();vg.gain.value=.5;verb.connect(vg).connect(out);
  // an echo for the sonar
  dly=ctx.createDelay(1);dly.delayTime.value=.32;const fb=ctx.createGain();fb.gain.value=.38;const dlp=ctx.createBiquadFilter();dlp.frequency.value=2400;
  dly.connect(dlp).connect(fb).connect(dly);dlp.connect(out);dlp.connect(verb);
  noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const nd=noise.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
  // the drone: two detuned saws an octave and a fifth apart under a slowly breathing low-pass filter
  drF=ctx.createBiquadFilter();drF.type='lowpass';drF.frequency.value=260;drF.Q.value=6;drG=ctx.createGain();drG.gain.value=0;drF.connect(drG).connect(out);drG.connect(verb);
  [[55,-6],[55,7],[82.41,0],[110,3]].forEach(([f,dt])=>{const o=ctx.createOscillator();o.type='sawtooth';o.frequency.value=f;o.detune.value=dt;const g=ctx.createGain();g.gain.value=.25;o.connect(g).connect(drF);o.start()});
  const lfo=ctx.createOscillator(),lg=ctx.createGain();lfo.frequency.value=.07;lg.gain.value=90;lfo.connect(lg).connect(drF.frequency);lfo.start();
  document.addEventListener('visibilitychange',()=>{if(!ctx)return;document.hidden?ctx.suspend():live&&ctx.resume()});
 }
 // the toggle shows what you chose (want), even before the browser has let the audio start
 const show=()=>{if(!btn)return;btn.setAttribute('aria-pressed',want);btn.classList.toggle('on',want);btn.title=want?(live?'Sound on':'Sound on: click anywhere to start'):'Sound off'};
 function setLive(on){live=on;show();if(!ctx)return;const t=ctx.currentTime;
  out.gain.cancelScheduledValues(t);out.gain.setTargetAtTime(on?VOL:0,t,on?.4:.08);drG.gain.setTargetAtTime(on?.018:0,t,on?2:.1);
  if(on)ctx.resume();else setTimeout(()=>!live&&ctx.suspend(),400)}
 function start(){if(!want)return;if(!ctx)init();setLive(true)}
 // the first click, tap or key press is what lets the browser play sound
 // it keeps listening until the audio is really running, then lets go
 const EV=['pointerdown','keydown','touchend','click'];
 const first=e=>{if(e.target.closest&&e.target.closest('.snd,[data-nosound]'))return;if(ctx&&ctx.state==='running'&&live){EV.forEach(k=>removeEventListener(k,first,true));return}start()};
 EV.forEach(k=>addEventListener(k,first,true));
 // if sound is on but hasn't started yet, pressing the toggle starts it instead of turning it off
 btn&&btn.addEventListener('click',e=>{e.stopPropagation();if(want&&!(live&&ctx&&ctx.state==='running')){start();api.chord(.6);return}
  want=!want;store.set(want?'1':'0');if(want){start();api.chord(.6)}else setLive(false)});
 show();
 // phones: the header is full, so the toggle moves out to float in a corner
 if(btn){const mq=matchMedia('(max-width:620px)'),home=btn.parentNode,place=()=>mq.matches?B.append(btn):home.prepend(btn);place();mq.addEventListener?.('change',place)}
 const ok=()=>live&&ctx&&ctx.state==='running';
 // building blocks
 const pan=x=>{const p=ctx.createStereoPanner?ctx.createStereoPanner():null;if(p)p.pan.value=clamp((x/innerWidth)*2-1,-1,1)*.7;return p};
 function tone(f,{type='sine',a=.004,d=.2,g=.05,wet=.3,at=0,x=null,slide=0,echo=0}={}){const t=ctx.currentTime+at,o=ctx.createOscillator(),v=ctx.createGain();
  o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,f*slide),t+d);
  v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+a);v.gain.exponentialRampToValueAtTime(.0001,t+a+d);
  let n=o.connect(v);const p=x!=null&&pan(x);if(p)n=n.connect(p);n.connect(out);if(wet){const s=ctx.createGain();s.gain.value=wet;n.connect(s).connect(verb)}
  if(echo){const s=ctx.createGain();s.gain.value=echo;n.connect(s).connect(dly)}o.start(t);o.stop(t+a+d+.05)}
 function hiss({f0=400,f1=2400,q=1.2,d=.6,g=.06,at=0,type='bandpass',wet=.4}={}){const t=ctx.currentTime+at,s=ctx.createBufferSource(),bf=ctx.createBiquadFilter(),v=ctx.createGain();
  s.buffer=noise;s.loop=true;bf.type=type;bf.Q.value=q;bf.frequency.setValueAtTime(f0,t);bf.frequency.exponentialRampToValueAtTime(f1,t+d);
  v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+d*.35);v.gain.exponentialRampToValueAtTime(.0001,t+d);
  s.connect(bf).connect(v).connect(out);if(wet){const w=ctx.createGain();w.gain.value=wet;v.connect(w).connect(verb)}s.start(t);s.stop(t+d+.05)}
 const bell=(f,g=.05,at=0)=>{tone(f,{g,d:1.2,wet:.6,at});tone(f*2.76,{g:g*.35,d:.5,wet:.6,at});tone(f*5.4,{g:g*.12,d:.25,wet:.6,at})};
 Object.assign(api,{
  hover(x){if(!ok()||!gate('h',45))return;tone(note(Math.random()*5|0,6),{g:.022,d:.06,wet:.25,x})},
  click(x,empty){if(!ok())return;tone(180,{type:'triangle',g:.11,d:.09,slide:.5,wet:.1,x});hiss({f0:3000,f1:3000,q:.8,d:.03,g:.05,wet:0});
   if(empty)[0,2,4].forEach((k,i)=>tone(note(k+Math.random()*2|0,6),{g:.025,d:.45,wet:.7,at:.03+i*.045,x}))},
  sparkle(v,x){if(!ok()||!gate('s',70)||Math.random()>Math.min(1,v/18))return;tone(note(Math.random()*10|0,6),{g:.008+Math.min(v,40)*.0003,d:.14,wet:.85,x})},
  key(){if(!ok()||!gate('k',28))return;hiss({f0:2600+Math.random()*900,f1:2000,q:4,d:.035,g:.07,wet:.1});tone(note(Math.random()*5|0,5),{type:'square',g:.006,d:.03,wet:0})},
  whoosh(up=true,d=.9,g=.07){if(!ok())return;hiss(up?{f0:250,f1:3200,d,g}:{f0:3200,f1:220,d,g})},
  chord(g=1){if(!ok())return;[0,4,7,9].forEach((k,i)=>tone(note(k,3),{type:'triangle',a:.25,d:1.8,g:.035*g,wet:.8,at:i*.06}))},
  swell(){if(!ok())return;[2,7].forEach((k,i)=>tone(note(k,3),{type:'sine',a:.6,d:1.6,g:.03,wet:.9,at:i*.1}))},
  pass(){if(!ok()||!gate('p',300))return;hiss({f0:600,f1:1800,q:.7,d:.55,g:.035});tone(note(0,2),{type:'sine',g:.06,d:.35,wet:.3})},
  tile(i,x){if(!ok()||!gate('t',55))return;const r=i/10|0,c=i%10;tone(note(c+(8-r),4),{g:.04,d:.22,wet:.35,x});tone(note(c+(8-r),4)*4,{g:.008,d:.05,wet:0,x})},
  wave(j){if(!ok())return;for(let s=0;s<7;s++)tone(note((j%10)+s,4),{g:.035*(1-s/9),d:.3,wet:.5,at:s*.07})},
  ping(x){if(!ok())return;tone(1318.5,{g:.05,d:.9,wet:.5,echo:.6,x});tone(659.25,{g:.02,d:.4,wet:.3,x})},
  star(c){if(!ok()||!gate('st',70))return;tone(note(5+Math.min(c,9),4),{g:.012+Math.min(c,8)*.002,d:.12,wet:.6})},
  fly(i){if(!ok())return;hiss({f0:200,f1:2600,d:.8,g:.06});bell(note(i,4),.045,.35)},
  back(){if(!ok())return;hiss({f0:2600,f1:200,d:.6,g:.045})},
  // the loader's start button: switch sound on, then a rising whoosh and a chord as the aperture opens
  boot(){want=true;store.set('1');start();const go=()=>{api.whoosh(true,1.5,.08);api.chord(1.2);tone(note(0,2),{type:'sine',g:.12,d:1.2,wet:.5,slide:.5})};ctx.state==='running'?go():ctx.resume().then(go)},
  off(){want=false;store.set('0');setLive(false)},
  // 0..1: how open the drone filter is. Driven by scroll speed and by the intro
  drive(k){if(!ctx||!live)return;drF.frequency.setTargetAtTime(240+k*1500,ctx.currentTime,.25)}});
 // hover and click sounds for everything you can interact with
 let hov=null;
 // Touch screens: every scroll starts with a finger landing on the glass, so touches make no sound by themselves.
 // Only a real tap (the browser's 'click', which a scroll never produces) on a button, link or planet plays a tock.
 // and the pointer coming back into the window is silent too: the first hover after re-entering makes no tick
 let away=false;addEventListener('mouseout',e=>{if(!e.relatedTarget)away=true});
 document.addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;const el=e.target.closest&&e.target.closest('a,button,.pl,.chips li,[data-cursor]');if(away){away=false;hov=el;return}if(el===hov)return;hov=el;if(el&&!el.matches('.t'))api.hover(e.clientX)},{passive:true});
 addEventListener('pointerdown',e=>{api.pt=e.pointerType;if(e.pointerType==='touch'||e.target.closest('.snd,#wall,.pl,#sky canvas,[data-nosound],#ld-enter'))return;api.click(e.clientX,!e.target.closest('a,button,[data-cursor]'))},{capture:true,passive:true});
 addEventListener('click',e=>{if(api.pt!=='touch'||e.target.closest('.snd,#wall,.pl,#sky canvas,[data-nosound],#ld-enter'))return;if(e.target.closest('a,button,[data-cursor]'))api.click(e.clientX,false)},{passive:true});
 // scroll speed opens the drone filter a little
 let sy=scrollY,sv=0;(function f(){const d=Math.abs(scrollY-sy);sy=scrollY;sv=sv*.9+d*.1;if(live&&!B.classList.contains('in-intro'))api.drive(Math.min(1,sv/60));requestAnimationFrame(f)})();
 return api;
})();

/* =========================================================
   1. Code background. A WebGL shader turns the screen into a grid of characters:
      - slow warped noise decides each cell's glyph, from "." up to "{" (an ASCII-art field),
      - some columns carry falling streams of 0s and 1s,
      - around the cursor, a soft glow reveals real lines of this site's own source code,
        and the spots the cursor just passed keep glowing for about a second as a fading trail,
      - every click sends a ripple through the grid.
   ========================================================= */
let clickX=-1e4,clickY=-1e4,clickT=-100;
const fluidReady=(()=>{
 const cv=$('#fluid'),gl=cv.getContext('webgl',{antialias:false,alpha:false});
 if(!gl){cv.remove();return Promise.resolve()}
 const MONO='ui-monospace,"SF Mono",Menlo,Consolas,"Liberation Mono",monospace';
 // glyph atlas: 16 glyphs side by side, ordered from empty to dense; 0 and 1 sit at slots 10 and 11
 const RAMP=' .:-=+;/<{01*#%@',G=64,at=document.createElement('canvas');at.width=G*16;at.height=G;
 const ag=at.getContext('2d');ag.fillStyle='#fff';ag.textAlign='center';ag.textBaseline='middle';ag.font=`600 ${G*.8}px ${MONO}`;
 [...RAMP].forEach((c,i)=>ag.fillText(c,i*G+G/2,G/2+2));
 // the code the lens reveals: real lines from this file
 const CODE=['const RM=matchMedia("(prefers-reduced-motion: reduce)").matches;','function layout(){ rOn=!RM&&innerWidth>=900;','  const total=n*DW+(n-1)*TR;','  route.style.height=total+RH+"px";','}','const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;','for(let w=0;w<53;w++) for(let r=0;r<7;r++){','  days.push({ w, r, c:0, t:S+(w*7+r)*D });','}','fetch("github-contributions-api/v4/rtsamthomas-ux")','  .then(r=>r.json()).then(j=>stats(j));','const REPOS=[ "ras-vitc-ai", "ras-web", "Clean-Grid" ];','camX=lerp(camX,tX,.07); zoom=lerp(zoom,tZ,.07);','// every commit becomes a star','if(rain>.04) idx=10.+bit;','while(curious){ learn(); build(); ship(); }','gl_FragColor=vec4(col,1.);','def two_sum(nums, target):','    seen = {}','    for i, n in enumerate(nums):','        if target - n in seen: return [seen[target-n], i]','        seen[n] = i','SELECT name FROM parts WHERE price < 500;','git commit -m "first commit"'];
 const ct=document.createElement('canvas');ct.width=ct.height=1024;const cg=ct.getContext('2d');cg.fillStyle='#fff';cg.font=`500 17px ${MONO}`;cg.textBaseline='top';
 // fill every row edge to edge (lines joined with gaps), so wherever the pointer goes there is code underneath
 for(let y=6,i=0;y<1024;y+=25,i++){let x=-((i*137)%300),k=i;while(x<1024){const t=CODE[k%CODE.length];cg.fillText(t,x,y);x+=cg.measureText(t).width+34;k+=7}}
 const VS='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
 const FS=`precision mediump float;
uniform vec2 R,M,K;uniform float T,S,KT,C,D,LS;uniform sampler2D A,X;uniform vec3 P[12];
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<3;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
void main(){
 vec2 fc=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);
 vec2 sc=fc+vec2(0.,S),cell=floor(sc/C),f=fract(sc/C);
 vec2 cc=(cell+.5)*C-vec2(0.,S);
 vec2 p=cc/R.y*2.4;
 vec2 q=vec2(fbm(p+T*.04),fbm(p+vec2(5.2,1.3)-T*.03));
 float v=fbm(p*1.2+2.6*q+T*.02);
 float rows=R.y/C,sp=.5+h(vec2(cell.x,3.))*1.6;
 float head=fract(T*sp*.06+h(vec2(cell.x,7.)))*(rows+40.)-20.;
 float dd=head-cc.y/C;
 float rain=(dd>0.&&dd<14.)?exp(-dd/3.5)*step(.76,h(vec2(cell.x,11.))):0.;
 float dm=length(cc-M),dp2=length(fc-M),lens=0.;
 // the reveal: a soft glow of code around the pointer. P[0] is the pointer itself, P[1..11] are the places it
 // just passed, each with a strength that fades to 0 over about a second, so the code lingers behind the cursor
 // and dies away. Each point adds a smooth gaussian falloff: strongest at the centre, gone at the edge.
 float rr=150.*D;
 for(int i=0;i<12;i++){vec3 q=P[i];if(q.z<=0.)continue;float r=rr*(.45+.55*q.z);vec2 d=(fc-q.xy)/r;lens=max(lens,q.z*exp(-dot(d,d)*2.6));}
 lens*=LS;
 float age=T-KT,wd=length(cc-K)-age*C*38.;
 float wave=exp(-wd*wd/(C*C*6.))*exp(-age*1.4)*step(0.,age);
 float near=exp(-dm*dm/(C*C*400.));
 float lvl=clamp(v*1.5-.32+wave*.7+near*.25,0.,1.);
 float idx=floor(lvl*9.99);
 if(rain>.05)idx=10.+step(.5,h(cell+floor(T*7.)));
 if(wave>.35)idx=10.+step(.5,h(cell+floor(T*20.)));
 float g=texture2D(A,vec2((idx+f.x)/16.,f.y)).r;
 vec3 ink=vec3(.043,.063,.149),uv=vec3(.48,.38,1.),pa=vec3(.93,.94,1.),am=vec3(1.,.71,.15),cg=vec3(.18,.83,.66);
 vec3 base=mix(ink,vec3(.075,.085,.23),smoothstep(.2,.9,v));
 vec3 gc=mix(uv*.42,pa*.3,lvl)*(.16+.3*lvl);
 if(rain>.05)gc=mix(pa*.5,cg,smoothstep(.6,1.,rain))*(.14+rain*.5);   // falling code is green, like all code on the site
 gc+=am*wave*.55+cg*near*.06;   // amber is kept for things you do: the cursor and the click ripple
 vec3 col=base+gc*g;
 vec2 xuv=(fc/D+vec2(0.,S/D*.6-T*7.))/1024.;   // code drifts slowly upward and never leaves gaps
 float xg=texture2D(X,xuv).r;
 // revealed code in a green gradient (mint at the top of the screen to lime at the bottom, shifting slowly),
 // which keeps it clearly apart from the amber and white cursor
 vec3 gA=vec3(.18,.83,.66),gB=vec3(.62,.95,.5),gr=mix(gA,gB,clamp(fc.y/R.y+.25*sin(T*.4+fc.x/R.x*3.),0.,1.));
 col=mix(col,base*.65+gr*xg*(.3+.85*lens),smoothstep(0.,.85,lens)*.95);
 // a small dark pocket right under the pointer, so the cursor always sits in front of the code and never blends in
 col*=mix(1.,smoothstep(7.*D,19.*D,length(fc-M)),.8*LS);
 col*=1.-.35*dot((fc/R-.5)*1.3,(fc/R-.5)*1.3);
 gl_FragColor=vec4(col,1.);}`;
 const sh=(t,src)=>{const s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);return s};
 const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);
 if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){cv.remove();return Promise.resolve()}
 gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const al=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(al);gl.vertexAttribPointer(al,2,gl.FLOAT,false,0,0);
 const tex=(img,unit,rep)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
  const w=rep?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,w);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,w);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)};
 tex(at,0,false);tex(ct,1,true);
 const U={};['R','M','K','T','S','KT','C','D','A','X','LS'].forEach(k=>U[k]=gl.getUniformLocation(pr,k));U.P=gl.getUniformLocation(pr,'P');
 gl.uniform1i(U.A,0);gl.uniform1i(U.X,1);
 let dp=1,mx=-1e4,my=-1e4,ls=0,lt=0,fn=0;const trail=[],PA=new Float32Array(36);
 const size=()=>{dp=Math.min(devicePixelRatio||1,1.5);cv.width=Math.round(innerWidth*dp);cv.height=Math.round(innerHeight*dp);gl.viewport(0,0,cv.width,cv.height)};
 size();addEventListener('resize',size);
 const frame=ts=>{const t=ts/1e3,dt=Math.min(.05,t-lt||0);lt=t;
  if(aimed){if(mx<-1e3){mx=px;my=py}mx+=(px-mx)*.3;my+=(py-my)*.3;
   // drop a trail point every 24px of movement; each one fades out over ~1.1s
   const l=trail[0];if(!l||Math.hypot(mx-l.x,my-l.y)>24)trail.unshift({x:mx,y:my,z:.85});if(trail.length>11)trail.pop()}
  for(let i=trail.length-1;i>=0;i--){trail[i].z-=dt*.8;if(trail[i].z<=0)trail.splice(i,1)}
  PA.fill(0);if(aimed){PA[0]=mx*dp;PA[1]=my*dp;PA[2]=1}trail.forEach((q,i)=>{PA[3+i*3]=q.x*dp;PA[4+i*3]=q.y*dp;PA[5+i*3]=q.z});gl.uniform3fv(U.P,PA);
  gl.uniform2f(U.R,cv.width,cv.height);gl.uniform2f(U.M,mx*dp,my*dp);gl.uniform2f(U.K,clickX*dp,clickY*dp);
  gl.uniform1f(U.T,t);gl.uniform1f(U.KT,clickT);gl.uniform1f(U.S,scrollY*dp*.35);gl.uniform1f(U.C,Math.round((innerWidth<700?12:14)*dp));gl.uniform1f(U.D,dp);if(aimed&&(++fn&7)===0)overText=textUnder();const want=B.classList.contains('in-intro')?0:lensOn*(overText?.55:1);ls+=(want-ls)*.12;gl.uniform1f(U.LS,ls);
  gl.drawArrays(gl.TRIANGLES,0,3)};
 if(RM){frame(0);addEventListener('scroll',()=>frame(0),{passive:true});return Promise.resolve()}
 const loop=ts=>{if(!document.hidden)frame(ts);requestAnimationFrame(loop)};requestAnimationFrame(loop);
 addEventListener('pointerdown',e=>{clickX=e.clientX;clickY=e.clientY;clickT=performance.now()/1e3});
 return new Promise(r=>requestAnimationFrame(()=>r()));
})();

/* =========================================================
   2. Cursor: a targeting reticle.
      At rest four brackets turn slowly around a dot and show live x/y coordinates.
      Over anything clickable they snap square around it, turn amber and show a label.
      Over text they fold into a reading bar. Moving leaves a trail of 0s and 1s;
      a click pulses the brackets and ripples the code background.
   ========================================================= */
const cursor=(()=>{
 if(!FINE)return{dir(){}};
 B.classList.add('fine');
 const box=$('.c-box'),tag=$('.c-tag'),dot=$('.c-dot'),xy=$('.c-xy');
 let bx=px,by=py,bw=18,bh=18,rot=0,target=null,txt=false,dirTxt='';
 const small=t=>{const r=t.getBoundingClientRect();return r.width<460&&r.height<170};
 const label=()=>target?(target.dataset.cursor||(target.tagName==='A'&&target.target==='_blank'?'open':'click')):dirTxt;
 const sync=()=>{const l=label();tag.textContent=l;tag.classList.toggle('on',!!l);box.classList.toggle('lock',!!target);box.classList.toggle('text',!target&&txt&&!dirTxt);
  xy.classList.toggle('off',!!target||txt);lensOn=target||txt?0:1};
 document.addEventListener('pointerover',e=>{target=e.target.closest('a,button,[data-cursor]')||null;txt=!!e.target.closest('p,li,dd,h1,h2,h3,small');sync()});
 document.addEventListener('pointerleave',()=>B.classList.add('cur-off'));document.addEventListener('pointerenter',()=>B.classList.remove('cur-off'));
 addEventListener('pointerdown',()=>{box.classList.add('pulse');setTimeout(()=>box.classList.remove('pulse'),220)});
 const pad=v=>String(Math.round(v)).padStart(4,'0');
 (function f(){let tx=px,ty=py,tw=18,th=18;
  if(target&&target.isConnected){if(small(target)){const r=target.getBoundingClientRect();tx=r.left+r.width/2;ty=r.top+r.height/2;tw=r.width+10;th=r.height+8}else{tw=40;th=40}}
  else if(dirTxt){tw=34;th=34}else if(txt){tw=3;th=20}
  const k=target?.28:.24;bx+=(tx-bx)*k;by+=(ty-by)*k;bw+=(tw-bw)*.22;bh+=(th-bh)*.22;
  if(target||txt)rot+=(Math.round(rot/90)*90-rot)*.2;else rot+=RM?0:.8;
  box.style.width=bw+'px';box.style.height=bh+'px';
  box.style.transform=`translate(${bx-bw/2}px,${by-bh/2}px) rotate(${rot}deg)`;
  dot.style.transform=`translate(${px}px,${py}px)`;
  tag.style.transform=`translate(${bx-bw/2}px,${by-bh/2-18}px)`;
  xy.style.transform=`translate(${bx+bw/2+6}px,${by+bh/2-1}px)`;xy.textContent=`x${pad(px)} y${pad(py)}`;
  requestAnimationFrame(f)})();
 // magnetic pull, and the button fill grows from where the pointer came in
 const mags=$$('[data-magnet]');
 addEventListener('pointermove',()=>{if(RM)return;mags.forEach(m=>{const r=m.getBoundingClientRect(),dx=px-(r.left+r.width/2),dy=py-(r.top+r.height/2),near=Math.hypot(dx,dy)<Math.max(r.width,r.height)*.5+50;m.style.translate=near?`${dx*.25}px ${dy*.3}px`:''})},{passive:true});
 document.addEventListener('pointerover',e=>{const b=e.target.closest('.btn');if(!b)return;const r=b.getBoundingClientRect();b.style.setProperty('--x',e.clientX-r.left+'px');b.style.setProperty('--y',e.clientY-r.top+'px')});
 // stardust tail: a short glowing comet streak that tapers away behind the pointer, shedding tiny four-point
 // sparkles that twinkle, drift and burn out. Faster movement sheds more; at rest the cursor shimmers now and then.
 // Mostly warm white and amber like the cursor, with the odd mint spark that echoes the green code.
 if(!RM){const tc=$('.trail'),tg=tc.getContext('2d'),sp=[],path=[];let tw,th,lx=px,ly=py,acc=0,idle=0;
  const tsz=()=>{const dp=Math.min(devicePixelRatio||1,2);tw=innerWidth;th=innerHeight;tc.width=tw*dp;tc.height=th*dp;tg.setTransform(dp,0,0,dp,0,0)};tsz();addEventListener('resize',tsz);
  const COLS=['255,246,224','255,246,224','255,196,92','255,182,39','110,235,200'];
  const spark=(x,y,vx,vy,big)=>sp.push({x,y,vx,vy,l:0,m:38+Math.random()*40,s:(big?3.8:2)+Math.random()*(big?2.6:2.2),
   ph:Math.random()*TAU,fr:.25+Math.random()*.35,r:Math.random()*TAU,c:COLS[Math.random()*COLS.length|0]});
  // a four-point sparkle: tips at 90 degree steps, edges pulled in toward the centre so the points look sharp
  const star=(x,y,s,r)=>{const q=s*.22;tg.beginPath();tg.moveTo(x+Math.cos(r)*s,y+Math.sin(r)*s);
   for(let k=0;k<4;k++){const ac=r+k*TAU/4+TAU/8,at=r+(k+1)*TAU/4;tg.quadraticCurveTo(x+Math.cos(ac)*q,y+Math.sin(ac)*q,x+Math.cos(at)*s,y+Math.sin(at)*s)}tg.fill()};
  addEventListener('pointerdown',()=>{for(let i=0;i<16;i++){const a=i/16*TAU+Math.random()*.3,v=1.5+Math.random()*2.6;spark(px,py,Math.cos(a)*v,Math.sin(a)*v,i%2===0)}});
  (function f(){tg.clearRect(0,0,tw,th);tg.globalCompositeOperation='lighter';
   const dx=px-lx,dy=py-ly;let v=Math.hypot(dx,dy);lx=px;ly=py;
   // a jump this big means the pointer left the window and came back (or a finger landed somewhere new):
   // no streak across the screen, no sparkles and no sound
   if(v>140){path.length=0;acc=0;v=0}
   path.unshift({x:px,y:py});if(path.length>14)path.pop();
   // comet streak: tapered segments, bright at the head
   if(v>.5||path.some(p=>p.x!==px||p.y!==py))for(let i=1;i<path.length;i++){const k=1-i/path.length;
    tg.strokeStyle=`rgba(255,${190+k*50|0},${90+k*130|0},${k*k*.55})`;tg.lineWidth=k*3.2;tg.lineCap='round';
    tg.beginPath();tg.moveTo(path[i-1].x,path[i-1].y);tg.lineTo(path[i].x,path[i].y);tg.stroke()}
   // shed sparkles along the way
   if(v>2&&aimed&&SFX.pt!=='touch')SFX.sparkle(v,px);acc+=v;while(acc>7){acc-=7;const t=Math.random();spark(px-dx*t+(Math.random()-.5)*8,py-dy*t+(Math.random()-.5)*8,-dx*.04+(Math.random()-.5)*.7,-dy*.04+(Math.random()-.5)*.7+.15,Math.random()<.18)}
   if(v<.5&&aimed&&++idle%22===0){const a=Math.random()*TAU,r=8+Math.random()*10;spark(px+Math.cos(a)*r,py+Math.sin(a)*r,0,-.15,false)}
   if(sp.length>140)sp.splice(0,sp.length-140);
   for(let i=sp.length-1;i>=0;i--){const p=sp[i];if(++p.l>p.m){sp.splice(i,1);continue}
    p.x+=p.vx;p.y+=p.vy;p.vx*=.95;p.vy=p.vy*.95+.012;p.r+=.03;
    const life=1-p.l/p.m,tw2=.55+.45*Math.sin(p.ph+p.l*p.fr),s=p.s*tw2*(.4+.6*life),al=life*(.35+.65*tw2);
    tg.fillStyle=`rgba(${p.c},${al*.18})`;tg.beginPath();tg.arc(p.x,p.y,s*1.6,0,TAU);tg.fill();
    tg.fillStyle=`rgba(${p.c},${al})`;star(p.x,p.y,s*1.4,p.r)}
   tg.globalCompositeOperation='source-over';requestAnimationFrame(f)})()}
 return{dir(t){if(t===dirTxt)return;dirTxt=t;sync()}};
})();

/* =========================================================
   3. Hero name drawn in particles. They burst from the centre when the hero first appears, settle into the letters,
      dodge the cursor, and drift apart into the sky as you scroll away.
   ========================================================= */
const hero=$('.hero'),nameC=$('#name-c');
const particles=(()=>{
 const ctx=nameC.getContext&&nameC.getContext('2d');
 if(RM||!ctx){root.classList.add('no-particles');return{burst(){}}}
 let W,H,dp,P=[],run=false,raf=0,ready=false,dotS=2;
 function build(){
  const b=nameC.getBoundingClientRect();W=b.width;H=b.height;dp=Math.min(devicePixelRatio||1,2);nameC.width=W*dp;nameC.height=H*dp;ctx.setTransform(dp,0,0,dp,0,0);
  const o=document.createElement('canvas'),og=o.getContext('2d');o.width=Math.ceil(W);o.height=Math.ceil(H);
  const font=s=>{og.font=`800 ${s}px Anybody`;if('fontStretch'in og)og.fontStretch='expanded'};font(100);const w100=og.measureText('SAM THOMAS').width;const fs=Math.min(H*1.15,100*W*.985/w100);
  font(fs);og.fillStyle='#fff';og.textBaseline='alphabetic';og.fillText('SAM THOMAS',2,H*.5+fs*.36);
  const d=og.getImageData(0,0,o.width,o.height).data,T=[];let step=Math.max(2,Math.round(fs/40));dotS=Math.max(1.4,step*.62);
  for(let y=0;y<o.height;y+=step)for(let x=0;x<o.width;x+=step)if(d[(y*o.width+x)*4+3]>140)T.push([x,y]);
  // keep the count sensible on huge screens
  while(T.length>5200){T.splice(0,T.length,...T.filter((_,i)=>i%2===0))}
  const old=P;P=T.map(([x,y],i)=>{const p=old[i]||{x:Math.random()*W,y:Math.random()*H,vx:0,vy:0,a:Math.random()*TAU,am:Math.random()<.07,sz:.9+Math.random()*.9};p.tx=x;p.ty=y;return p});
  ready=true}
 function draw(){const b=nameC.getBoundingClientRect(),mx=px-b.left,my=py-b.top,sc=clamp((scrollY-hero.offsetTop)/(hero.offsetHeight*.75),0,1),t=performance.now()/1e3;
  ctx.clearRect(0,0,W,H);
  for(const p of P){
   const tx=p.tx+Math.cos(p.a)*sc*420,ty=p.ty+Math.sin(p.a)*sc*260-sc*120;
   p.vx+=(tx-p.x)*.045;p.vy+=(ty-p.y)*.045;
   const dx=p.x-mx,dy=p.y-my,dd=dx*dx+dy*dy;if(aimed&&dd<8100){const k=(1-Math.sqrt(dd)/90)*2.6;const l=Math.sqrt(dd)||1;p.vx+=dx/l*k;p.vy+=dy/l*k}
   p.vx*=.84;p.vy*=.84;p.x+=p.vx;p.y+=p.vy;
   const tw=.75+.25*Math.sin(t*2+p.a*3);
   ctx.fillStyle=p.am?`rgba(255,182,39,${(1-sc*.85)*tw})`:`rgba(238,240,255,${(1-sc*.85)*tw})`;
   ctx.fillRect(p.x,p.y,p.sz*dotS,p.sz*dotS)}
  raf=run?requestAnimationFrame(draw):0}
 new IntersectionObserver(([x])=>{run=x.isIntersecting;if(run&&ready&&!raf)raf=requestAnimationFrame(draw)}).observe(nameC);
 new ResizeObserver(()=>{if(ready)build()}).observe(nameC);
 return{burst(){build();const b=nameC.getBoundingClientRect(),cx=innerWidth/2-b.left,cy=innerHeight/2-b.top;
  P.forEach(p=>{const a=Math.random()*TAU,s=Math.random()*24;p.x=cx+Math.cos(a)*8;p.y=cy+Math.sin(a)*8;p.vx=Math.cos(a)*s;p.vy=Math.sin(a)*s});
  if(run&&!raf)raf=requestAnimationFrame(draw)}};
})();

// the hero animates in the first time it scrolls into view (after the intro)
new IntersectionObserver(([x],o)=>{if(x.isIntersecting&&!B.classList.contains('is-loading')&&!hero.classList.contains('go')){hero.classList.add('go');particles.burst();o.disconnect()}},{threshold:.3}).observe(hero);

/* =========================================================
   3b. Scroll intro, driven entirely by scroll position (so it also plays backwards):
       1. a line of code types itself out,
       2. it shatters and you fly through a tunnel of glyphs,
       3. the glyphs swirl into a tilted galaxy,
       4. they settle into my name, with a scan line passing over it,
       5. the camera dives through the O of THOMAS into the site.
   ========================================================= */
const intro=(()=>{
 const sec=$('#intro');
 if(!sec)return{start(){}};
 if(RM){sec.remove();return{start(){}}}
 const cv=$('#in-c'),g=cv.getContext('2d'),cap=$('#in-cap'),num=$('#in-n'),stepEl=$('#in-step'),barI=$('#in-bar');
 const MOB=innerWidth<700,N=MOB?1000:2200,LINE='const sam = new Developer("curious");',GLY='01{}<>/;=+*#()[]',NAME='SAM THOMAS';
 const CAPS=['scroll to compile','compiling one curious line','every idea starts as noise','logic gives it shape','hello, i am','entering the portfolio'];
 // each glyph is drawn once per colour, then stamped with drawImage: far cheaper than fillText for 1800 glyphs a frame
 const SZ=64,SP=new Map();
 const sprite=(c,am)=>{const k=c+am;let s=SP.get(k);if(s)return s;s=document.createElement('canvas');s.width=s.height=SZ;const x=s.getContext('2d');
  x.font=`400 ${SZ*.68}px "Major Mono Display",ui-monospace,monospace`;x.textAlign='center';x.textBaseline='middle';x.fillStyle=am===2?'#2dd4a8':am?'#ffb627':'#eef0ff';x.fillText(c,SZ/2,SZ/2+2);SP.set(k,s);return s};
 const P=[];for(let i=0;i<N;i++)P.push({c:i<LINE.length?LINE[i]:GLY[i%GLY.length],am:i<LINE.length?2:Math.random()<.07?1:Math.random()<.08?2:0,   // the typed line and a few glyphs are green (code), a few amber (accent)
  th:Math.random()*TAU,r:.2+Math.random()*1.25,z:Math.random(),
  ga:Math.random()*TAU,gr:Math.pow(Math.random(),.55),j:Math.random()*.3,cx:0,cy:0,tx:0,ty:0,has:false});
 let W=1,H=1,cs=20,step=4,ox=0,oy=0,sp=0,raf=0,stage=-1,ready=false,vis=true,lastTyped=0;
 const sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
 function layout(){const dp=Math.min(devicePixelRatio||1,2);W=cv.offsetWidth;H=cv.offsetHeight;cv.width=W*dp;cv.height=H*dp;g.setTransform(dp,0,0,dp,0,0);
  cs=Math.min(W*.9/LINE.length/.62,30);const cw=cs*.62,lx=W/2-LINE.length*cw/2+cw/2;
  for(let i=0;i<LINE.length;i++){P[i].cx=lx+i*cw;P[i].cy=H*.52}
  // sample the filled pixels of the name, then hand one point to each glyph
  const o=document.createElement('canvas'),og=o.getContext('2d');o.width=Math.ceil(W);o.height=Math.ceil(H);
  const font=s=>{og.font=`800 ${s}px Anybody`;if('fontStretch'in og)og.fontStretch='expanded'};
  og.fillStyle='#fff';
  if(W<700){// narrow screens: SAM over THOMAS, so the letters stay big enough to read
   font(100);const fs=Math.min(W*.86/og.measureText('THOMAS').width*100,H*.16);font(fs);
   const b1=H*.5-fs*.12,b2=H*.5+fs*.88,w2=og.measureText('THOMAS').width,x2=W/2-w2/2;
   og.fillText('SAM',W/2-og.measureText('SAM').width/2,b1);og.fillText('THOMAS',x2,b2);
   ox=x2+og.measureText('TH').width+og.measureText('O').width/2;oy=b2-fs*.36}
  else{font(100);const fs=Math.min(W*.86/og.measureText(NAME).width*100,H*.3);font(fs);
   const tw=og.measureText(NAME).width,x0=W/2-tw/2,base=H*.5+fs*.36;og.fillText(NAME,x0,base);
   ox=x0+og.measureText('SAM TH').width+og.measureText('O').width/2;oy=base-fs*.36}
  const d=og.getImageData(0,0,o.width,o.height).data,ow=o.width;let filled=0;
  for(let y=0;y<o.height;y+=2)for(let x=0;x<ow;x+=2)if(d[(y*ow+x)*4+3]>128)filled++;
  step=Math.max(2,Math.sqrt(filled*4/(N*.92)));const pts=[];
  for(let y=0;y<o.height;y+=step)for(let x=0;x<ow;x+=step){const X=x|0,Y=y|0;if(d[(Y*ow+X)*4+3]>128)pts.push([X,Y])}
  for(let i=pts.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[pts[i],pts[j]]=[pts[j],pts[i]]}
  P.forEach((q,i)=>{q.has=i<pts.length;if(q.has){q.tx=pts[i][0];q.ty=pts[i][1]}});
  ready=true}
 function tunnel(q,adv,t){const zz=((q.z-adv-t*.012)%1+1)%1,k=1/(.06+zz*1.1),R=Math.min(W,H)*.16;
  return[W/2+Math.cos(q.th+t*.06)*q.r*R*k,H/2+Math.sin(q.th+t*.06)*q.r*R*k,clamp(8*k,4,80),sm(.02,.18,zz)*(.55+.45*(1-zz))]}
 function galaxy(q,rot){const a=q.ga+q.gr*4.2+rot,rad=q.gr*Math.min(W,H)*.46;return[W/2+Math.cos(a)*rad*1.3,H/2+Math.sin(a)*rad*.42,9+(1-q.gr)*10,1-q.gr*.3]}
 function draw(t){const p=sp;g.clearRect(0,0,W,H);if(!ready)return;
  const typed=sm(.015,.13,p)*LINE.length,kB=sm(.13,.2,p),adv=sm(.13,.46,p)*1.7,kG=sm(.42,.58,p),rot=t*.12+p*6,kN=sm(.58,.76,p),kD=sm(.86,1,p);
  const Z=1+Math.pow(kD,3)*60,slide=Math.min(1,kD*3),scan=lerp(-120,W+120,sm(.76,.86,p)),mx=aimed?px:-1e4,my=aimed?py:-1e4;
  for(let i=0;i<N;i++){const q=P[i],T1=tunnel(q,adv,t);let x,y,s,a;
   if(p<.2){const A=i<LINE.length?[q.cx,q.cy,cs,i<typed?1:0]:[T1[0],T1[1],T1[2],T1[3]*.16],k=ease(clamp(kB*1.3-q.j,0,1));
    x=lerp(A[0],T1[0],k);y=lerp(A[1],T1[1],k);s=lerp(A[2],T1[2],k);a=lerp(A[3],T1[3],k)}
   else{const G=galaxy(q,rot),k1=ease(clamp(kG*1.3-q.j,0,1));x=lerp(T1[0],G[0],k1);y=lerp(T1[1],G[1],k1);s=lerp(T1[2],G[2],k1);a=lerp(T1[3],G[3],k1);
    if(kN>0){const k2=ease(clamp(kN*1.3-q.j,0,1));if(q.has){x=lerp(x,q.tx,k2);y=lerp(y,q.ty,k2);s=lerp(s,step*2.1,k2);a=lerp(a,1,k2)}else a*=1-k2}}
   if(kD>0){x=(x-ox)*Z+ox+(W/2-ox)*slide;y=(y-oy)*Z+oy+(H/2-oy)*slide;s*=Math.min(Z,5);a*=1-sm(.45,1,kD)}
   const dx=x-mx,dy=y-my,d2=dx*dx+dy*dy;if(d2<12100){const d=Math.sqrt(d2)||1,f=(1-d/110)*30;x+=dx/d*f;y+=dy/d*f}
   if(p>.16&&p<.6&&Math.random()<.012)q.c=GLY[Math.random()*GLY.length|0];
   else if(kN>.6&&Math.random()<.02)q.c=Math.random()<.5?'0':'1';
   if(a<.01||x<-90||x>W+90||y<-90||y>H+90)continue;
   const am=kN>.5&&Math.abs(x-scan)<50?1:q.am;
   g.globalAlpha=Math.min(1,a);g.drawImage(sprite(q.c,am),x-s/2,y-s/2,s,s)}
  g.globalAlpha=1;
  // blinking caret while the line types
  if(p<.14&&(t*2|0)%2===0){const cw=cs*.62;g.fillStyle='#ffb627';g.fillRect(P[0].cx-cw/2+Math.floor(typed)*cw,H*.52-cs*.5,cs*.08+2,cs)}
  const st=p<.02?0:p<.14?1:p<.42?2:p<.6?3:p<.86?4:5;
  const tc=Math.floor(typed);if(tc!==lastTyped){if(tc>lastTyped&&tc<=LINE.length)SFX.key();lastTyped=tc}SFX.drive(p*.8);   // a key click per typed character; the drone opens as the intro moves on
  if(st!==stage){if(stage>=0&&st>stage)[null,null,()=>SFX.whoosh(true,1.1),()=>SFX.swell(),()=>SFX.chord(),()=>SFX.whoosh(false,1.3)][st]?.();stage=st;scramble(cap,CAPS[st]);stepEl.textContent=`0${st+1} / 06`}
  num.textContent=String(Math.round(p*100)).padStart(3,'0');barI.style.scale=`${p} 1`;sec.classList.toggle('moved',p>.01);sec.style.setProperty('--out',(1-sm(.95,1,p)).toFixed(3));
  // quiet the code background while the intro plays, so the glyphs in front read clearly
  B.classList.toggle('in-intro',vis&&p<.97)}
 const target=()=>clamp((scrollY-sec.offsetTop)/(sec.offsetHeight-innerHeight||1),0,1);
 function loop(ts){sp+=(target()-sp)*.09;draw(ts/1e3);raf=vis?requestAnimationFrame(loop):(B.classList.remove('in-intro'),0)}
 new IntersectionObserver(([x])=>{vis=x.isIntersecting;if(vis&&!raf)raf=requestAnimationFrame(loop)}).observe(sec);
 addEventListener('resize',()=>{if(ready)layout()});
 return{start(){layout();sp=target();if(!raf)raf=requestAnimationFrame(loop)}};
})();

/* =========================================================
   4. Headings: wrap each line in a mask so it can rise into view
   ========================================================= */
$$('[data-lines]').forEach(h=>{h.innerHTML=h.innerHTML.split(/<br\s*\/?>/i).map(l=>`<span class="lm"><span>${l.trim()}</span></span>`).join('')});
$$('.sub,.about .cols p,.acts,#beyond .chips,.hud,.hud-r,.o-legend,.cl a,.lstats,.diff,.leet .link').forEach(e=>e.classList.add('rv'));
const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}}),{threshold:.2});
$$('[data-lines],.rv').forEach(e=>RM?e.classList.add('in'):io.observe(e));

/* button and link labels decode out of 0s and 1s on hover */
const BITS='01<>/{}#*';
function decode(el){if(el._run)return;const fin=el.dataset.t;el._run=1;let f=0;
 const id=setInterval(()=>{f++;el.textContent=[...fin].map((c,i)=>c===' '||i<f*.7?c:BITS[Math.random()*BITS.length|0]).join('');if(f*.7>=fin.length){clearInterval(id);el.textContent=fin;el._run=0}},26)}
const decoders=[...$$('.roll'),...$$('nav a')];
decoders.forEach(el=>{el.dataset.t=el.dataset.t||el.textContent;el.textContent=el.dataset.t;const host=el.closest('a,button')||el;
 if(!RM){host.addEventListener('pointerenter',()=>decode(el));host.addEventListener('focus',()=>decode(el))}});
// lock each label's width once the fonts are in, so decoding never makes a button jump
const lockWidths=()=>$$('.roll').forEach(el=>{el.style.minWidth='';el.style.minWidth=el.offsetWidth+'px'});

/* =========================================================
   5. The route: four panels on a 2 by 2 map. Scrolling flies the camera right, down, then left,
      pulling back mid-flight so you glimpse the whole map and the dotted route between panels.
   ========================================================= */
const route=$('#route'),view=$('.route-view'),plane=$('#plane'),panels=$$('.panel',route),pcs=panels.map(p=>$('.pc',p));
const cells=panels.map(p=>p.dataset.cell.split(',').map(Number)),mini=$('#minimap'),rl=$('#route-line');
const rlBase=$('.rl-base',rl),rlDone=$('.rl-done',rl),comet=$('.rl-comet',rl);
let rOn=false,RW=0,RH=0,DW=0,TR=0,rTop=0,segL=[],pathL=0,curPanel=0;
panels.forEach((p,i)=>{const li=document.createElement('li'),b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Go to '+$('h2',p).textContent);b.dataset.cursor=String(i+1).padStart(2,'0');
 b.addEventListener('click',()=>goPanel(i));li.style.gridColumn=cells[i][0]+1;li.style.gridRow=cells[i][1]+1;li.append(b);mini.append(li)});
const miniB=$$('button',mini);
function layout(){
 rOn=!RM&&innerWidth>=900&&innerHeight>=620;route.classList.toggle('on',rOn);
 if(!rOn){route.style.height='';plane.style.transform='';panels.forEach(p=>p.removeAttribute('style'));pcs.forEach(c=>c.style.transform='');cursor.dir('');return}
 RW=root.clientWidth;RH=innerHeight;DW=RH*.6;TR=RH*1.3;
 panels.forEach((p,i)=>Object.assign(p.style,{left:cells[i][0]*RW+'px',top:cells[i][1]*RH+'px',width:RW+'px',height:RH+'px'}));
 const n=panels.length,total=n*DW+(n-1)*TR;route.style.height=total+RH+'px';
 const C=cells.map(([x,y])=>[x*RW+RW/2,y*RH+RH/2]);
 rl.setAttribute('width',RW*2);rl.setAttribute('height',RH*2);
 const d='M'+C.map(c=>c.join(' ')).join(' L');rlBase.setAttribute('d',d);rlDone.setAttribute('d',d);
 segL=C.slice(1).map((c,i)=>Math.hypot(c[0]-C[i][0],c[1]-C[i][1]));pathL=segL.reduce((a,b)=>a+b,0);
 rlDone.style.strokeDasharray=pathL;rTop=route.getBoundingClientRect().top+scrollY;update()}
function update(){
 if(!rOn)return;
 view.scrollLeft=view.scrollTop=0;
 const n=panels.length,s=clamp(scrollY-rTop,0,n*DW+(n-1)*TR),i=Math.min(n-1,Math.floor(s/(DW+TR))),loc=s-i*(DW+TR);
 let e=0,j=i;if(i<n-1&&loc>DW){e=ease(clamp((loc-DW)/TR,0,1));j=i+1}
 const dx0=cells[j][0]-cells[i][0]-(cells[j][1]-cells[i][1]);
 const cx=lerp(cells[i][0],cells[j][0],e),cy=lerp(cells[i][1],cells[j][1],e),z=1-.24*Math.sin(Math.PI*e);
 const bank=Math.sin(Math.PI*e)*dx0*2.2;
 plane.style.transform=`translate(${RW/2}px,${RH/2}px) rotate(${bank}deg) scale(${z}) translate(${-(cx*RW+RW/2)}px,${-(cy*RH+RH/2)}px)`;
 route.style.setProperty('--frame',((1-z)/.24).toFixed(3));
 pcs.forEach((c,k)=>{c.style.transform=`translate(${(cells[k][0]-cx)*RW*.14}px,${(cells[k][1]-cy)*RH*.14}px)`});
 const done=segL.slice(0,i).reduce((a,b)=>a+b,0)+(segL[i]||0)*e;rlDone.style.strokeDashoffset=pathL-done;
 comet.setAttribute('cx',cx*RW+RW/2);comet.setAttribute('cy',cy*RH+RH/2);
 {const np=Math.round(i+e);if(np!==curPanel)SFX.pass();curPanel=np}miniB.forEach((b,k)=>b.setAttribute('aria-current',k===curPanel));
 // the cursor tells you which way the page is travelling
 const moving=e>.02&&e<.98,dx=cells[j][0]-cells[i][0],dy=cells[j][1]-cells[i][1];
 cursor.dir(moving?(dx>0?'→':dx<0?'←':dy>0?'↓':'↑'):'')}
function panelY(i){return rTop+i*(DW+TR)+DW*.45}
function goPanel(i,instant){scrollTo({top:panelY(i),behavior:instant||RM?'auto':'smooth'})}
// keyboard users: if focus lands inside a panel that is off camera, fly there
route.addEventListener('focusin',e=>{if(!rOn)return;view.scrollLeft=view.scrollTop=0;const i=panels.indexOf(e.target.closest('.panel'));if(i>=0&&i!==curPanel)goPanel(i,true)});

/* =========================================================
   6. Header: hides while you read downwards, a sliding pill marks where you are,
      a progress line runs along the top
   ========================================================= */
const top=$('.top'),pill=$('.nav-pill'),navA=$$('nav a'),bar=$('.bar i');
const navFor={about:'about',beyond:'about',leet:'leet',sky:'sky',work:'work',connect:'connect'};
let lastY=scrollY,activeId='';
function setPill(id){if(id===activeId)return;activeId=id;const a=navA.find(x=>x.getAttribute('href')==='#'+id);navA.forEach(x=>x.classList.toggle('on',x===a));
 if(a){pill.style.left=a.offsetLeft+'px';pill.style.width=a.offsetWidth+'px';pill.style.opacity=1}else pill.style.opacity=0}
function where(){
 if(rOn){const rb=route.getBoundingClientRect();if(rb.top<=1&&rb.bottom>=innerHeight-1)return navFor[panels[curPanel].id]}
 let id='';for(const s of [...panels,$('#work'),$('#connect')]){if(s.getBoundingClientRect().top<innerHeight*.45)id=navFor[s.id]}
 return hero.getBoundingClientRect().bottom>innerHeight*.5?'':id}
let ticking=false;
function onScroll(){ticking=false;update();const y=scrollY;top.classList.toggle('hide',y>lastY&&y>innerHeight*.6);lastY=y;
 bar.style.transform=`scaleX(${y/(root.scrollHeight-innerHeight||1)})`;setPill(where())}
addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(onScroll)}},{passive:true});
addEventListener('resize',()=>{layout();activeId='';onScroll()});
// in-page links: route panels need a computed scroll position, everything else scrolls to its top
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a||a.dataset.u)return;const id=a.getAttribute('href').slice(1),t=document.getElementById(id);if(!t)return;
 e.preventDefault();const pi=panels.indexOf(t);
 if(rOn&&pi>=0)goPanel(pi);else scrollTo({top:id==='home'?0:t.getBoundingClientRect().top+scrollY-(pi>=0?0:20),behavior:RM?'auto':'smooth'});
 t.setAttribute('tabindex','-1');t.focus({preventScroll:true})});

/* =========================================================
   7. LeetCode wall: 89 tiles, one per solved problem (81 easy, 7 medium, 1 hard)
   ========================================================= */
const wall=$('#wall'),tiles=[];
for(let i=0;i<100;i++){const t=document.createElement('i');t.className='t '+(i<88?'e':i<98?'m':'h');t.style.setProperty('--i',i);wall.append(t);tiles.push(t)}
let wallHit=-1;
wall.addEventListener('pointermove',e=>{const h=tiles.indexOf(e.target);if(h>=0&&h!==wallHit&&e.pointerType!=='touch')SFX.tile(h,e.clientX);wallHit=h;if(RM)return;tiles.forEach(t=>{const r=t.getBoundingClientRect(),d=Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);t.style.scale=1+Math.max(0,1-d/120)*.6})});
wall.addEventListener('pointerleave',()=>tiles.forEach(t=>t.style.scale=''));
wall.addEventListener('click',e=>{const j=tiles.indexOf(e.target);if(j>=0&&SFX.pt==='touch')SFX.wave(j)});
wall.addEventListener('pointerdown',e=>{const j=tiles.indexOf(e.target);if(j>=0&&e.pointerType!=='touch')SFX.wave(j);if(j<0||RM)return;tiles.forEach((t,i)=>setTimeout(()=>{t.classList.add('pop');setTimeout(()=>t.classList.remove('pop'),320)},Math.hypot(i%10-j%10,(i/10|0)-(j/10|0))*70))});
new IntersectionObserver((es,o)=>es.forEach(x=>{if(!x.isIntersecting)return;o.unobserve(x.target);x.target.classList.add('in');$$('dd[data-n]',x.target).forEach(d=>{const T=+d.dataset.n;if(RM){d.textContent=T;return}let s;requestAnimationFrame(function f(ts){s=s??ts;const k=Math.min((ts-s)/1200,1);d.textContent=Math.round(T*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(f)})})}),{threshold:.3}).observe($('.leet'));

/* =========================================================
   8. Commit sky: 53 weeks around a circle, one ring per weekday
   ========================================================= */
const GL='░▒▓█';
const scramble=(el,txt)=>{if(RM){el.textContent=txt;return}clearInterval(el._t);let i=0;el._t=setInterval(()=>{el.textContent=[...txt].map((c,k)=>k<i||c===' '?c:GL[Math.random()*4|0]).join('');if((i+=2)>txt.length+2){clearInterval(el._t);el.textContent=txt}},22)};
const skyReady=(()=>{
 const cv=$('#orrery'),g=cv.getContext('2d'),big=$('#o-big'),sub=$('#o-sub');
 // the window always ends this week: it starts on the Sunday 52 weeks before the current one
 const D=864e5,now=Date.now(),td=Math.floor(now/D)*D,S=td-new Date(td).getUTCDay()*D-52*7*D;
 const days=[];for(let w=0;w<53;w++)for(let r=0;r<7;r++){const t=S+(w*7+r)*D;days.push({w,r,c:0,t,f:t>now,iso:new Date(t).toISOString().slice(0,10),fr:(w+r/7)/53})}
 // snapshot of my GitHub contributions by date (taken 31 December 2026), used until the live API answers
 const SNAP={'2026-07-23':1,'2026-08-19':4,'2026-08-26':4,'2026-09-01':1,'2026-09-05':12,'2026-09-17':1,'2026-09-20':5,'2026-10-19':3,'2026-10-20':2,'2026-11-09':2,'2026-11-12':1,'2026-12-07':3,'2026-12-13':6,'2026-12-14':17,'2026-12-15':8,'2026-12-21':9,'2026-12-29':18,'2026-12-30':2};
 days.forEach(d=>d.c=SNAP[d.iso]||0);
 const fmt=d=>new Date(d.t).toLocaleDateString('en-GB',{timeZone:'UTC',weekday:'short',day:'numeric',month:'short',year:'numeric'});
 const mon=days.filter(d=>new Date(d.t).getUTCDate()===1).map(d=>({d,l:new Date(d.t).toLocaleString('en-GB',{timeZone:'UTC',month:'short'})}));
 let A=[],tot=0,W,H,R0,R1,mx=-999,my=-999,hov=null,prog=1,play=0,rip=null,vis=0,raf=0,T0=0,first=1;
 const home=()=>{big.textContent=tot;scramble(sub,'contributions in the last 12 months')};
 function stats(){const a=days.filter(d=>!d.f);A=a.filter(d=>d.c);tot=a.reduce((s,d)=>s+d.c,0);let s=0,l=0;a.forEach(d=>{s=d.c?s+1:0;l=Math.max(l,s)});
  $('#s-act').textContent=A.length;$('#s-best').textContent=Math.max(0,...a.map(d=>d.c));$('#s-str').textContent=l;if(!play)home()}
 // offsetWidth, not getBoundingClientRect: the route scales this canvas while flying, and the drawing must not shrink with it
 function size(){const dp=Math.min(devicePixelRatio||1,2);W=cv.offsetWidth;H=cv.offsetHeight;if(!W)return;cv.width=W*dp;cv.height=H*dp;g.setTransform(dp,0,0,dp,0,0);R1=Math.min(W,H)/2-30;R0=R1*.36;
  days.forEach(d=>{const a=d.fr*TAU-Math.PI/2,q=R0+(R1-R0)*d.r/6;d.a=a;d.x=W/2+Math.cos(a)*q;d.y=H/2+Math.sin(a)*q})}
 const A2='255,182,39',DU='190,200,255';
 function draw(ts){const dt=Math.min((ts-T0)/1e3||0,.05);T0=ts;const cx=W/2,cy=H/2,tm=ts/1e3;
  // the sweep races (about 1.2 s) through the empty months before the first commit, then slows (about 6 s)
  // from just before it to today, so the replay spends its time where the stars are
  if(play){const k0=A.length?clamp(A[0].fr-.03,0,.9):0;prog+=dt*(prog<k0?k0/1.2:(1-k0)/6);if(prog>=1){prog=1;play=0;home()}}
  if(rip){rip.r+=dt*540;if(rip.r>W*1.2)rip=null}
  g.clearRect(0,0,W,H);g.lineWidth=1;g.strokeStyle='rgba(160,175,255,.1)';
  for(let r=0;r<7;r++){g.beginPath();g.arc(cx,cy,R0+(R1-R0)*r/6,0,TAU);g.stroke()}
  g.font='400 10px "Major Mono Display",monospace';g.textAlign='center';g.textBaseline='middle';g.fillStyle='rgba(190,200,255,.6)';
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
   big.textContent=lit;if(cur&&cur!==play.last){play.last=cur;sub.textContent=fmt(cur);if(cur.c&&play.u)SFX.star(cur.c)}}
  raf=vis?requestAnimationFrame(draw):0}
 // user is true when you asked for the replay (button or Space); only then do the stars plink as they light up
 function replay(user){if(RM){prog=1;return}prog=0;play={u:user===true||user instanceof Event};rip=null}
 function show(d){hov=d;if(play)return;if(d){big.textContent=d.c;scramble(sub,fmt(d))}else home()}
 function aim(e){const b=cv.getBoundingClientRect(),k=W/(b.width||W);mx=(e.clientX-b.left)*k;my=(e.clientY-b.top)*k;let best=null,bd=16;days.forEach(d=>{if(d.f||d.px==null)return;const q=Math.hypot(d.px-mx,d.py-my);if(q<bd){bd=q;best=d}});if(best!==hov)show(best)}
 cv.addEventListener('pointermove',aim);cv.addEventListener('pointerleave',()=>{mx=my=-999;show(null)});
 cv.addEventListener('pointerdown',e=>{aim(e);rip={x:mx,y:my,r:0};if(e.pointerType!=='touch')SFX.ping(e.clientX)});
 cv.addEventListener('click',e=>{if(SFX.pt==='touch')SFX.ping(e.clientX)});
 $('#o-replay').addEventListener('click',replay);
 addEventListener('keydown',e=>{if(!vis||/^(A|BUTTON|INPUT)$/.test(e.target.tagName)&&e.key===' ')return;
  if(e.key===' '){e.preventDefault();replay(true)}
  else if((e.key==='ArrowRight'||e.key==='ArrowLeft')&&A.length){const i=A.indexOf(hov),k=e.key==='ArrowRight'?1:-1;show(A[(i<0?(k>0?0:A.length-1):i+k+A.length)%A.length])}});
 new ResizeObserver(size).observe(cv);size();stats();
 new IntersectionObserver(([x])=>{vis=x.isIntersecting;if(vis&&!raf)raf=requestAnimationFrame(draw);if(vis&&first){first=0;setTimeout(()=>replay(false),500)}},{threshold:.3}).observe(cv);
 fetch('https://github-contributions-api.jogruber.de/v4/rtsamthomas-ux?y=last',{signal:AbortSignal.timeout?AbortSignal.timeout(5000):undefined}).then(r=>r.json()).then(j=>{
  const m=new Map((j.contributions||[]).map(x=>[x.date,x.count]));if(![...m.values()].some(v=>v>0))return;
  days.forEach(d=>d.c=m.get(d.iso)||0);stats();$('#o-src').textContent='Live from GitHub'}).catch(()=>{});
 return Promise.resolve();
})();

/* =========================================================
   9. Repos in orbit. Planets are repos, moons are their key ideas.
      Positions are a circle squashed into an ellipse (a tilted orbit), with size and brightness from depth.
   ========================================================= */
const LANG={JavaScript:'#ffb627',TypeScript:'#9d8bff',Python:'#2dd4a8',HTML:'#ff7a8a',Markdown:'#a9b0d8'};
const REPOS=[
 {n:'QuantumTwin',r:'Quantum-safe-twin-link',c:'HTML',l:'JavaScript, Three.js',big:1,d:'An industrial digital twin for quantum-safe communication: run BB84, B92 and E91 key distribution, add noise or an eavesdropper, and watch a security agent reroute keys. Built for the Quantum-Learn-A-Thon final round.',k:['3D plant twin','BB84, B92 and E91','Spots eavesdroppers by QBER','Trusted-node key relay','QRNG with statistical tests']},
 {n:'Agentic Circuit Lab',r:'quantum_learn_a_thon',c:'Python',l:'Python, Qiskit, JS',big:1,d:'A 3D lab where an AI agent plans, builds, simulates and fixes quantum circuits, with every answer checked by Qiskit. My Track 08 entry for the Quantum-Learn-A-Thon.',k:['Plan, simulate, refine','SWAP routing, fewer CNOTs','Qiskit and Aer cross-checks','QAOA for factory IoT channels','Gemini, then Grok, then rules']},
 {n:'TrueYield',r:'TrueYield',c:'Python',l:'FastAPI, SQLite',big:1,d:'A farm-to-factory-to-kitchen web app for a small agro-processing unit: farmers see how every price is worked out, and shoppers can trace each jar back to the farm. It grew out of my Agro Industry Manager console app.',k:['Fair-price engine','Farm-to-kitchen trace','Material requests and faults','Assistant over live data','No front-end build step']},
 {n:'RAS-VITC Intelligence',r:'ras-vitc-ai',c:'JavaScript',l:'JavaScript, Node',big:1,d:'A chapter knowledge assistant that answers from curated public sources with numbered citations, and refuses questions it cannot verify.',k:['Hybrid keyword + embedding search','Numbered source citations','Refuses what it can’t verify','Model fallback and rate limits','41-question retrieval eval']},
 {n:'IEEE RAS website',r:'ras-web',c:'TypeScript',l:'Next.js, Three.js',big:1,d:'An unofficial concept site for IEEE RAS built from public information, with an interactive 3D robot arm.',k:['3D robot arm in Three.js','Inverse kinematics','Pick-and-place blocks','Light and dark themes','90+ verified links']},
 {n:'The Breach Files',r:'breach-files-investigation-platform',c:'TypeScript',l:'TypeScript, Supabase',d:'The platform behind The Breach Files, a five-stage cybersecurity investigation challenge run for IEEE WIE and the IEEE Student Branch on 30 December 2026.',k:['Five investigation stages','Admin response review','Server-checked admin role','Scoring breakdowns']},
 {n:'Clean Grid',r:'Clean-Grid',c:'HTML',l:'React, Leaflet',d:'An interactive Chennai mobility prototype that maps metro routes, congestion hotspots, commuter choices and delivery clusters.',k:['Metro network map','Congestion hotspots','Commuter route ideas','Delivery consolidation','Simulated city data']},
 {n:'Habit Harbor',r:'Habit_Harbor---Daily_Planner_and_Habit_Tracker',c:'TypeScript',l:'TypeScript, PWA',d:'An offline-ready, local-first planner for habits, goals, diary notes and weekly progress.',k:['Recurring habits and streaks','Time goals with a timer','Diary and reflections','Works offline as a PWA','JSON backup and restore']},
 {n:'RAS Connect',r:'ras-connect',c:'HTML',l:'HTML, CSS, JS',d:'A digital experience concept for the IEEE RAS VIT Chennai student chapter.',k:['CSS and SVG orbital hero','Robotics domain sections','Project architecture modals','No framework']},
 {n:'Automotive Parts Logistics',r:'AUTOMOTIVE-PARTS-LOGISTICS',c:'Python',l:'Python, MySQL',d:'A console ordering prototype connecting customers, a parts catalogue, vehicle-aware pricing, orders and payments to MySQL.',k:['Customer records','Parts catalogue','Vehicle-aware pricing','Orders stored in MySQL']},
 {n:'Agro Industry Manager',r:'AGRO-BASED-INDUSTRIAL-MANAGEMENT',c:'Python',l:'Python',d:'A console app for an agro-industry business with separate flows for customers, workers and admins. TrueYield grew out of it.',k:['Customer, worker, admin roles','Product categories','Bills and payment choice']},
 {n:'This portfolio',r:'Personal_website',c:'JavaScript',l:'HTML, CSS, JS',d:'The site you are on: plain HTML, CSS and JavaScript, no framework and no build step.',k:['WebGL code background','Commit star map','Repos in orbit','Synthesized sound']},
 {n:'Zero to First Commit',r:'zero-to-first-commit',c:'Markdown',l:'Markdown, Git',d:'My first GitHub repository, from a Zero to First Commit workshop on Git basics.',k:['First commit','Stage, commit, push','Git workflow basics']}
];
const orbitReady=(()=>{
 const box=$('#orbit'),bodies=$('#o-bodies'),rings=$('#o-rings'),sun=$('.sun',box),panel=$('#o-panel');
 const inner=REPOS.filter(r=>r.big),outer=REPOS.filter(r=>!r.big);
 const B2=REPOS.map(r=>{const ring=r.big?0:1,list=ring?outer:inner,idx=list.indexOf(r);
  const el=document.createElement('button');el.type='button';el.className='pl'+(r.big?' big':'');el.setAttribute('role','listitem');el.dataset.cursor='FLY IN';
  el.style.setProperty('--c',LANG[r.c]);el.style.setProperty('--sz',(r.big?52:38)+'px');
  el.innerHTML='<span class="pl-dot"></span><span class="pl-name"></span>';$('.pl-name',el).textContent=r.n;el.setAttribute('aria-label',r.n+', '+r.l+'. Show details');
  const moons=r.k.map((t,i)=>{const m=document.createElement('span');m.className='moon';m.style.setProperty('--c',LANG[r.c]);m.innerHTML='<i></i><span></span>';$('span',m).textContent=t;bodies.append(m);return{el:m,a0:i/r.k.length*TAU}});
  bodies.append(el);return{r,el,ring,a0:idx/list.length*TAU+(ring?.3:0),moons,sx:0,sy:0,z:0}});
 // legend
 const used=[...new Set(REPOS.map(r=>r.c))];$('#o-legend').innerHTML=used.map(c=>`<span style="--c:${LANG[c]}">${c}</span>`).join('');
 // effects canvas under the planets: stars, comet tails, the sun's text ring, data beams, pulse rings
 const fx=document.createElement('canvas');fx.className='o-fx';fx.setAttribute('aria-hidden','true');box.prepend(fx);const fg=fx.getContext('2d');
 const ST=Array.from({length:150},()=>({x:Math.random(),y:Math.random(),s:Math.random()<.12?2:1,a:.15+Math.random()*.5,w:.8+Math.random()*2.5,p:Math.random()*TAU}));
 const hexA=(h,a)=>`rgba(${parseInt(h.slice(1,3),16)},${parseInt(h.slice(3,5),16)},${parseInt(h.slice(5,7),16)},${Math.max(0,a).toFixed(3)})`;
 const backOut=x=>1+2.7*Math.pow(x-1,3)+1.7*Math.pow(x-1,2);
 let born=-1,prevRot=0;
 const ell=[0,1].map(()=>{const e=document.createElementNS('http://www.w3.org/2000/svg','ellipse');rings.append(e);return e});
 let W,H,rot=0,spd=RM?0:.07,vis=false,raf=0,sel=-1,hov=-1,camX=0,camY=0,zoom=1,ancX=0,ancY=0,lab=0,last=0,drag=null,inert=0,mob=false;
 const size=()=>{W=box.clientWidth;H=bodies.clientHeight;mob=innerWidth<900;const dp=Math.min(devicePixelRatio||1,2);fx.width=W*dp;fx.height=H*dp;fx.style.height=H+'px';fg.setTransform(dp,0,0,dp,0,0)};
 new ResizeObserver(size).observe(box);size();
 function frame(ts){const dt=Math.min((ts-last)/1e3||0,.05);last=ts;
  const target=RM||sel>=0?0:hov>=0?.012:.07;spd+=(target-spd)*.05;if(!drag){rot+=spd*dt+inert;inert*=.94}
  const cx=W*.5,cy=H*.5,RO=Math.min(W*(mob?.4:.42),640),RI=RO*.58,TI=mob?.75:.36;
  // planets are born from the sun the first time the system comes into view, overshooting slightly into orbit
  const age=born<0?0:(ts-born)/1700,grow=i=>RM?1:backOut(clamp(age*1.35-i*.06,0,1));
  // camera: frames the whole system, or flies to the selected planet and parks it left of the panel
  let tX=cx,tY=cy,tZ=1,aX=cx,aY=cy;
  if(sel>=0){const b=B2[sel];tX=b.wx;tY=b.wy;tZ=mob?1.5:1.75;aX=mob?W*.5:W*.33;aY=H*.5}
  const k=RM?1:.07;camX=lerp(camX||cx,tX,k);camY=lerp(camY||cy,tY,k);zoom=lerp(zoom,tZ,k);ancX=lerp(ancX||cx,aX,k);ancY=lerp(ancY||cy,aY,k);lab=lerp(lab,sel>=0?1:0,RM?1:.08);
  const P=(x,y)=>[(x-camX)*zoom+ancX,(y-camY)*zoom+ancY];
  [RI,RO].forEach((R,i)=>{const[c0,c1]=P(cx,cy);ell[i].setAttribute('cx',c0);ell[i].setAttribute('cy',c1);ell[i].setAttribute('rx',R*zoom);ell[i].setAttribute('ry',R*TI*zoom)});
  const[sx,sy]=P(cx,cy);sun.style.transform=`translate(${sx}px,${sy}px) scale(${zoom*(mob?.75:1)})`;sun.style.left=sun.style.top='0';sun.style.zIndex=100;
  const t=ts/1e3;
  B2.forEach((b,i)=>{const R=(b.ring?RO:RI)*grow(i),a=b.a0+rot*(b.ring?1:1.55),z=Math.sin(a);
   b.wx=cx+Math.cos(a)*R;b.wy=cy+z*R*TI+Math.sin(t*.8+i)*4;b.z=z;
   const[x,y]=P(b.wx,b.wy),s=(.72+.28*(z+1)/2)*(mob?.8:1)*(i===sel?Math.min(zoom,1.35):1);
   b.el.style.transform=`translate(${x}px,${y}px) translate(-50%,-50%) scale(${s})`;b.el.style.zIndex=Math.round(100+z*90)+(i===sel?200:0);
   b.el.classList.toggle('back',z<-.1);b.el.style.filter=`brightness(${(.5+.5*(z+1)/2).toFixed(2)})`;
   const show=i===sel,n=b.moons.length,sz=(b.r.big?52:38)*s;
   b.moons.forEach((m,j)=>{const ma=m.a0+t*(show?.16:.7)*(RM?0:1);
    const rS=lerp(sz*1.05+6,mob?Math.min(130,W*.3):Math.min(215,W*.17),show?lab:0),tilt=lerp(.45,.62,show?lab:0);
    const mx=x+Math.cos(ma)*rS,my=y+Math.sin(ma)*rS*tilt;
    m.el.style.transform=`translate(${mx}px,${my}px)`;m.el.style.zIndex=(Math.round(100+z*90)+(i===sel?200:0))+(Math.sin(ma)>0?1:-1)+(show?60:0);
    m.el.classList.toggle('lab',show&&lab>.6);m.el.style.opacity=sel>=0&&!show?0:1})});
  fg.clearRect(0,0,W,H);
  ST.forEach(q=>{fg.fillStyle=`rgba(238,240,255,${(q.a*(.55+.45*Math.sin(t*q.w+q.p))).toFixed(3)})`;fg.fillRect(q.x*W,q.y*H,q.s,q.s)});
  const dir=rot>=prevRot?1:-1;prevRot=rot;
  B2.forEach((b,i)=>{const R=(b.ring?RO:RI)*grow(i),a0=b.a0+rot*(b.ring?1:1.55),col=LANG[b.r.c],dim=sel>=0&&i!==sel?.15:1;fg.lineWidth=b.r.big?2.2:1.5;
   for(let k=0;k<26;k++){const a1=a0-dir*k*.03,a2=a1-dir*.03,[x1,y1]=P(cx+Math.cos(a1)*R,cy+Math.sin(a1)*R*TI),[x2,y2]=P(cx+Math.cos(a2)*R,cy+Math.sin(a2)*R*TI);
    fg.strokeStyle=hexA(col,(1-k/26)*.6*dim);fg.beginPath();fg.moveTo(x1,y1);fg.lineTo(x2,y2);fg.stroke()}});
  const TXT=' rtsamthomas-ux · 10 public repos ·',rr=(mob?64:86)*zoom;
  fg.font=`400 ${Math.round(10*Math.min(zoom,1.4))}px "Major Mono Display",monospace`;fg.fillStyle=sel>=0?'rgba(255,182,39,.25)':'rgba(255,182,39,.75)';fg.textAlign='center';fg.textBaseline='middle';
  for(let k=0;k<TXT.length;k++){const a=k/TXT.length*TAU+t*.22;fg.save();fg.translate(sx+Math.cos(a)*rr,sy+Math.sin(a)*rr);fg.rotate(a+Math.PI/2);fg.fillText(TXT[k],0,0);fg.restore()}
  const bi=sel>=0?sel:hov;
  if(bi>=0){const b=B2[bi],[x2,y2]=P(b.wx,b.wy);fg.strokeStyle='rgba(255,182,39,.4)';fg.lineWidth=1;fg.setLineDash([3,6]);fg.beginPath();fg.moveTo(sx,sy);fg.lineTo(x2,y2);fg.stroke();fg.setLineDash([]);
   for(let k=0;k<4;k++){const u=(t*.55+k/4)%1;fg.fillStyle='#ffb627';fg.fillRect(lerp(sx,x2,u)-2,lerp(sy,y2,u)-2,4,4)}
   for(let k=0;k<3;k++){const u=(t*.45+k/3)%1,rad=26+u*(sel>=0?190:90);fg.strokeStyle=hexA(LANG[b.r.c],(1-u)*.55);fg.beginPath();fg.ellipse(x2,y2,rad,rad*.62,0,0,TAU);fg.stroke()}}
  raf=vis||Math.abs(zoom-tZ)>.01?requestAnimationFrame(frame):0}
 function open(i){if(i>=0&&i!==sel)SFX.fly(i);else if(i<0&&sel>=0)SFX.back();sel=i;B2.forEach((b,k)=>b.el.classList.toggle('sel',k===i));box.classList.toggle('focus',i>=0);
  if(i<0){panel.hidden=true;return}
  const r=REPOS[i];$('#op-lang').textContent=r.l;$('#op-name').textContent=r.n;$('#op-desc').textContent=r.d;
  $('#op-points').innerHTML='';r.k.forEach(t=>{const li=document.createElement('li');li.textContent=t;$('#op-points').append(li)});
  $('#op-link').href='https://github.com/rtsamthomas-ux/'+r.r;panel.hidden=false;
  if(!raf)raf=requestAnimationFrame(frame)}
 B2.forEach((b,i)=>{b.el.addEventListener('click',e=>{e.stopPropagation();if(drag&&drag.moved)return;open(sel===i?-1:i)});
  b.el.addEventListener('pointerenter',()=>hov=i);b.el.addEventListener('pointerleave',()=>hov=-1);b.el.addEventListener('focus',()=>hov=i);b.el.addEventListener('blur',()=>hov=-1)});
 $('.o-close',panel).addEventListener('click',()=>{const k=sel;open(-1);B2[k]?.el.focus()});
 addEventListener('keydown',e=>{if(e.key==='Escape'&&sel>=0){const k=sel;open(-1);B2[k].el.focus()}});
 // drag to spin; a tap on empty space flies back out
 box.addEventListener('pointerdown',e=>{if(e.target.closest('.o-panel'))return;drag={x:e.clientX,last:e.clientX,moved:false,id:e.pointerId}});
 addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.last;drag.last=e.clientX;if(Math.abs(e.clientX-drag.x)>6)drag.moved=true;if(drag.moved&&sel<0){rot+=dx*.005;inert=dx*.0008}});
 addEventListener('pointerup',e=>{if(!drag)return;const d=drag;setTimeout(()=>{if(drag===d)drag=null},0);if(!d.moved&&sel>=0&&!e.target.closest('.pl,.o-panel'))open(-1)});
 new IntersectionObserver(([x])=>{vis=x.isIntersecting;if(vis&&born<0)born=performance.now();if(vis&&!raf){last=performance.now();raf=requestAnimationFrame(frame)}},{threshold:.05}).observe(box);
 return Promise.resolve();
})();

/* connect rows: the fill enters from the side the pointer came in, and leaves the same way */
$$('.cl a').forEach(a=>{const side=e=>{const r=a.getBoundingClientRect();a.style.setProperty('--o',e.clientY<r.top+r.height/2?'top':'bottom')};a.addEventListener('pointerenter',side);a.addEventListener('pointerleave',side)});

/* =========================================================
   10. Loader: a ring of 0s and 1s that lights up amber with real progress (fonts, WebGL, data, page load),
       never faster than a short minimum so it can be read, then opens like an aperture.
   ========================================================= */
(()=>{
 const L=$('#loader'),num=$('#ld-n'),log=$('#ld-log'),lc=$('#ld-c'),lg=lc.getContext('2d');
 let seen=false;try{seen=!!sessionStorage.getItem('seen');sessionStorage.setItem('seen','1')}catch(_){}
 const start=()=>{layout();lockWidths();intro.start();onScroll();
  const hb=hero.getBoundingClientRect();if(hb.top<innerHeight*.7&&hb.bottom>0&&!hero.classList.contains('go')){hero.classList.add('go');particles.burst()}};
 const finish=()=>{B.classList.remove('is-loading');L.classList.add('gone');start()};
 if(RM){finish();return}
 const loaded=new Promise(r=>document.readyState==='complete'?r():addEventListener('load',r,{once:true}));
 const fonts=document.fonts?Promise.all([document.fonts.load('800 100px Anybody'),document.fonts.load('400 20px "Major Mono Display"'),document.fonts.load('400 16px "Chakra Petch"'),document.fonts.ready]):Promise.resolve();
 const tasks=[['fetch fonts',fonts],['boot the code field',fluidReady],['map a year of commits',skyReady],['place 13 repos in orbit',orbitReady],['render page',loaded]];
 let done=0;tasks.forEach(([t,p],i)=>{const li=document.createElement('li');li.textContent=t;li.style.animationDelay=i*.12+'s';log.append(li);
  Promise.resolve(p).catch(()=>{}).then(()=>{li.classList.add('ok');done++})});
 const NG=72,bits=Array.from({length:NG},()=>Math.random()<.5?'0':'1');
 const MIN=seen?700:2200,t0=performance.now();let shown=0,ended=false;
 function ring(t){const dp=Math.min(devicePixelRatio||1,2),S=lc.offsetWidth;if(lc.width!==Math.round(S*dp)){lc.width=lc.height=Math.round(S*dp)}lg.setTransform(dp,0,0,dp,0,0);lg.clearRect(0,0,S,S);
  const R=S*.42,lit=shown*NG;lg.textAlign='center';lg.textBaseline='middle';lg.font=`400 ${Math.max(9,S*.045)}px "Major Mono Display",monospace`;
  for(let i=0;i<NG;i++){const a=i/NG*TAU-Math.PI/2;if(i>=lit&&Math.random()<.04)bits[i]=bits[i]==='0'?'1':'0';
   const on=i<lit,head=on&&i>=lit-1;lg.fillStyle=head?'#fff3cf':on?'#ffb627':'rgba(190,200,255,.22)';
   lg.save();lg.translate(S/2+Math.cos(a)*R,S/2+Math.sin(a)*R);lg.rotate(a+Math.PI/2);if(head){lg.shadowColor='#ffb627';lg.shadowBlur=12}lg.fillText(bits[i],0,0);lg.restore()}}
 // start gate: when loading is done the ring lifts and "Run sam.exe" appears. Pressing it (or Enter) is the
 // click the browser needs before it allows sound; "enter without sound" goes in silently
 const enter=$('#ld-enter'),quiet=$('#ld-quiet');let opened=false;
 const open=snd=>{if(opened)return;opened=true;removeEventListener('keydown',key);snd?SFX.boot():SFX.off();
  L.classList.add('done');setTimeout(()=>{L.classList.add('out');B.classList.remove('is-loading');start()},380);setTimeout(()=>L.classList.add('gone'),1600)};
 const key=e=>{if(e.key==='Enter'&&!(e.target.closest&&e.target.closest('#ld-quiet'))){e.preventDefault();open(true)}};
 enter.addEventListener('click',()=>open(true));quiet.addEventListener('click',()=>open(false));
 const end=()=>{if(ended)return;ended=true;shown=1;ring(0);num.textContent='100';lockWidths();L.classList.add('ready');addEventListener('keydown',key)};
 (function f(ts){const el=performance.now()-t0,real=done/tasks.length,cap=Math.min(1,el/MIN);shown+=(Math.min(real,cap)-shown)*.1;
  num.textContent=String(Math.round(shown*100)).padStart(3,'0');ring(ts||0);
  if(real===1&&shown>.985||el>8000)end();else requestAnimationFrame(f)})();
})();
})();
